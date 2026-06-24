const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 6;
const BASE = ALPHABET.length; // 62

// FNV-1a 32-bit constants.
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

/**
 * Compute a deterministic 32-bit FNV-1a hash of a string, returned as an
 * unsigned integer. No randomness or time dependence.
 *
 * @param {string} str Input string.
 * @returns {number} Unsigned 32-bit hash.
 */
function fnv1a(str) {
  let hash = FNV_OFFSET_BASIS;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    // Multiply by FNV prime using Math.imul to stay within 32-bit space.
    hash = Math.imul(hash, FNV_PRIME);
  }
  // Coerce to unsigned 32-bit integer.
  return hash >>> 0;
}

/**
 * Deterministically derive a 6-character alphanumeric code from a string.
 *
 * The same `(input, attempt)` pair always yields the same code; varying
 * `attempt` yields a different deterministic code, enabling linear-probe
 * collision resolution.
 *
 * @param {string} input Source string (typically a normalized URL).
 * @param {number} [attempt=0] Non-negative integer perturbation for collisions.
 * @returns {string} A 6-character code drawn from [A-Za-z0-9].
 */
export function encode(input, attempt = 0) {
  // Seed two independent hash streams so the code uses more than 32 bits of
  // entropy across its 6 characters.
  const seed = `${attempt} ${input}`;
  let h1 = fnv1a(seed);
  let h2 = fnv1a(`${seed} ${h1}`);

  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    let h;
    if (i < 5) {
      h = h1;
      h1 = Math.imul(h1, FNV_PRIME) >>> 0;
    } else {
      h = h2;
      h2 = Math.imul(h2, FNV_PRIME) >>> 0;
    }
    code += ALPHABET[h % BASE];
  }
  return code;
}
