/**
 * Thin, deterministic wrapper around the Claude Agent SDK `query()`.
 *
 * Each AutoSpec pipeline stage is ONE `runAgent()` call configured as its own
 * specialised agent (own system prompt, tool set, model, cwd, optional JSON
 * schema). We orchestrate the stages in plain TypeScript (see pipeline.ts)
 * rather than via emergent subagent delegation, so the handoff is fully
 * deterministic and every artifact is captured.
 *
 * Auth: uses the existing Claude Code login. No ANTHROPIC_API_KEY required
 * (it is only a fallback the SDK reads from the environment if present).
 */
import { query } from "@anthropic-ai/claude-agent-sdk";
import { log } from "./log";

export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export interface RunAgentParams {
  /** short label used in the live log, e.g. "spec" / "build" / "test" */
  label: string;
  systemPrompt: string;
  prompt: string;
  /** model alias: 'opus' | 'sonnet' | 'haiku' (default 'opus') */
  model?: string;
  effort?: Effort;
  /** working directory the agent's file/bash tools operate in */
  cwd?: string;
  /** tools to remove for this stage (e.g. ["Bash","Write","Edit"] => read-only) */
  disallowedTools?: string[];
  /** when set, the final answer is coerced to this JSON Schema (structured_output) */
  jsonSchema?: Record<string, unknown>;
  maxTurns?: number;
  /** stream each tool call to the live log (default true) */
  streamTools?: boolean;
}

export interface RunAgentResult<T = unknown> {
  ok: boolean;
  text: string;
  structured?: T;
  costUsd: number;
  numTurns: number;
  errorSubtype?: string;
}

/** Best-effort JSON extraction from free text, used as a fallback if the SDK
 *  did not return a `structured_output` for a schema-constrained stage. */
function extractJson(text: string): unknown | undefined {
  const candidates: string[] = [];
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1]);
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first !== -1 && last > first) candidates.push(text.slice(first, last + 1));
  for (const c of candidates) {
    try {
      return JSON.parse(c.trim());
    } catch {
      /* try next candidate */
    }
  }
  return undefined;
}

function summariseToolInput(name: string, input: Record<string, unknown> | undefined): string {
  if (!input) return "";
  const s = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v ?? ""));
  switch (name) {
    case "Bash":
      return s(input.command);
    case "Write":
    case "Edit":
    case "Read":
      return s(input.file_path ?? input.path);
    case "Glob":
    case "Grep":
      return s(input.pattern);
    default:
      return s(input).slice(0, 88);
  }
}

export async function runAgent<T = unknown>(p: RunAgentParams): Promise<RunAgentResult<T>> {
  const stream = p.streamTools ?? true;
  const result: RunAgentResult<T> = { ok: false, text: "", costUsd: 0, numTurns: 0 };

  for await (const message of query({
    prompt: p.prompt,
    options: {
      systemPrompt: p.systemPrompt,
      model: p.model ?? "opus",
      cwd: p.cwd,
      maxTurns: p.maxTurns ?? 80,
      permissionMode: "bypassPermissions",
      allowDangerouslySkipPermissions: true,
      // isolate: do not load user/project CLAUDE.md or settings into the agent
      settingSources: [],
      ...(p.disallowedTools ? { disallowedTools: p.disallowedTools } : {}),
      ...(p.effort ? { effort: p.effort } : {}),
      ...(p.jsonSchema ? { outputFormat: { type: "json_schema", schema: p.jsonSchema } } : {}),
    },
  })) {
    const m = message as Record<string, any>;

    if (stream && m.type === "assistant") {
      for (const block of m.message?.content ?? []) {
        if (block?.type === "tool_use") {
          log.tool(p.label, block.name, summariseToolInput(block.name, block.input));
        }
      }
    }

    if (m.type === "result") {
      result.costUsd = m.total_cost_usd ?? 0;
      result.numTurns = m.num_turns ?? 0;
      if (m.subtype === "success") {
        result.ok = !m.is_error;
        result.text = m.result ?? "";
        result.structured = (m.structured_output as T) ?? undefined;
        if (p.jsonSchema && result.structured === undefined) {
          // fallback: the model emitted JSON in text rather than structured_output
          result.structured = extractJson(result.text) as T | undefined;
        }
      } else {
        result.errorSubtype = m.subtype;
        result.text = m.result ?? "";
      }
    }
  }

  return result;
}
