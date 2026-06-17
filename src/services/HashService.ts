// ──────────────────────────────────────────────────────────
// HashService – MD5 & SHA-256 using crypto-js
// Works fully offline; operates on client-side data
// ──────────────────────────────────────────────────────────
import CryptoJS from 'crypto-js';

export interface HashResult {
  md5: string;
  sha256: string;
}

/**
 * Compute MD5 and SHA-256 from a base64-encoded string.
 */
export function hashBase64(base64: string): HashResult {
  const wordArray = CryptoJS.enc.Base64.parse(base64);
  const md5    = CryptoJS.MD5(wordArray).toString(CryptoJS.enc.Hex);
  const sha256 = CryptoJS.SHA256(wordArray).toString(CryptoJS.enc.Hex);
  return { md5, sha256 };
}

/**
 * Compute MD5 and SHA-256 from a plain UTF-8 string
 * (e.g., for text files or previews).
 */
export function hashString(content: string): HashResult {
  const md5    = CryptoJS.MD5(content).toString(CryptoJS.enc.Hex);
  const sha256 = CryptoJS.SHA256(content).toString(CryptoJS.enc.Hex);
  return { md5, sha256 };
}

/**
 * Compute MD5 and SHA-256 from a Uint8Array.
 */
export function hashBytes(data: Uint8Array): HashResult {
  // Convert Uint8Array → WordArray
  const words: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    words.push(
      ((data[i]     || 0) << 24) |
      ((data[i + 1] || 0) << 16) |
      ((data[i + 2] || 0) << 8)  |
       (data[i + 3] || 0)
    );
  }
  const wordArray = CryptoJS.lib.WordArray.create(words, data.length);
  const md5    = CryptoJS.MD5(wordArray).toString(CryptoJS.enc.Hex);
  const sha256 = CryptoJS.SHA256(wordArray).toString(CryptoJS.enc.Hex);
  return { md5, sha256 };
}
