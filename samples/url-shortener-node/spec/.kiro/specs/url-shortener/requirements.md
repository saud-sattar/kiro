# Requirements — url-shortener

## Introduction

A small, self-contained URL shortener library implemented as a single in-memory Node.js (ESM) service. It exposes two core operations: `shorten(url)`, which validates a long http(s) URL and returns a deterministic 6-character alphanumeric short code (idempotent for repeat submissions), and `resolve(code)`, which returns the original URL for a known code or a clear not-found result otherwise. Invalid inputs are rejected with descriptive validation errors. The service has no network, database, or filesystem dependencies and is fully unit-testable with Node's built-in test runner.

> Acceptance criteria use **EARS** notation (Easy Approach to Requirements Syntax):
> `WHEN <trigger> THE SYSTEM SHALL <response>` and related patterns. Each is testable.

## Requirements

### Requirement 1: Shorten a valid URL

**User Story:** As a user, I want to submit a long URL and receive a short code, so that I can share a compact link.

#### Acceptance Criteria

1. _(1.1, event)_ WHEN a user submits a valid http or https URL THE SYSTEM SHALL return a short code for that URL
2. _(1.2, ubiquitous)_ THE SYSTEM SHALL produce short codes that are exactly 6 characters long and composed only of alphanumeric characters [A-Za-z0-9]
3. _(1.3, event)_ WHEN two distinct URLs would map to the same short code THE SYSTEM SHALL deterministically assign a distinct 6-character alphanumeric code to the second URL so that no two different URLs share a code

### Requirement 2: Idempotent shortening

**User Story:** As a user, I want submitting the same long URL to always return the same short code, so that links are stable and not duplicated.

#### Acceptance Criteria

1. _(2.1, event)_ WHEN a user submits a long URL that has already been shortened THE SYSTEM SHALL return the same short code that was originally issued for that URL
2. _(2.2, state)_ WHILE a URL remains stored THE SYSTEM SHALL not allocate a new code for repeat submissions of the identical URL

### Requirement 3: Reject invalid input

**User Story:** As a user, I want clear errors when I submit something that is not a valid http(s) URL, so that I understand why my request failed.

#### Acceptance Criteria

1. _(3.1, unwanted)_ IF a submitted value is not a syntactically valid http(s) URL THEN THE SYSTEM SHALL reject it by throwing a validation error with a clear message
2. _(3.2, unwanted)_ IF a submitted value has a scheme other than http or https THEN THE SYSTEM SHALL reject it with a validation error
3. _(3.3, unwanted)_ IF a submitted value is empty, null, undefined, or not a string THEN THE SYSTEM SHALL reject it with a validation error

### Requirement 4: Resolve a known code

**User Story:** As a user, I want visiting a short code to return the original URL, so that the short link works.

#### Acceptance Criteria

1. _(4.1, event)_ WHEN a user resolves a short code that was previously issued THE SYSTEM SHALL return the original URL associated with that code

### Requirement 5: Handle unknown codes

**User Story:** As a user, I want a clear not-found result when I resolve a code that does not exist, so that I am not given a wrong or misleading URL.

#### Acceptance Criteria

1. _(5.1, unwanted)_ IF a user resolves a short code that was never created THEN THE SYSTEM SHALL return a not-found result rather than a URL
2. _(5.2, unwanted)_ IF a user resolves a value that is empty, null, undefined, or not a string THEN THE SYSTEM SHALL return a not-found result
