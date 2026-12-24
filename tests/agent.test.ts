// The Claude connection against a small stand-in server: the real service costs money and needs the owner's account.
import assert from "node:assert/strict";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import { ask, runTool, Stopped, toolParams, type Line } from "../lib/agent.ts";
import type { Block } from "../lib/tutor.ts";

type Event = Record<string, unknown>;
let stream: ServerResponse | undefined, posted: any[] = [], history: Event[] = [], script: (posted: any) => void = () => {}, streams = 0;
const emit = (...events: Event[]) => events.forEach((e) => { if ("id" in e) history.push(e); stream?.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`); });
const at = "2026-12-23T10:00:00Z", idle = (id: string, type = "end_turn", more = {}) => ({ id, type: "session.status_idle", processed_at: at, stop_details: null, stop_reason: { type, ...more } });
const said = (id: string, text: string) => ({ id, type: "agent.message", processed_at: at, content: [{ type: "text", text }] });
const server = createServer((request, response) => {
  const url = new URL(request.url!, "http://x");
  if (url.pathname.endsWith("/events/stream")) { streams++; assert.equal(url.searchParams.getAll("event_deltas[]").join(), "agent.message"); response.writeHead(200, { "content-type": "text/event-stream" }); response.flushHeaders(); stream = response; return; }
  if (request.method === "GET") return void response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: history, next_page: null }));
  let body = ""; request.on("data", (d) => (body += d)).on("end", () => {
    const events = JSON.parse(body).events.map((e: Event, i: number) => ({ ...e, id: `mine_${posted.length}_${i}`, processed_at: null }));
    history.push(...events); posted.push(...events); response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ data: events })); setTimeout(() => script(events[0]), 5);
  });
});
before(async () => { await new Promise<void>((r) => server.listen(0, "127.0.0.1", r)); process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; process.env.ANTHROPIC_API_KEY = "stand-in"; });
after(() => { server.closeAllConnections(); server.close(); });
beforeEach(() => { posted = []; history = []; streams = 0; stream = undefined; });
const talk = async (message = "Salom") => { const lines: Line[] = []; await ask("sesn_1", message, { locale: "uz", recent: [] }, (l) => lines.push(l), AbortSignal.timeout(8000)); return lines; };

test("the text is previewed while it is written and the finished text comes last", async () => {
  script = () => emit({ type: "event_start", event: { type: "agent.message", id: "m1" } }, { type: "event_delta", event_id: "m1", delta: { type: "content_delta", index: 0, content: { type: "text", text: "Sa" } } }, said("m1", "Salom!"), idle("i1"));
  assert.deepEqual(await talk(), [{ type: "delta", id: "m1", text: "Sa" }, { type: "text", id: "m1", text: "Salom!" }]);
  assert.match(posted[0].content[0].text, /<site_language>uz<\/site_language>\nSalom/);
});

test("a tool call is answered from the dictionary and the cards reach the page", async () => {
  script = (e) => e.type === "user.message"
    ? emit({ id: "t1", type: "agent.custom_tool_use", processed_at: at, name: "make_cards", evaluated_permission: "allow", input: { title: "Kitoblar", words: ["book", "qwzxv"] } }, idle("i1", "requires_action", { event_ids: ["t1"] }))
    : emit(said("m1", "Tayyor."), idle("i2"));
  const lines = await talk("so'z ber"), answer = posted.find((e) => e.type === "user.custom_tool_result");
  assert.deepEqual([answer.custom_tool_use_id, answer.is_error, JSON.parse(answer.content[0].text)], ["t1", false, { shown: ["book"], skipped: ["qwzxv"] }]);
  assert.deepEqual(lines.map((l) => l.type), ["block", "text"]);
  const block = (lines[0] as { block: Block }).block; assert.ok(block.kind === "cards" && block.words[0].uz === "kitob");
});

test("a dropped connection is opened again and nothing is lost or repeated", async () => {
  script = () => { emit(said("m1", "Bir")); stream!.destroy(); setTimeout(() => history.push(said("m2", "Ikki"), idle("i1")), 20); };
  assert.deepEqual((await talk()).map((l) => (l as { text: string }).text), ["Bir", "Ikki"]);
  assert.equal(streams, 2); assert.equal(posted.length, 1, "the learner's message was sent once");
});

test("the end of the budget and a refusal are told apart", async () => {
  for (const [type, why] of [["budget_reached", "limit"], ["refusal", "refused"], ["retries_exhausted", "failed"]]) { history = []; script = () => emit(idle(`i_${type}`, type)); await assert.rejects(talk(), (e) => e instanceof Stopped && e.why === why); }
});

test("tools check what they are given", () => {
  const shown: Block[] = [], c = { locale: "uz" as const, recent: [{ word: "book", uz: "kitob", ru: "книга" }], show: (b: Block) => void shown.push(b) };
  assert.equal(runTool("make_cards", { title: "x", words: [] }, c).bad, true); assert.equal(runTool("rm", {}, c).bad, true); assert.equal(shown.length, 0);
  assert.match(runTool("look_up", { words: ["kitob"] }, c).text, /"word":"book"/); assert.match(runTool("my_words", {}, c).text, /kitob/);
  assert.equal(runTool("ask_quiz", { words: ["book", "water", "house"] }, c).bad, false); assert.equal(shown[0].kind, "quiz");
  assert.ok(toolParams.every((t) => t.input_schema.type === "object" && t.description.length > 40));
});
