// Connects the AI teacher to Claude. It needs a paid Claude Console account; see README, "AI ustoz".
//   npm run tutor          make the agent, or bring it up to date after lib/agent.ts has changed
//   npm run tutor -- off   delete all conversations and go back to the built-in teacher
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { FILE, MODEL, sweep, SYSTEM, toolParams, type Setup } from "../lib/agent.ts";

const old: Setup | null = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : null;
const about = { name: "Wonders teacher", model: { id: MODEL, effort: "low" as const }, system: SYSTEM, tools: toolParams };
try {
  if (process.argv[2] === "off") {
    if (old) { console.log(`Deleted ${await sweep(old, new Date())} conversations.`); rmSync(FILE); }
    console.log("The built-in teacher answers now. Restart the site.");
  } else {
    const client = new Anthropic();
    const agent = old ? await client.beta.agents.update(old.agent, { ...about, version: old.version }) : await client.beta.agents.create(about);
    const environment = old?.environment ?? (await client.beta.environments.create({ name: "wonders-teacher", config: { type: "cloud", networking: { type: "limited" } } })).id;
    writeFileSync(FILE, JSON.stringify({ agent: agent.id, version: agent.version, environment } satisfies Setup, null, 2));
    console.log("Claude is connected. Restart the site and open /tutor.");
  }
} catch (e) { console.error(e instanceof Anthropic.AuthenticationError || !(e instanceof Anthropic.APIError) ? `Not signed in, or no connection: ${(e as Error).message}` : `Claude answered ${e.status}: ${e.message}`); process.exitCode = 1; }
