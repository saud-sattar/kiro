/**
 * Pretty, timestamped logging for the live pipeline demo.
 * Elapsed-seconds prefix so a watcher can see how long each stage takes.
 */
import pc from "picocolors";

const START = Date.now();

function ts(): string {
  const s = ((Date.now() - START) / 1000).toFixed(1).padStart(6, " ");
  return pc.dim(`[+${s}s]`);
}

export const log = {
  banner(title: string): void {
    const bar = "═".repeat(Math.max(0, 64 - title.length));
    console.log(`\n${pc.bold(pc.cyan(`╔═ ${title} `))}${pc.cyan(bar)}`);
  },
  stage(n: number, name: string, msg = ""): void {
    console.log(
      `\n${ts()} ${pc.bgBlue(pc.white(pc.bold(` STAGE ${n} · ${name} `)))} ${pc.bold(msg)}`,
    );
  },
  info(msg: string): void {
    console.log(`${ts()} ${msg}`);
  },
  ok(msg: string): void {
    console.log(`${ts()} ${pc.green("✓")} ${msg}`);
  },
  warn(msg: string): void {
    console.log(`${ts()} ${pc.yellow("▲")} ${msg}`);
  },
  err(msg: string): void {
    console.log(`${ts()} ${pc.red("✗")} ${msg}`);
  },
  tool(agent: string, tool: string, detail: string): void {
    const d = detail.length > 88 ? detail.slice(0, 85) + "…" : detail;
    console.log(`${ts()}   ${pc.dim("·")} ${pc.cyan(agent)} ${pc.magenta(tool)} ${pc.dim(d)}`);
  },
  cost(label: string, usd: number, turns: number): void {
    console.log(`${ts()}   ${pc.dim(`${label}: $${usd.toFixed(4)} · ${turns} turns`)}`);
  },
};

export function elapsedSeconds(): number {
  return (Date.now() - START) / 1000;
}
