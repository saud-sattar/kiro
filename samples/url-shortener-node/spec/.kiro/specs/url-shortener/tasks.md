# Implementation Plan — url-shortener

- [ ] 1.1 Scaffold project and module layout
  - Create package.json with "type": "module" and a test script using `node --test --experimental-test-coverage`.
  - Create src/ and test/ directories per structure steering.
  - No external dependencies; Node standard library only.

- [ ] 1.2 Implement ValidationError
  - Add src/errors.js exporting a ValidationError class extending Error with name 'ValidationError'.
  - Include a short JSDoc describing its use.
_Requirements: 3.1, 3.2, 3.3_

- [ ] 1.3 Implement URL validator
  - Add src/validator.js with validateUrl(value) that rejects non-strings and empty strings.
  - Parse with the WHATWG URL constructor; accept only 'http:' and 'https:' protocols.
  - Throw ValidationError with a clear message on any invalid input; return the normalized URL string on success.
_Requirements: 1.1, 3.1, 3.2, 3.3_

- [ ] 1.4 Implement deterministic codec
  - Add src/codec.js with encode(input, attempt=0) producing a 6-character code from the 62-symbol alphanumeric alphabet.
  - Use a deterministic string hash (e.g. FNV-1a style) seeded by input and attempt; map hash bits to alphabet indices.
  - Ensure no randomness or time dependence so output is reproducible.
_Requirements: 1.2, 1.3_

- [ ] 1.5 Implement UrlShortener orchestration
  - Add src/url-shortener.js with a UrlShortener class holding urlToCode and codeToUrl Maps.
  - shorten(url): validate via validateUrl; return existing code if URL already stored (idempotency); otherwise encode with incrementing attempt until an unused code is found, store both directions, and return the code.
  - resolve(code): return { found: true, url } for known codes, else { found: false, url: null }; treat non-string/empty input as not-found.
  - Expose size() for test assertions on idempotency.
_Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 4.1, 5.1, 5.2_

- [ ] 1.6 Write validator unit tests
  - test/validator.test.js: accept valid http and https URLs; reject ftp/other schemes, empty string, null, undefined, non-strings, and malformed URLs with ValidationError.
_Requirements: 3.1, 3.2, 3.3_

- [ ] 1.7 Write codec unit tests
  - test/codec.test.js: assert output length is exactly 6 and only [A-Za-z0-9]; assert determinism for equal (input, attempt); assert differing attempt yields a different code.
_Requirements: 1.2, 1.3_

- [ ] 1.8 Write UrlShortener unit tests
  - test/url-shortener.test.js: happy-path shorten then resolve returns original URL (1.1, 4.1).
  - Idempotency: same URL returns same code and size does not grow (2.1, 2.2).
  - Code format: returned code is 6 alphanumeric chars (1.2).
  - Collision: force two distinct URLs that initially encode to the same code and assert distinct final codes (1.3).
  - Not-found: resolving an unknown code and malformed input both return { found: false, url: null } (5.1, 5.2).
_Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 4.1, 5.1, 5.2_
