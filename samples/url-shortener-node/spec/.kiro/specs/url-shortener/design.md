# Design — url-shortener

## Architecture Overview

A single in-memory library exposed through a UrlShortener class composed of three pure helper modules. Public surface: `shorten(url)` and `resolve(code)`. `shorten` validates the URL (validator module), normalizes it, checks an existing url→code map for idempotency, and otherwise derives a deterministic 6-char alphanumeric code (codec module) with linear-probe collision resolution before storing both directions of the mapping in two in-memory Maps (store). `resolve` performs a lookup in the code→url Map, returning a structured not-found result when absent. No randomness, time, network, database, or filesystem is used; all state lives in instance-level Maps so each instance is isolated and tests are deterministic.

## Components & Interfaces

### validator (src/validator.js)

- **Responsibility:** Validate and normalize a candidate URL, ensuring it is a non-empty string parseable as an http(s) URL.
- **Interface:** validateUrl(value: unknown): string  // returns normalized URL string; throws ValidationError on invalid input, non-string, or non-http(s) scheme

### codec (src/codec.js)

- **Responsibility:** Deterministically derive a 6-character alphanumeric code from a string and provide collision-perturbation for repeated derivations.
- **Interface:** encode(input: string, attempt: number = 0): string  // returns a 6-char [A-Za-z0-9] code; varying `attempt` yields a different deterministic code for collision resolution

### UrlShortener (src/url-shortener.js)

- **Responsibility:** Orchestrate validation, idempotent code allocation with collision handling, storage, and resolution over in-memory state.
- **Interface:** class UrlShortener { shorten(url: string): string; resolve(code: string): { found: boolean, url: string | null }; size(): number }

### errors (src/errors.js)

- **Responsibility:** Define typed error(s) so callers and tests can distinguish validation failures from other errors.
- **Interface:** class ValidationError extends Error { name = 'ValidationError' }

## Data Models

- urlToCode: Map<string, string> — normalized URL → issued short code (enables idempotency).
- codeToUrl: Map<string, string> — short code → original normalized URL (enables resolution and collision detection).
- ResolveResult: { found: boolean, url: string | null } — found=true with url set for known codes; found=false with url=null otherwise.
- ShortCode: string of length 6 drawn from the alphabet [A-Za-z0-9] (62 symbols).

## Error Handling & Edge Cases

- Invalid, empty, non-string, or non-http(s) input to shorten() throws ValidationError with a descriptive message (criteria 3.1, 3.2, 3.3).
- resolve() never throws for lookup misses or malformed input; it returns { found: false, url: null } (criteria 5.1, 5.2).
- Code collisions between distinct URLs are resolved by re-encoding with an incremented attempt counter until a free code is found, guaranteeing uniqueness (criterion 1.3).
- Repeat submissions short-circuit via urlToCode before code generation, guaranteeing idempotency and no duplicate allocation (criteria 2.1, 2.2).

## Testing Strategy

Use Node's built-in test runner with coverage (`node --test --experimental-test-coverage`). Unit tests per module under test/: validator accepts http/https and rejects bad schemes, empty/non-string, and malformed URLs; codec returns deterministic 6-char alphanumeric codes and varies output by attempt; UrlShortener tests cover happy-path shorten+resolve round trip, idempotency (same URL → same code, size unchanged), code format (6 chars, alphanumeric), forced collision yielding distinct codes for distinct URLs, unknown-code not-found, and malformed resolve input not-found. All tests are deterministic with no mocks of time or randomness.

## Technology Stack

- Target stack: **node**
