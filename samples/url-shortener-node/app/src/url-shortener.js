import { validateUrl } from './validator.js';
import { encode } from './codec.js';

/**
 * @typedef {Object} ResolveResult
 * @property {boolean} found Whether the code was known.
 * @property {string|null} url The original URL when found, otherwise null.
 */

/**
 * In-memory, deterministic URL shortener.
 *
 * Each instance keeps its own isolated state in two Maps, so instances do not
 * share data and behaviour is fully reproducible (no randomness, time,
 * network, database, or filesystem).
 */
export class UrlShortener {
  constructor() {
    /** @type {Map<string, string>} normalized URL -> issued short code */
    this._urlToCode = new Map();
    /** @type {Map<string, string>} short code -> original normalized URL */
    this._codeToUrl = new Map();
  }

  /**
   * Shorten a valid http(s) URL into a 6-character alphanumeric code.
   *
   * Idempotent: submitting an already-stored URL returns the original code
   * without allocating a new one. Distinct URLs always receive distinct codes;
   * collisions are resolved by re-encoding with an incremented attempt counter.
   *
   * @param {string} url A valid http or https URL.
   * @returns {string} The 6-character short code.
   * @throws {import('./errors.js').ValidationError} On invalid input.
   */
  shorten(url) {
    const normalized = validateUrl(url);

    // Idempotency: return the existing code for a known URL.
    const existing = this._urlToCode.get(normalized);
    if (existing !== undefined) {
      return existing;
    }

    // Derive a deterministic code, probing on collisions with distinct URLs.
    let attempt = 0;
    let code = encode(normalized, attempt);
    while (this._codeToUrl.has(code)) {
      attempt += 1;
      code = encode(normalized, attempt);
    }

    this._urlToCode.set(normalized, code);
    this._codeToUrl.set(code, normalized);
    return code;
  }

  /**
   * Resolve a short code to its original URL.
   *
   * Never throws: unknown codes and malformed input both yield a not-found
   * result.
   *
   * @param {string} code The short code to resolve.
   * @returns {ResolveResult} `{ found: true, url }` when known, else
   *   `{ found: false, url: null }`.
   */
  resolve(code) {
    if (typeof code !== 'string' || code.length === 0) {
      return { found: false, url: null };
    }
    const url = this._codeToUrl.get(code);
    if (url === undefined) {
      return { found: false, url: null };
    }
    return { found: true, url };
  }

  /**
   * Number of distinct URLs currently stored.
   * @returns {number}
   */
  size() {
    return this._urlToCode.size;
  }
}
