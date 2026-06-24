---
inclusion: always
---

# Tech Steering

- **No external runtime dependencies.** Node standard library / Python standard library only.
- **In-memory state only** — no database, network calls, filesystem persistence, or env config.
- **Pure, importable** functions/classes so logic is unit-testable in isolation.
- Validate inputs and handle error/edge cases explicitly: invalid input, not-found, boundaries, idempotency.
- **Node target:** ESM (`"type": "module"`), Node's built-in test runner
  (`node --test --experimental-test-coverage`). No npm install needed.
- **Python target:** pytest via `uv run --with pytest --with pytest-cov`. No global install needed.
