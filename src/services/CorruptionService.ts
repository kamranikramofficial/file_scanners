// ──────────────────────────────────────────────────────────
// CorruptionService – simple header / structure validation
// Runs format-specific sanity checks on the first N bytes.
// ──────────────────────────────────────────────────────────
import { CorruptionResult, CorruptionSeverity } from '../types';

type Validator = (header: Uint8Array, fullSize: number) => CorruptionResult;

// ── Validators ────────────────────────────────────────────

function validatePDF(header: Uint8Array, fullSize: number): CorruptionResult {
  const issues: string[] = [];
  const text = String.fromCharCode(...Array.from(header.slice(0, 1024)));

  // 1. Must start with %PDF-
  if (!text.startsWith('%PDF-')) {
    issues.push('Missing PDF header (%PDF-)');
  }
  // 2. Should contain %EOF marker somewhere in the last 1 KB
  const tail = String.fromCharCode(...Array.from(header.slice(-256)));
  if (!tail.includes('%%EOF') && !tail.includes('startxref')) {
    issues.push('Missing %%EOF / startxref marker (possibly truncated)');
  }
  // 3. Very small file
  if (fullSize < 100) {
    issues.push(`File is suspiciously small (${fullSize} bytes) for a PDF`);
  }

  return summarise(issues, 'PDF');
}

function validateZIP(header: Uint8Array, fullSize: number): CorruptionResult {
  const issues: string[] = [];
  // Local file header signature: PK\x03\x04
  if (header[0] !== 0x50 || header[1] !== 0x4B) {
    issues.push('Missing ZIP local file header signature (PK\\x03\\x04)');
  }
  if (fullSize < 22) {
    issues.push('File too small to be a valid ZIP (minimum 22 bytes)');
  }
  // End-of-central-directory signature: PK\x05\x06 somewhere in file
  let hasEOCD = false;
  for (let i = 0; i < header.length - 3; i++) {
    if (header[i] === 0x50 && header[i+1] === 0x4B && header[i+2] === 0x05 && header[i+3] === 0x06) {
      hasEOCD = true;
      break;
    }
  }
  if (!hasEOCD) {
    issues.push('End-of-central-directory (EOCD) record not found – archive may be truncated');
  }
  return summarise(issues, 'ZIP');
}

function validateJPEG(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  // SOI marker: FF D8
  if (header[0] !== 0xFF || header[1] !== 0xD8) {
    issues.push('Missing JPEG SOI marker (0xFF 0xD8)');
  }
  // Next byte must be FF (start of next segment)
  if (header[2] !== 0xFF) {
    issues.push('Invalid segment marker after SOI');
  }
  // Tail: should end with EOI FF D9
  const tail = header.slice(-2);
  if (tail[0] !== 0xFF || tail[1] !== 0xD9) {
    issues.push('Missing JPEG EOI marker (0xFF 0xD9) – file may be truncated');
  }
  return summarise(issues, 'JPEG');
}

function validatePNG(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  const sig = [0x89,0x50,0x4E,0x47,0x0D,0x0A,0x1A,0x0A];
  for (let i = 0; i < sig.length; i++) {
    if (header[i] !== sig[i]) {
      issues.push('PNG signature bytes corrupted');
      break;
    }
  }
  // Must have IHDR chunk right after 8-byte signature
  const ihdr = String.fromCharCode(...Array.from(header.slice(12, 16)));
  if (ihdr !== 'IHDR') {
    issues.push('Missing IHDR chunk – PNG structure is invalid');
  }
  return summarise(issues, 'PNG');
}

function validateGIF(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  const sig = String.fromCharCode(...Array.from(header.slice(0, 3)));
  if (sig !== 'GIF') {
    issues.push('Missing GIF signature bytes');
  }
  const version = String.fromCharCode(...Array.from(header.slice(3, 6)));
  if (version !== '87a' && version !== '89a') {
    issues.push(`Unknown GIF version: "${version}" (expected 87a or 89a)`);
  }
  return summarise(issues, 'GIF');
}

function validateRAR(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  const sig = [0x52,0x61,0x72,0x21,0x1A,0x07];
  for (let i = 0; i < sig.length; i++) {
    if (header[i] !== sig[i]) {
      issues.push('RAR signature bytes corrupted');
      break;
    }
  }
  return summarise(issues, 'RAR');
}

function validate7Z(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  const sig = [0x37,0x7A,0xBC,0xAF,0x27,0x1C];
  for (let i = 0; i < sig.length; i++) {
    if (header[i] !== sig[i]) {
      issues.push('7z signature bytes corrupted');
      break;
    }
  }
  return summarise(issues, '7-Zip');
}

function validateEXE(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  if (header[0] !== 0x4D || header[1] !== 0x5A) {
    issues.push('Missing MZ (PE) header – file may not be a valid executable');
  }
  // e_lfanew pointer at offset 0x3C
  if (header.length >= 0x40) {
    const peOffset = header[0x3C] | (header[0x3D] << 8) | (header[0x3E] << 16) | (header[0x3F] << 24);
    if (peOffset > 0 && peOffset + 4 <= header.length) {
      const pe = String.fromCharCode(...Array.from(header.slice(peOffset, peOffset + 4)));
      if (!pe.startsWith('PE\0\0')) {
        issues.push('PE signature not found at expected offset');
      }
    }
  } else {
    issues.push('File too small to contain PE header');
  }
  return summarise(issues, 'EXE/DLL');
}

function validateELF(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  if (header[0] !== 0x7F || header[1] !== 0x45 || header[2] !== 0x4C || header[3] !== 0x46) {
    issues.push('Invalid ELF magic bytes');
  }
  if (header[4] !== 1 && header[4] !== 2) {
    issues.push('Invalid ELF class (expected 1=32-bit or 2=64-bit)');
  }
  return summarise(issues, 'ELF');
}

function validateMP3(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  // ID3 tag or sync word
  const id3 = String.fromCharCode(...Array.from(header.slice(0, 3)));
  if (id3 !== 'ID3' && !(header[0] === 0xFF && (header[1] & 0xE0) === 0xE0)) {
    issues.push('Missing MP3 sync word or ID3 tag');
  }
  return summarise(issues, 'MP3');
}

function validateOLE2(header: Uint8Array): CorruptionResult {
  const issues: string[] = [];
  const sig = [0xD0,0xCF,0x11,0xE0,0xA1,0xB1,0x1A,0xE1];
  for (let i = 0; i < sig.length; i++) {
    if (header[i] !== sig[i]) {
      issues.push('OLE2 Compound Document signature corrupted');
      break;
    }
  }
  // Minor version at 0x18-0x19: typically 0x3E
  if (header.length >= 0x20) {
    const minor = header[0x18] | (header[0x19] << 8);
    if (minor !== 0x3E) {
      issues.push(`Unexpected OLE2 minor version: 0x${minor.toString(16)}`);
    }
  }
  return summarise(issues, 'OLE2 Office Document');
}

// ── Summariser ────────────────────────────────────────────

function summarise(issues: string[], format: string): CorruptionResult {
  let severity: CorruptionSeverity;
  let description: string;
  let isRecoverable: boolean;

  if (issues.length === 0) {
    severity     = CorruptionSeverity.None;
    description  = `${format} file structure appears valid.`;
    isRecoverable= true;
  } else if (issues.length === 1) {
    severity     = CorruptionSeverity.Low;
    description  = `Minor ${format} structure issue detected. File may still open.`;
    isRecoverable= true;
  } else if (issues.length === 2) {
    severity     = CorruptionSeverity.Medium;
    description  = `Multiple ${format} structure issues found. File may fail to open.`;
    isRecoverable= false;
  } else {
    severity     = CorruptionSeverity.High;
    description  = `Severe ${format} corruption – file is likely unreadable.`;
    isRecoverable= false;
  }

  return { severity, issues, isRecoverable, description };
}

/** Generic fallback for unrecognised formats */
function validateGeneric(): CorruptionResult {
  return {
    severity: CorruptionSeverity.None,
    issues: [],
    isRecoverable: true,
    description: 'No format-specific validation available for this file type.',
  };
}

// ── Public API ────────────────────────────────────────────

/**
 * Run format-specific structural validation.
 * @param header - first ≥1 KB of file data
 * @param detectedExt - extension from magic-byte detection (e.g. "pdf")
 * @param fullSize - total file size in bytes
 */
export function validateStructure(
  header: Uint8Array,
  detectedExt: string,
  fullSize: number,
): CorruptionResult {
  const ext = detectedExt.toLowerCase();
  switch (ext) {
    case 'pdf':                        return validatePDF(header, fullSize);
    case 'zip': case 'docx': case 'xlsx': case 'pptx': case 'apk': case 'epub':
                                       return validateZIP(header, fullSize);
    case 'jpg': case 'jpeg':           return validateJPEG(header);
    case 'png':                        return validatePNG(header);
    case 'gif':                        return validateGIF(header);
    case 'rar':                        return validateRAR(header);
    case '7z':                         return validate7Z(header);
    case 'exe': case 'dll':            return validateEXE(header);
    case 'elf':                        return validateELF(header);
    case 'mp3':                        return validateMP3(header);
    case 'doc': case 'xls': case 'ppt':return validateOLE2(header);
    default:                           return validateGeneric();
  }
}
