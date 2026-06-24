/**
 * Typed error thrown when input fails validation. Callers and tests can
 * distinguish validation failures from other errors by checking
 * `err instanceof ValidationError` or `err.name === 'ValidationError'`.
 */
export class ValidationError extends Error {
  /**
   * @param {string} message Human-readable description of why validation failed.
   */
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}
