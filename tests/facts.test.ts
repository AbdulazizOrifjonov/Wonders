import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { best, quick, sum, wiki } from "../lib/facts.ts";
import { reply, unanswered } from "../lib/tutor.ts";
test("sums are worked out, and nothing else is run", () => {
  for (const [s, v] of [["2+2*2", 6], ["(2+3)*4", 20], ["2^3^2", 512], ["10/4", 2.5], ["-3+5", 2], ["0.1+0.2", 0.3], ["1/0", null], ["2+", null], ["alert(1)", null], ["7", null], ["2**3", null], ["(((", null]] as const) assert.equal(sum(s), v, s);
});
test("questions with numbers get their answer", () => {
  const value = (s: string, l: "uz" | "ru" | "en") => quick(s, l)?.text.split("= ")[1]?.replace(/[*\u00a0 ]/g, "");
  assert.equal(value("25 * 4 nechchi?", "uz"), "100"); assert.equal(value("yigirma besh karra to'rt nechchi bo'ladi", "uz"), "100"); assert.equal(value("12 ni 5 ga ko'paytirsa nechchi", "uz"), "60"); assert.equal(value("200 ning 15 foizi", "uz"), "30");
  assert.equal(value("сколько будет 144 : 12", "ru"), "12"); assert.equal(value("what is 15% of 200", "en"), "30"); assert.equal(value("7 times 8", "en"), "56"); assert.equal(quick("men 5 ta kitob oldim", "uz"), null); assert.equal(quick("2026", "uz"), null); assert.equal(quick("Present Perfect nima?", "uz"), null);
});
test("the date and the time are known", () => {
  const now = new Date("2026-12-24T03:05:00Z"); assert.match(quick("bugun qaysi kun?", "uz", now)!.text, /2026-yil 24-dekabr, payshanba/); assert.match(quick("soat necha bo'ldi", "uz", now)!.text, /08:05/); assert.match(quick("какой сегодня день", "ru", now)!.text, /четверг/); assert.match(quick("what day is it today", "en", now)!.text, /Thursday/);
});
test("the page that fits the question is taken, or none", () => {
  const page = (title: string, index: number, extract: string) => ({ title, index, extract, fullurl: "https://x" });
  const pages = [page("2009", 1, "2009 bu yil oddiy yil hisoblanadi va payshanba kunidan boshlanadi."), page("Oʻzbekiston", 2, "Oʻzbekiston Markaziy Osiyodagi mamlakat. Poytaxti Toshkent shahri.")];
  assert.equal(best("O'zbekiston poytaxti qayer?", pages)?.title, "Oʻzbekiston"); assert.equal(best("eng baland tog' qaysi", pages), null); assert.equal(best("bu nima", pages), null);
  const sky = [page("Голубое небо", 1, "«Голубое небо» (англ. Blue Sky) — американский драматический фильм режиссёра Тони Ричардсона."), page("Небо", 2, "Небо — пространство над поверхностью Земли. Днём небо голубое из-за рассеяния света.")];
  assert.equal(best("Почему небо голубое?", sky)?.title, "Небо"); assert.equal(best("фильм Голубое небо", sky)?.title, "Голубое небо");
});
test("more ways to ask for a sum", () => {
  const value = (s: string, l: "uz" | "ru" | "en") => quick(s, l)?.text.split("= ")[1]?.replace(/[*\u00a0 ]/g, "");
  assert.equal(value("besh karra besh", "uz"), "25"); assert.equal(value("yuz bo'linadi to'rt", "uz"), "25"); assert.equal(value("сто плюс пятьдесят", "ru"), "150"); assert.equal(value("сколько будет пять умножить на шесть", "ru"), "30"); assert.equal(value("ten divided by four", "en"), "2,5".replace(",", ".")); assert.equal(value("1 000 000 / 8", "uz"), "125000"); assert.equal(value("9 ning kvadrati nechchi", "uz"), "81");
  assert.equal(quick("yigirma birinchi asr", "uz"), null); assert.equal(quick("tel 90-123", "uz")?.text ?? null, null);
});
test("a short breakdown of Wikipedia is waited out, a long one is reported", async () => {
  let calls = 0, broken = 1;
  const server = createServer((_, res) => { calls++; if (broken-- > 0) { res.statusCode = 503; return res.end("busy"); } res.end(JSON.stringify({ query: { pages: [{ title: "Amir Temur", index: 1, extract: "Amir Temur buyuk sarkarda va davlat arbobi, Temuriylar davlati asoschisi.", fullurl: "https://x" }] } })); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r)); const host = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  try {
    assert.match((await wiki("Amir Temur kim bo'lgan?", "uz", AbortSignal.timeout(9000), host))!.text, /sarkarda/); assert.equal(calls, 2);
    broken = 99; await assert.rejects(wiki("Bobur kim bo'lgan?", "uz", AbortSignal.timeout(9000), host), /503/);
  } finally { server.close(); }
});
test("a question without an answer is not answered with a word-for-word translation", () => {
  const q = "Amir Temur kim bo'lgan?", mine = reply(q, "uz", Math.random, []); assert.ok(mine.lost);
  const away = unanswered(q, "uz", mine, true); assert.equal(away.blocks.length, 1); assert.match(JSON.stringify(away.blocks), /Vikipediya.*hozir javob bermayapti/); assert.equal(away.next[0], q);
  assert.match(JSON.stringify(unanswered(q, "uz", mine, false).blocks[0]), /tayyor javobim yo'q/);
  const said = "men maktabga boraman", plain = reply(said, "uz", Math.random, []); assert.equal(unanswered(said, "uz", plain, true), plain);
});
