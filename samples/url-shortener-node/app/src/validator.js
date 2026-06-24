import { ValidationError } from './errors.js';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validate and normalize a candidate URL.
 *
 * Accepts only non-empty strings that parse as a WHATWG URL with an
 * `http:` or `https:` protocol. Returns the normalized URL string
 * (as produced by the URL constructor's `href`).
 *
 * @param {unknown} value Candidate URL value.
 * @returns {string} The normalized http(s) URL string.
 * @throws {ValidationError} If the value is not a string, is empty, is not a
 *   syntactically valid URL, or does not use the http/https scheme.
 */
export function validateUrl(value) {
  if (typeof value !== 'string') {
    throw new ValidationError(
      `URL must be a string, received ${value === null ? 'null' : typeof value}`,
    );
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError('URL must be a non-empty string');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError(`Invalid URL: "${value}" is not a valid URL`);
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new ValidationError(
      `Invalid URL scheme "${parsed.protocol}"; only http and https are supported`,
    );
  }

  return parsed.href;
}
