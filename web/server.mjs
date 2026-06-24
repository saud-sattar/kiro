/**
 * AutoSpec local web UI — backend.
 *
 * Serves web/app.html and exposes POST /api/run, which spawns the real pipeline
 * (the same `npm run autospec` CLI) and streams its live log to the browser over
 * Server-Sent Events. When the run finishes it reads the run's artifacts (spec,
 * generated code, test/alignment reports) and sends them as a final `done` event.
 *
 * Node standard library only — no extra dependencies. Run with:  npm run web
 */
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  statSync,
} from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(__dirname, "..");
const PORT = process.env.PORT ? Number(process.env.PORT) : 4173;
const ANSI = /\x1b\[[0-9;]*m/g;

function sse(res, obj) {
  res.write(`data: ${JSON.stringify(obj)}\n\n`);
}

function walk(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (["node_modules", "__pycache__", ".pytest_cache"].includes(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, base, out);
    else if (st.size < 200_000) out.push(relative(base, p).replace(/\\/g, "/"));
  }
  return out;
}

function latestRunDir() {
  const runs = join(REPO, "runs");
  if (!existsSync(runs)) return null;
  const dirs = readdirSync(runs)
    .filter((n) => !n.startsWith("_"))
    .map((n) => join(runs, n))
    .filter((p) => statSync(p).isDirectory());
  dirs.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  return dirs[0] ?? null;
}

function readArtifacts(runDir) {
  const out = { runDir, summary: null, spec: null, requirements: "", files: [] };
  try {
    const specPath = join(runDir, "spec", "spec.json");
    if (existsSync(specPath)) out.spec = JSON.parse(readFileSync(specPath, "utf8"));
  } catch {
    /* ignore */
  }
  try {
    const m = JSON.parse(readFileSync(join(runDir, "reports", "run-manifest.json"), "utf8"));
    out.summary = {
      feature: m.feature,
      stack: m.stack,
      outcome: m.outcome,
      durationSec: m.durationSec,
      totalCostUsd: m.totalCostUsd,
      repairIterations: m.repairIterations,
      coverageThreshold: m.coverageThreshold,
      test: m.testReport,
      review: m.reviewReport,
    };
    const reqPath = join(runDir, "spec", ".kiro", "specs", m.feature, "requirements.md");
    if (existsSync(reqPath)) out.requirements = readFileSync(reqPath, "utf8");
  } catch {
    /* leave defaults */
  }
  try {
    const appDir = join(runDir, "app");
    if (existsSync(appDir)) {
      for (const rel of walk(appDir)) {
        out.files.push({ path: rel, content: readFileSync(join(appDir, rel), "utf8") });
      }
    }
  } catch {
    /* ignore */
  }
  return out;
}

function normalizeBrief(raw) {
  const f = JSON.parse(raw);
  const hints = Array.isArray(f.acceptanceHints)
    ? f.acceptanceHints
    : String(f.acceptanceHints || "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
  return {
    feature:
      (f.feature || "feature")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "feature",
    brief: String(f.brief || "").trim(),
    acceptanceHints: hints,
    stack: f.stack === "python" ? "python" : "node",
    coverageThreshold: Number(f.coverageThreshold) || 80,
  };
}

const server = createServer((req, res) => {
  if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(readFileSync(join(__dirname, "studio.html"), "utf8"));
    return;
  }
  if (req.method === "GET" && req.url === "/basic") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(readFileSync(join(__dirname, "app.html"), "utf8"));
    return;
  }

  if (req.method === "POST" && req.url === "/api/run") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      let brief;
      try {
        brief = normalizeBrief(body);
        if (!brief.brief) throw new Error("brief text is required");
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: String(e.message || e) }));
        return;
      }

      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });

      const webDir = join(REPO, "runs", "_web");
      mkdirSync(webDir, { recursive: true });
      const briefFile = join(webDir, `brief-${Date.now()}.json`);
      writeFileSync(briefFile, JSON.stringify(brief, null, 2));

      sse(res, {
        type: "log",
        line: `▶ starting AutoSpec — feature="${brief.feature}", stack=${brief.stack}, coverage≥${brief.coverageThreshold}%`,
      });

      let runDir = null;
      let finished = false;
      const child = spawn("npm", ["run", "autospec", "--", briefFile.replace(/\\/g, "/")], {
        cwd: REPO,
        shell: true,
      });

      const onData = (buf) => {
        const text = buf.toString().replace(ANSI, "");
        for (const line of text.split(/\r?\n/)) {
          if (!line.trim()) continue;
          if (/^> |^npm (warn|notice|error)/.test(line)) continue; // skip npm preamble/noise
          const m = line.match(/Run directory:\s*(.+)$/);
          if (m) runDir = m[1].trim();
          sse(res, { type: "log", line });
        }
      };
      child.stdout.on("data", onData);
      child.stderr.on("data", onData);

      // The pipeline can fail to spawn at all (e.g. npm missing). Surface it.
      child.on("error", (err) => {
        if (finished) return;
        finished = true;
        sse(res, { type: "log", line: `✗ could not start pipeline: ${err.message}` });
        sse(res, { type: "done", code: -1, artifacts: { summary: null, requirements: "", files: [] } });
        res.end();
      });

      child.on("close", (code) => {
        if (finished) return;
        finished = true;
        const dir = runDir && existsSync(runDir) ? runDir : latestRunDir();
        const artifacts = dir ? readArtifacts(dir) : { summary: null, requirements: "", files: [] };
        sse(res, { type: "done", code, artifacts });
        res.end();
      });

      // Kill the pipeline ONLY when the browser actually disconnects mid-run.
      // IMPORTANT: do not use req.on("close") — in modern Node the request stream
      // emits "close" the moment the POST body is fully received, which would kill
      // the child a few ms after it starts (the cause of the "no output" bug).
      // The response stream's "close" fires when the SSE connection really ends.
      res.on("close", () => {
        if (!finished && !res.writableEnded) {
          try {
            child.kill();
          } catch {
            /* already gone */
          }
        }
      });
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("not found");
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `Port ${PORT} is already in use — another AutoSpec server is probably running.\n` +
        `Stop it, or start this one on a different port:  PORT=4174 npm run web`,
    );
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, () => {
  console.log(`AutoSpec web UI → http://localhost:${PORT}`);
});
