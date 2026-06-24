/**
 * Auth + connectivity smoke test.
 *
 * Confirms the Claude Agent SDK can talk to Claude using the existing Claude Code
 * login — NO ANTHROPIC_API_KEY required. Run before anything else:
 *
 *   npm run smoke
 *
 * Expected output: `Smoke result: "PONG"` and a non-zero cost line.
 */
import { query } from "@anthropic-ai/claude-agent-sdk";

const prompt = "Reply with exactly one word and nothing else: PONG";

let text = "";
let cost = 0;
let errored: string | null = null;

for await (const message of query({
  prompt,
  options: {
    model: "sonnet",
    maxTurns: 1,
    permissionMode: "bypassPermissions",
    allowDangerouslySkipPermissions: true,
    settingSources: [],
  },
})) {
  if (message.type === "result") {
    if (message.subtype === "success") {
      text = message.result;
      cost = message.total_cost_usd;
    } else {
      errored = message.subtype;
    }
  }
}

if (errored) {
  console.error(`Smoke FAILED: result error subtype = ${errored}`);
  process.exit(1);
}

console.log(`Smoke result: ${JSON.stringify(text.trim())}`);
console.log(`Cost (USD): ${cost}`);
console.log("Auth OK — SDK reached Claude via Claude Code login (no API key needed).");
