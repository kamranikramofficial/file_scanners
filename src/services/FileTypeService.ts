// ─────────────────────────────────────────────────────────────────
// FileTypeService – magic-byte / binary-signature detection
// Reads a Uint8Array header and matches against known signatures.
// ─────────────────────────────────────────────────────────────────
import { FileTypeResult } from '../types';

interface Signature {
  ext: string;
  mime: string;
  label: string;
  bytes: (number | null)[];  // null = wildcard
  offset?: number;           // byte offset (default 0)
  confidence: number;
}

// ── Signature database ────────────────────────────────────────────
const SIGNATURES: Signature[] = [
  // ── Documents ───────────────────────────────────────────────
  {
    ext: 'pdf', mime: 'application/pdf', label: 'PDF Document',
    bytes: [0x25, 0x50, 0x44, 0x46], confidence: 99,
  },
  // DOCX / XLSX / PPTX / ZIP – all start with PK (0x50 0x4B)
  // Differentiated below by internal content string
  {
    ext: 'zip', mime: 'application/zip', label: 'ZIP Archive',
    bytes: [0x50, 0x4B, 0x03, 0x04], confidence: 95,
  },
  {
    ext: 'zip', mime: 'application/zip', label: 'ZIP Archive (empty)',
    bytes: [0x50, 0x4B, 0x05, 0x06], confidence: 90,
  },
  {
    ext: 'zip', mime: 'application/zip', label: 'ZIP Archive (spanned)',
    bytes: [0x50, 0x4B, 0x07, 0x08], confidence: 90,
  },
  // DOC / XLS / PPT – Compound Document File (OLE2)
  {
    ext: 'doc', mime: 'application/msword', label: 'Microsoft Office Document (OLE2)',
    bytes: [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], confidence: 95,
  },
  // ── Images ──────────────────────────────────────────────────
  {
    ext: 'jpg', mime: 'image/jpeg', label: 'JPEG Image',
    bytes: [0xFF, 0xD8, 0xFF], confidence: 97,
  },
  {
    ext: 'png', mime: 'image/png', label: 'PNG Image',
    bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], confidence: 99,
  },
  {
    ext: 'gif', mime: 'image/gif', label: 'GIF Image',
    bytes: [0x47, 0x49, 0x46, 0x38], confidence: 98,
  },
  {
    ext: 'bmp', mime: 'image/bmp', label: 'BMP Image',
    bytes: [0x42, 0x4D], confidence: 90,
  },
  {
    ext: 'webp', mime: 'image/webp', label: 'WebP Image',
    bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50], confidence: 98,
  },
  {
    ext: 'ico', mime: 'image/x-icon', label: 'ICO Image',
    bytes: [0x00, 0x00, 0x01, 0x00], confidence: 90,
  },
  {
    ext: 'tif', mime: 'image/tiff', label: 'TIFF Image (LE)',
    bytes: [0x49, 0x49, 0x2A, 0x00], confidence: 95,
  },
  {
    ext: 'tif', mime: 'image/tiff', label: 'TIFF Image (BE)',
    bytes: [0x4D, 0x4D, 0x00, 0x2A], confidence: 95,
  },
  // ── Audio / Video ────────────────────────────────────────────
  {
    ext: 'mp4', mime: 'video/mp4', label: 'MPEG-4 Video',
    bytes: [null, null, null, null, 0x66, 0x74, 0x79, 0x70], offset: 0, confidence: 90,
  },
  {
    ext: 'mp3', mime: 'audio/mpeg', label: 'MP3 Audio',
    bytes: [0xFF, 0xFB], confidence: 80,
  },
  {
    ext: 'mp3', mime: 'audio/mpeg', label: 'MP3 Audio (ID3)',
    bytes: [0x49, 0x44, 0x33], confidence: 92,
  },
  {
    ext: 'wav', mime: 'audio/wav', label: 'WAV Audio',
    bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x41, 0x56, 0x45], confidence: 97,
  },
  {
    ext: 'avi', mime: 'video/avi', label: 'AVI Video',
    bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x41, 0x56, 0x49, 0x20], confidence: 97,
  },
  {
    ext: 'mkv', mime: 'video/x-matroska', label: 'Matroska Video',
    bytes: [0x1A, 0x45, 0xDF, 0xA3], confidence: 95,
  },
  {
    ext: 'flac', mime: 'audio/flac', label: 'FLAC Audio',
    bytes: [0x66, 0x4C, 0x61, 0x43], confidence: 97,
  },
  {
    ext: 'ogg', mime: 'audio/ogg', label: 'OGG Audio',
    bytes: [0x4F, 0x67, 0x67, 0x53], confidence: 97,
  },
  // ── Archives ─────────────────────────────────────────────────
  {
    ext: 'rar', mime: 'application/vnd.rar', label: 'RAR Archive',
    bytes: [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07], confidence: 98,
  },
  {
    ext: '7z', mime: 'application/x-7z-compressed', label: '7-Zip Archive',
    bytes: [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C], confidence: 99,
  },
  {
    ext: 'gz', mime: 'application/gzip', label: 'GZip Archive',
    bytes: [0x1F, 0x8B], confidence: 95,
  },
  {
    ext: 'bz2', mime: 'application/x-bzip2', label: 'BZip2 Archive',
    bytes: [0x42, 0x5A, 0x68], confidence: 95,
  },
  {
    ext: 'tar', mime: 'application/x-tar', label: 'TAR Archive',
    bytes: [0x75, 0x73, 0x74, 0x61, 0x72], offset: 257, confidence: 90,
  },
  {
    ext: 'xz', mime: 'application/x-xz', label: 'XZ Archive',
    bytes: [0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00], confidence: 97,
  },
  {
    ext: 'iso', mime: 'application/x-iso9660-image', label: 'ISO Disk Image',
    bytes: [0x43, 0x44, 0x30, 0x30, 0x31], offset: 32769, confidence: 90,
  },
  // ── Executables ──────────────────────────────────────────────
  {
    ext: 'exe', mime: 'application/vnd.microsoft.portable-executable', label: 'Windows Executable (PE)',
    bytes: [0x4D, 0x5A], confidence: 85,
  },
  {
    ext: 'dll', mime: 'application/octet-stream', label: 'Windows DLL',
    bytes: [0x4D, 0x5A], confidence: 80,  // same as EXE, differentiated by ext
  },
  {
    ext: 'elf', mime: 'application/x-elf', label: 'ELF Executable (Linux/Android)',
    bytes: [0x7F, 0x45, 0x4C, 0x46], confidence: 97,
  },
  {
    ext: 'apk', mime: 'application/vnd.android.package-archive', label: 'Android APK',
    bytes: [0x50, 0x4B, 0x03, 0x04], confidence: 80,  // APK is a ZIP variant
  },
  // ── Font ─────────────────────────────────────────────────────
  {
    ext: 'ttf', mime: 'font/ttf', label: 'TrueType Font',
    bytes: [0x00, 0x01, 0x00, 0x00, 0x00], confidence: 90,
  },
  {
    ext: 'woff', mime: 'font/woff', label: 'WOFF Font',
    bytes: [0x77, 0x4F, 0x46, 0x77], confidence: 97,
  },
  {
    ext: 'woff2', mime: 'font/woff2', label: 'WOFF2 Font',
    bytes: [0x77, 0x4F, 0x46, 0x32], confidence: 97,
  },
  // ── Database ─────────────────────────────────────────────────
  {
    ext: 'sqlite', mime: 'application/x-sqlite3', label: 'SQLite Database',
    bytes: [0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6F, 0x72, 0x6D, 0x61, 0x74, 0x20, 0x33, 0x00],
    confidence: 99,
  },
  // ── Class / Java ─────────────────────────────────────────────
  {
    ext: 'class', mime: 'application/java-vm', label: 'Java Class File',
    bytes: [0xCA, 0xFE, 0xBA, 0xBE], confidence: 95,
  },
  // ── XML / HTML (text-based, lower confidence) ────────────────
  {
    ext: 'xml', mime: 'application/xml', label: 'XML Document',
    bytes: [0x3C, 0x3F, 0x78, 0x6D, 0x6C], confidence: 75,
  },
  {
    ext: 'html', mime: 'text/html', label: 'HTML Document',
    bytes: [0x3C, 0x68, 0x74, 0x6D, 0x6C], confidence: 70,
  },
  // ── Crypto / Certificates ────────────────────────────────────
  {
    ext: 'pem', mime: 'application/x-pem-file', label: 'PEM Certificate',
    bytes: [0x2D, 0x2D, 0x2D, 0x2D, 0x2D], confidence: 75,
  },
];

/** Helper: match signature bytes against header data */
function matchSignature(header: Uint8Array, sig: Signature): boolean {
  const offset = sig.offset ?? 0;
  if (header.length < offset + sig.bytes.length) return false;
  for (let i = 0; i < sig.bytes.length; i++) {
    const expected = sig.bytes[i];
    if (expected === null) continue;           // wildcard
    if (header[offset + i] !== expected) return false;
  }
  return true;
}

/**
 * Refine PK-based matches (ZIP, DOCX, XLSX, PPTX, APK)
 * by scanning the header for internal content-type strings.
 */
function refinePKFormat(header: Uint8Array): FileTypeResult {
  const text = String.fromCharCode(...Array.from(header.slice(0, 512)));

  if (text.includes('word/')) {
    return { detectedExt: 'docx', detectedMime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', label: 'DOCX Document', confidence: 95 };
  }
  if (text.includes('xl/') || text.includes('xl\\')) {
    return { detectedExt: 'xlsx', detectedMime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', label: 'XLSX Spreadsheet', confidence: 95 };
  }
  if (text.includes('ppt/') || text.includes('ppt\\')) {
    return { detectedExt: 'pptx', detectedMime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', label: 'PPTX Presentation', confidence: 95 };
  }
  if (text.includes('AndroidManifest') || text.includes('META-INF/MANIFEST.MF')) {
    return { detectedExt: 'apk', detectedMime: 'application/vnd.android.package-archive', label: 'Android APK', confidence: 93 };
  }
  if (text.includes('mimetype') && text.includes('application/epub')) {
    return { detectedExt: 'epub', detectedMime: 'application/epub+zip', label: 'ePub eBook', confidence: 96 };
  }
  return { detectedExt: 'zip', detectedMime: 'application/zip', label: 'ZIP Archive', confidence: 90 };
}

/**
 * Refine OLE2 (DOC/XLS/PPT) matches.
 * All three start with D0 CF 11 E0; differentiate by searching for CLSID or stream names.
 */
function refineOLE2Format(header: Uint8Array): FileTypeResult {
  const text = String.fromCharCode(...Array.from(header));
  if (text.includes('W\x00o\x00r\x00d')) {
    return { detectedExt: 'doc', detectedMime: 'application/msword', label: 'DOC Document', confidence: 90 };
  }
  if (text.includes('B\x00o\x00o\x00k') || text.includes('W\x00o\x00r\x00k')) {
    return { detectedExt: 'xls', detectedMime: 'application/vnd.ms-excel', label: 'XLS Spreadsheet', confidence: 90 };
  }
  if (text.includes('P\x00o\x00w\x00e\x00r')) {
    return { detectedExt: 'ppt', detectedMime: 'application/vnd.ms-powerpoint', label: 'PPT Presentation', confidence: 90 };
  }
  return { detectedExt: 'doc', detectedMime: 'application/msword', label: 'Microsoft Office Document (OLE2)', confidence: 80 };
}

/**
 * Main detection function.
 * @param header - first N bytes of the file (≥512 recommended)
 * @param filename - original filename (used only as last resort)
 */
export function detectFileType(header: Uint8Array, filename: string): FileTypeResult | null {
  // Sort by confidence desc so the best match wins first
  const sorted = [...SIGNATURES].sort((a, b) => b.confidence - a.confidence);

  for (const sig of sorted) {
    if (!matchSignature(header, sig)) continue;

    // PK files: refine
    if (sig.ext === 'zip' || sig.ext === 'apk') {
      return refinePKFormat(header);
    }
    // OLE2 files: refine
    if (sig.ext === 'doc') {
      return refineOLE2Format(header);
    }
    // EXE vs DLL: use original extension as hint
    if (sig.ext === 'exe') {
      const ext = filename.split('.').pop()?.toLowerCase() ?? '';
      if (ext === 'dll') {
        return { detectedExt: 'dll', detectedMime: 'application/vnd.microsoft.portable-executable', label: 'Windows DLL', confidence: 85 };
      }
      return { detectedExt: 'exe', detectedMime: 'application/vnd.microsoft.portable-executable', label: 'Windows Executable (PE)', confidence: 87 };
    }
    // MP4 special: check ftyp box
    if (sig.ext === 'mp4') {
      const ftyp = String.fromCharCode(...Array.from(header.slice(4, 8)));
      if (ftyp === 'ftyp') {
        return { detectedExt: 'mp4', detectedMime: 'video/mp4', label: 'MPEG-4 Video', confidence: 95 };
      }
      continue; // false positive, keep looking
    }

    return {
      detectedExt: sig.ext,
      detectedMime: sig.mime,
      label: sig.label,
      confidence: sig.confidence,
    };
  }

  return null; // unknown binary
}

/** Check whether a filename extension matches a detected type */
export function checkExtensionMismatch(filename: string, detected: FileTypeResult | null): {
  match: boolean; currentExt: string; detectedExt: string;
} {
  const currentExt = (filename.split('.').pop() ?? '').toLowerCase();
  if (!detected) return { match: true, currentExt, detectedExt: currentExt };

  // Handle aliases
  const aliases: Record<string, string[]> = {
    jpg:  ['jpeg'],
    jpeg: ['jpg'],
    tif:  ['tiff'],
    tiff: ['tif'],
    htm:  ['html'],
    html: ['htm'],
  };
  const expected = detected.detectedExt.toLowerCase();
  const equivalents = [expected, ...(aliases[expected] ?? [])];
  const match = equivalents.includes(currentExt);
  return { match, currentExt, detectedExt: expected };
}
