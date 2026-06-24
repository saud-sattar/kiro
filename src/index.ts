/**
 * AutoSpec CLI entrypoint.
 *
 *   npm run autospec -- briefs/url-shortener.json
 *
 * A single brief file triggers the whole autonomous pipeline:
 * Spec → Build → Test → (self-repair loop) → Review, writing all artifacts under runs/.
 */
import { readFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import pc from "picocolors";
import { BriefSchema } from "./schemas";
import { runPipeline } from "./pipeline";
import { printSummary, writeReport } from "./report";
import { log } from "./log";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");

/** Concatenate every .kiro/steering/*.md file as project steering context. */
function loadSteering(): string {
  const dir = join(REPO_ROOT, ".kiro", "steering");
  if (!existsSync(dir)) return "";
  const parts: string[] = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".md")).sort()) {
    parts.push(`## ${f}\n${readFileSync(join(dir, f), "utf8").trim()}`);
  }
  return parts.join("\n\n");
}

async function main(): Promise<void> {
  const briefArg = process.argv[2];
  if (!briefArg) {
    console.error(pc.red("usage: npm run autospec -- <path-to-brief.json>"));
    console.error("example: npm run autospec -- briefs/url-shortener.json");
    process.exit(2);
  }

  const briefPath = resolve(process.cwd(), briefArg);
  if (!existsSync(briefPath)) {
    console.error(pc.red(`brief not found: ${briefPath}`));
    process.exit(2);
  }

  let brief;
  try {
    brief = BriefSchema.parse(JSON.parse(readFileSync(briefPath, "utf8")));
  } catch (err) {
    console.error(pc.red(`invalid brief: ${(err as Error).message}`));
    process.exit(2);
  }

  log.banner(`AutoSpec · ${brief.feature} · stack=${brief.stack} · coverage≥${brief.coverageThreshold}%`);
  log.info(`Brief: ${brief.brief}`);
  log.info(pc.dim("Auth: Claude Code login (no API key). Agents run autonomously — no prompts mid-run."));

  const runsRoot = join(REPO_ROOT, "runs");
  mkdirSync(runsRoot, { recursive: true });

  const { manifest, ok } = await runPipeline(brief, loadSteering(), runsRoot);
  const reportPath = writeReport(manifest);
  printSummary(manifest);
  log.info(`Full report: ${reportPath}`);

  process.exit(ok ? 0 : 1);
}

main().catch((err) => {
  console.error(pc.red(`fatal: ${(err as Error).stack ?? err}`));
  process.exit(1);
});
