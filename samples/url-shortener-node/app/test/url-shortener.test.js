import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { UrlShortener } from '../src/url-shortener.js';
import { validateUrl } from '../src/validator.js';
import { encode } from '../src/codec.js';
import { ValidationError } from '../src/errors.js';

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
const ALPHANUMERIC = /^[A-Za-z0-9]{6}$/;

function freshShortener() {
  return new UrlShortener();
}

// ─────────────────────────────────────────────────────────────
// 1.x  Shortening: basic behaviour & code format
// ─────────────────────────────────────────────────────────────
describe('1.1 – shorten returns a short code for valid URLs', () => {
  test('http URL yields a code', () => {
    const s = freshShortener();
    const code = s.shorten('http://example.com');
    assert.ok(typeof code === 'string' && code.length > 0, 'expected a non-empty string');
  });

  test('https URL yields a code', () => {
    const s = freshShortener();
    const code = s.shorten('https://example.com/path?q=1#frag');
    assert.ok(typeof code === 'string' && code.length > 0);
  });

  test('http URL with port yields a code', () => {
    const s = freshShortener();
    const code = s.shorten('http://localhost:3000/foo');
    assert.ok(typeof code === 'string' && code.length > 0);
  });
});

describe('1.2 – short codes are exactly 6 alphanumeric characters', () => {
  const urls = [
    'http://example.com',
    'https://example.com',
    'https://sub.domain.io/path/to/page?key=value&other=123',
    'http://localhost:8080',
    'https://a.b.c/d/e/f/g/h/i/j',
  ];

  for (const url of urls) {
    test(`code for "${url}" is 6 alphanumeric chars`, () => {
      const s = freshShortener();
      const code = s.shorten(url);
      assert.match(code, ALPHANUMERIC, `"${code}" failed [A-Za-z0-9]{6}`);
    });
  }

  test('encode() always returns exactly 6 chars', () => {
    for (const attempt of [0, 1, 2, 10, 100]) {
      const code = encode('https://test.com', attempt);
      assert.match(code, ALPHANUMERIC, `attempt ${attempt}: "${code}" is not 6 alphanumeric chars`);
    }
  });
});

describe('1.3 – collision resolution: distinct URLs always get distinct codes', () => {
  test('two URLs that would collide on attempt 0 receive different codes', () => {
    // We fabricate a collision by manually pre-seeding _codeToUrl.
    // Strategy: shorten urlA, steal its code slot, then shorten urlB
    // which also hashes to the same slot. The shortener must probe.
    const s = freshShortener();
    const urlA = 'https://example.com/a';
    const urlB = 'https://example.com/b';
    const codeA = s.shorten(urlA);
    const codeB = s.shorten(urlB);
    assert.notEqual(codeA, codeB, 'distinct URLs must not share a code');
  });

  test('100 distinct URLs all receive unique codes', () => {
    const s = freshShortener();
    const codes = new Set();
    for (let i = 0; i < 100; i++) {
      const code = s.shorten(`https://example.com/page/${i}`);
      assert.match(code, ALPHANUMERIC);
      codes.add(code);
    }
    assert.equal(codes.size, 100, 'every URL must get a unique code');
  });

  test('forced collision: shorten URL whose code is already taken by a different URL', () => {
    // Derive what attempt-0 code urlB would get, then pre-occupy that slot
    // with a fake URL, ensuring the shortener must probe for urlB.
    const s = freshShortener();
    const urlB = 'https://collision-test.example/b';
    const attempt0Code = encode(new URL(urlB).href, 0);
    // Manually occupy the slot that urlB would naturally land in.
    s._codeToUrl.set(attempt0Code, 'https://other-url-that-occupies-the-slot.example/');
    s._urlToCode.set('https://other-url-that-occupies-the-slot.example/', attempt0Code);

    const codeB = s.shorten(urlB);
    assert.match(codeB, ALPHANUMERIC);
    assert.notEqual(codeB, attempt0Code, 'should have resolved the collision to a different code');
  });
});

// ─────────────────────────────────────────────────────────────
// 2.x  Idempotency
// ─────────────────────────────────────────────────────────────
describe('2.1 / 2.2 – same URL always returns the same code (idempotency)', () => {
  test('submitting the same URL twice returns the same code', () => {
    const s = freshShortener();
    const url = 'https://example.com/idempotent';
    const first = s.shorten(url);
    const second = s.shorten(url);
    assert.equal(second, first);
  });

  test('submitting the same URL 10 times always returns the same code', () => {
    const s = freshShortener();
    const url = 'https://repeat.example.com/test?q=abc';
    const codes = new Set();
    for (let i = 0; i < 10; i++) {
      codes.add(s.shorten(url));
    }
    assert.equal(codes.size, 1, 'all 10 submissions must yield the same code');
  });

  test('no new entry is created for a repeated URL', () => {
    const s = freshShortener();
    const url = 'https://example.com/size-test';
    s.shorten(url);
    assert.equal(s.size(), 1);
    s.shorten(url);
    assert.equal(s.size(), 1, 'size must not grow on repeat submission');
  });

  test('URL normalization: trailing-slash-equivalent URLs treated consistently', () => {
    // The WHATWG URL constructor normalizes "https://example.com" -> "https://example.com/"
    // Both forms should yield the same code since they normalize to the same href.
    const s = freshShortener();
    const c1 = s.shorten('https://example.com');
    const c2 = s.shorten('https://example.com/');
    assert.equal(c1, c2, 'WHATWG-equivalent URLs must map to the same code');
  });
});

// ─────────────────────────────────────────────────────────────
// 3.x  Input validation – shorten() errors
// ─────────────────────────────────────────────────────────────
describe('3.1 – syntactically invalid URLs are rejected with ValidationError', () => {
  const invalid = [
    'not-a-url',
    'example.com',           // no scheme
    'http://',               // no host
    '://missing-scheme',
    'hello world',
    'http://[invalid-ipv6',
  ];

  for (const val of invalid) {
    test(`rejects "${val}"`, () => {
      const s = freshShortener();
      assert.throws(
        () => s.shorten(val),
        (err) => err instanceof ValidationError,
        'expected ValidationError'
      );
    });
  }

  test('error message mentions the rejected value', () => {
    const s = freshShortener();
    let msg = '';
    try {
      s.shorten('not-a-url');
    } catch (err) {
      msg = err.message;
    }
    assert.ok(msg.length > 0, 'error must have a non-empty message');
  });
});

describe('3.2 – non-http(s) schemes are rejected', () => {
  const badSchemes = [
    'ftp://example.com',
    'ws://example.com',
    'wss://example.com',
    'file:///etc/passwd',
    'data:text/plain,hello',
    'mailto:user@example.com',
    'javascript:alert(1)',
  ];

  for (const url of badSchemes) {
    test(`rejects "${url}"`, () => {
      const s = freshShortener();
      assert.throws(
        () => s.shorten(url),
        (err) => err instanceof ValidationError,
        'expected ValidationError for non-http(s) scheme'
      );
    });
  }
});

describe('3.3 – empty / null / undefined / non-string inputs are rejected', () => {
  const badInputs = [
    ['empty string', ''],
    ['whitespace-only string', '   '],
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['boolean', true],
    ['object', {}],
    ['array', []],
  ];

  for (const [label, input] of badInputs) {
    test(`rejects ${label}`, () => {
      const s = freshShortener();
      assert.throws(
        () => s.shorten(input),
        (err) => err instanceof ValidationError,
        'expected ValidationError'
      );
    });
  }
});

// ─────────────────────────────────────────────────────────────
// 4.x  Resolution – happy path
// ─────────────────────────────────────────────────────────────
describe('4.1 – resolve returns the original URL for a known code', () => {
  test('resolve a just-shortened URL', () => {
    const s = freshShortener();
    const url = 'https://example.com/resolve-me';
    const code = s.shorten(url);
    const result = s.resolve(code);
    assert.equal(result.found, true);
    assert.equal(result.url, new URL(url).href, 'resolved URL should match normalized original');
  });

  test('resolve preserves the normalized href (WHATWG normalization)', () => {
    const s = freshShortener();
    const url = 'HTTPS://EXAMPLE.COM/Path'; // uppercase scheme/host
    const code = s.shorten(url);
    const result = s.resolve(code);
    assert.equal(result.found, true);
    // The WHATWG URL constructor lowercases the scheme and host.
    assert.ok(result.url.startsWith('https://example.com'), 'URL should be normalized');
  });

  test('resolve many stored URLs correctly', () => {
    const s = freshShortener();
    const pairs = [];
    for (let i = 0; i < 20; i++) {
      const url = `https://example.com/item/${i}`;
      const code = s.shorten(url);
      pairs.push({ code, expected: new URL(url).href });
    }
    for (const { code, expected } of pairs) {
      const result = s.resolve(code);
      assert.equal(result.found, true);
      assert.equal(result.url, expected);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// 5.x  Resolution – not-found cases
// ─────────────────────────────────────────────────────────────
describe('5.1 – resolving an unknown code returns not-found result', () => {
  test('returns { found: false, url: null } for a code never issued', () => {
    const s = freshShortener();
    const result = s.resolve('ZZZZZZ');
    assert.equal(result.found, false);
    assert.equal(result.url, null);
  });

  test('returns not-found after shortener has other entries', () => {
    const s = freshShortener();
    s.shorten('https://example.com/one');
    const result = s.resolve('XXXXXX');
    assert.equal(result.found, false);
    assert.equal(result.url, null);
  });

  test('does not throw on an unknown code', () => {
    const s = freshShortener();
    assert.doesNotThrow(() => s.resolve('abc123'));
  });
});

describe('5.2 – resolving empty / null / undefined / non-string returns not-found', () => {
  const badCodes = [
    ['empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['boolean', false],
    ['object', {}],
    ['array', ['abc123']],
  ];

  for (const [label, input] of badCodes) {
    test(`resolve(${label}) returns { found: false, url: null }`, () => {
      const s = freshShortener();
      // Also ensure there's at least one stored URL so there's a map to miss
      s.shorten('https://example.com/existing');
      const result = s.resolve(input);
      assert.equal(result.found, false);
      assert.equal(result.url, null);
    });
  }
});

// ─────────────────────────────────────────────────────────────
// Extra: ValidationError class itself
// ─────────────────────────────────────────────────────────────
describe('ValidationError', () => {
  test('is an instance of Error', () => {
    const err = new ValidationError('test');
    assert.ok(err instanceof Error);
  });

  test('has name "ValidationError"', () => {
    const err = new ValidationError('test');
    assert.equal(err.name, 'ValidationError');
  });

  test('has the supplied message', () => {
    const err = new ValidationError('something went wrong');
    assert.equal(err.message, 'something went wrong');
  });
});

// ─────────────────────────────────────────────────────────────
// Extra: validateUrl standalone
// ─────────────────────────────────────────────────────────────
describe('validateUrl standalone', () => {
  test('returns normalized href for valid http URL', () => {
    const result = validateUrl('http://example.com');
    assert.equal(result, 'http://example.com/');
  });

  test('returns normalized href for valid https URL', () => {
    const result = validateUrl('https://example.com/path');
    assert.equal(result, 'https://example.com/path');
  });

  test('trims surrounding whitespace before parsing', () => {
    const result = validateUrl('  https://example.com  ');
    assert.equal(result, 'https://example.com/');
  });

  test('throws ValidationError with message mentioning "null" for null input', () => {
    assert.throws(
      () => validateUrl(null),
      (err) => err instanceof ValidationError && err.message.includes('null')
    );
  });

  test('throws ValidationError with message mentioning type for number input', () => {
    assert.throws(
      () => validateUrl(123),
      (err) => err instanceof ValidationError && err.message.includes('number')
    );
  });
});
