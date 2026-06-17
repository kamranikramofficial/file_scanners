// ──────────────────────────────────────────
// Formatters & helper utilities
// ──────────────────────────────────────────
import { RiskLevel, CorruptionSeverity } from '../types';

/** Format raw bytes into human-readable string */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/** Format a Date object or string to a readable string */
export function formatDate(date: string | Date | number | undefined): string {
  if (!date) return 'Unknown';
  const d = new Date(date);
  return d.toLocaleString('en-US', {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

/** Compute Shannon entropy of a Uint8Array (0-8) */
export function computeEntropy(data: Uint8Array): number {
  if (data.length === 0) return 0;
  const freq = new Array(256).fill(0);
  for (const byte of data) freq[byte]++;
  let entropy = 0;
  for (const count of freq) {
    if (count === 0) continue;
    const p = count / data.length;
    entropy -= p * Math.log2(p);
  }
  return Math.round(entropy * 1000) / 1000;
}

/** Convert a Uint8Array to a hex string (space-separated, first N bytes) */
export function toHexPreview(data: Uint8Array, maxBytes = 64): string {
  const slice = data.slice(0, maxBytes);
  return Array.from(slice)
    .map(b => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

/** Extract printable ASCII characters from a Uint8Array */
export function toAsciiPreview(data: Uint8Array, maxChars = 128): string {
  let result = '';
  for (let i = 0; i < data.length && result.length < maxChars; i++) {
    const c = data[i];
    result += c >= 32 && c <= 126 ? String.fromCharCode(c) : '.';
  }
  return result;
}

/** Null-byte ratio in data */
export function nullByteRatio(data: Uint8Array): number {
  if (data.length === 0) return 0;
  let count = 0;
  for (const b of data) if (b === 0) count++;
  return Math.round((count / data.length) * 1000) / 1000;
}

/** Printable-byte ratio in data */
export function printableRatio(data: Uint8Array): number {
  if (data.length === 0) return 0;
  let count = 0;
  for (const b of data) if (b >= 32 && b <= 126) count++;
  return Math.round((count / data.length) * 1000) / 1000;
}

/** Extract file extension (without dot) from a filename */
export function getExtension(filename: string): string {
  const parts = filename.split('.');
  if (parts.length < 2) return '';
  return parts[parts.length - 1].toLowerCase();
}

/** Get base filename without extension */
export function getBaseName(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return filename;
  return filename.substring(0, lastDot);
}

/** Risk level to colour mapping */
export function riskColor(level: RiskLevel): string {
  switch (level) {
    case RiskLevel.Safe:     return '#10B981'; // Modern Emerald Green
    case RiskLevel.Low:      return '#84CC16'; // Lime Green
    case RiskLevel.Medium:   return '#F59E0B'; // Amber Orange
    case RiskLevel.High:     return '#EF4444'; // Red
    case RiskLevel.Critical: return '#B91C1C'; // Dark Red
    default:                 return '#6B7280'; // Grey
  }
}

/** Corruption severity to colour */
export function corruptionColor(severity: CorruptionSeverity): string {
  switch (severity) {
    case CorruptionSeverity.None:     return '#10B981';
    case CorruptionSeverity.Low:      return '#84CC16';
    case CorruptionSeverity.Medium:   return '#F59E0B';
    case CorruptionSeverity.High:     return '#EF4444';
    case CorruptionSeverity.Critical: return '#B91C1C';
    default:                          return '#6B7280';
  }
}

/** Shorten a long string with ellipsis */
export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.substring(0, maxLen - 3) + '...';
}

/** Generate a simple unique ID */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}
