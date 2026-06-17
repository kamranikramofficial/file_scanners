// ─────────────────────────────────────────────────────────────────
// SecurityService – risk scoring, suspicious-file detection
// ─────────────────────────────────────────────────────────────────
import { SecurityResult, RiskLevel, FileTypeResult, MismatchResult, MismatchStatus } from '../types';
import { computeEntropy } from '../utils/formatters';

// Extensions that are always considered high-risk
const HIGH_RISK_EXTS = new Set([
  'exe','dll','bat','cmd','vbs','js','ps1','pif','scr',
  'msi','sys','drv','com','hta','jar','lnk','reg',
]);

// Extensions that are medium-risk
const MEDIUM_RISK_EXTS = new Set([
  'apk','elf','so','dylib','sh','bash','zsh','fish',
]);

// Known MIME types for executables
const EXECUTABLE_MIMES = new Set([
  'application/vnd.microsoft.portable-executable',
  'application/x-elf',
  'application/x-msdos-program',
  'application/x-executable',
]);

/**
 * Compute an integer risk score (0–100) and related flags.
 */
export function analyseSecurityRisk(
  header: Uint8Array,
  fileType: FileTypeResult | null,
  mismatch: MismatchResult,
  fileSize: number,
  currentExtension: string,
): SecurityResult {
  const flags: string[] = [];
  let score = 0;

  // ── Factor 1: Extension mismatch ─────────────────────────
  if (mismatch.status === MismatchStatus.Mismatch) {
    const detectedExt = fileType?.detectedExt ?? '';
    const isDetectedExec = HIGH_RISK_EXTS.has(detectedExt);

    if (isDetectedExec) {
      score += 40;
      flags.push('Executable file disguised with a different extension (HIGH RISK)');
    } else {
      score += 20;
      flags.push(`Extension mismatch: actual format is "${detectedExt.toUpperCase()}" but named as ".${currentExtension}"`);
    }
  }

  // ── Factor 2: Detected as executable / script ─────────────
  const detectedMime = fileType?.detectedMime ?? '';
  const detectedExt  = fileType?.detectedExt ?? '';
  const isExec = EXECUTABLE_MIMES.has(detectedMime) || HIGH_RISK_EXTS.has(detectedExt);
  const isMediumRisk = MEDIUM_RISK_EXTS.has(detectedExt);

  if (isExec) {
    score += 20;
    flags.push(`Detected as executable/PE file (${detectedExt.toUpperCase()})`);
  } else if (isMediumRisk) {
    score += 10;
    flags.push(`Potentially executable format detected (${detectedExt.toUpperCase()})`);
  }

  // ── Factor 3: Entropy (encrypted / packed content) ────────
  const entropy = computeEntropy(header);
  if (entropy > 7.5) {
    score += 15;
    flags.push(`Very high entropy (${entropy.toFixed(2)}/8.0) – content may be encrypted or packed`);
  } else if (entropy > 7.0) {
    score += 8;
    flags.push(`High entropy (${entropy.toFixed(2)}/8.0) – possible compressed or encoded content`);
  }

  // ── Factor 4: Embedded archive detection ──────────────────
  // Look for ZIP/RAR/7z/GZ signatures within first 4096 bytes (after offset 4)
  let hasEmbeddedArchive = false;
  for (let i = 4; i < Math.min(header.length - 4, 4096); i++) {
    // ZIP
    if (header[i] === 0x50 && header[i+1] === 0x4B && header[i+2] === 0x03 && header[i+3] === 0x04) {
      hasEmbeddedArchive = true; break;
    }
    // RAR
    if (header[i] === 0x52 && header[i+1] === 0x61 && header[i+2] === 0x72 && header[i+3] === 0x21) {
      hasEmbeddedArchive = true; break;
    }
    // 7z
    if (header[i] === 0x37 && header[i+1] === 0x7A && header[i+2] === 0xBC && header[i+3] === 0xAF) {
      hasEmbeddedArchive = true; break;
    }
  }
  if (hasEmbeddedArchive) {
    score += 15;
    flags.push('Embedded archive detected inside file – may contain hidden content');
  }

  // ── Factor 5: MZ/PE in non-executable file ────────────────
  const isRenamedExecutable = !isExec
    && header[0] === 0x4D && header[1] === 0x5A   // MZ
    && mismatch.status === MismatchStatus.Mismatch;
  if (isRenamedExecutable) {
    score += 25;
    flags.push('Windows PE/MZ header detected in a non-executable file – renamed executable!');
  }

  // ── Factor 6: Very small or suspiciously large ────────────
  if (fileSize === 0) {
    score += 5;
    flags.push('File is empty (0 bytes)');
  }

  // ── Cap score ─────────────────────────────────────────────
  score = Math.min(score, 100);

  // ── Risk level label ──────────────────────────────────────
  let riskLevel: RiskLevel;
  if (score === 0)      riskLevel = RiskLevel.Safe;
  else if (score < 20)  riskLevel = RiskLevel.Low;
  else if (score < 50)  riskLevel = RiskLevel.Medium;
  else if (score < 75)  riskLevel = RiskLevel.High;
  else                  riskLevel = RiskLevel.Critical;

  return {
    riskScore: score,
    riskLevel,
    flags,
    isSuspicious: score >= 20,
    hasEmbeddedArchive,
    isRenamedExecutable,
  };
}
