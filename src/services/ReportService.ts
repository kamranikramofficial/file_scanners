// ─────────────────────────────────────────────────────────────────
// ReportService – generates a plain-text forensic report
// ─────────────────────────────────────────────────────────────────
import { FileAnalysisResult, RiskLevel, CorruptionSeverity } from '../types';
import { formatBytes, formatDate } from '../utils/formatters';

export function generateReport(result: FileAnalysisResult): string {
  const divider = '═'.repeat(64);
  const line    = '─'.repeat(64);

  const lines: string[] = [
    divider,
    '   FILE INSPECTOR AI – FORENSIC ANALYSIS REPORT',
    divider,
    `Generated : ${new Date().toLocaleString()}`,
    `Analyzed  : ${formatDate(result.analyzedAt)}`,
    '',
    '┌─ FILE INFORMATION ─────────────────────────────────────────┐',
    `│  Name          : ${result.pickedFile.name}`,
    `│  Size          : ${formatBytes(result.pickedFile.size)}  (${result.pickedFile.size.toLocaleString()} bytes)`,
    `│  Last Modified : ${formatDate(result.pickedFile.lastModified)}`,
    `│  Browser MIME  : ${result.pickedFile.type || '(none)'}`,
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ FILE TYPE DETECTION ───────────────────────────────────────┐',
  ];

  if (result.fileType) {
    lines.push(
      `│  Detected Type : ${result.fileType.label}`,
      `│  Extension     : .${result.fileType.detectedExt}`,
      `│  MIME Type     : ${result.fileType.detectedMime}`,
      `│  Confidence    : ${result.fileType.confidence}%`,
    );
  } else {
    lines.push('│  Result        : UNKNOWN – no matching signature found');
  }

  lines.push(
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ EXTENSION MISMATCH ────────────────────────────────────────┐',
    `│  Status        : ${result.mismatch.status}`,
    `│  Current Ext   : .${result.mismatch.currentExt || '(none)'}`,
    `│  Suggested Ext : .${result.mismatch.suggestedExt || '(none)'}`,
    `│  Note          : ${result.mismatch.message}`,
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ HASH VERIFICATION ─────────────────────────────────────────┐',
    `│  MD5    : ${result.hashes.md5}`,
    `│  SHA256 : ${result.hashes.sha256}`,
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ BINARY STATISTICS ─────────────────────────────────────────┐',
    `│  Shannon Entropy   : ${result.binaryStats.entropy.toFixed(3)} / 8.000`,
    `│  Null Byte Ratio   : ${(result.binaryStats.nullByteRatio * 100).toFixed(1)}%`,
    `│  Printable Ratio   : ${(result.binaryStats.printableRatio * 100).toFixed(1)}%`,
    '',
    '│  HEX PREVIEW (first 64 bytes):',
    `│  ${result.binaryStats.hexPreview}`,
    '',
    '│  ASCII PREVIEW:',
    `│  ${result.binaryStats.asciiPreview}`,
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ CORRUPTION ANALYSIS ───────────────────────────────────────┐',
    `│  Severity      : ${result.corruption.severity}`,
    `│  Description   : ${result.corruption.description}`,
    `│  Recoverable   : ${result.corruption.isRecoverable ? 'YES' : 'NO'}`,
  );

  if (result.corruption.issues.length) {
    lines.push('│  Issues:');
    result.corruption.issues.forEach(issue => lines.push(`│    • ${issue}`));
  } else {
    lines.push('│  Issues        : None detected');
  }

  lines.push(
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ SECURITY ANALYSIS ─────────────────────────────────────────┐',
    `│  Risk Score    : ${result.security.riskScore}/100`,
    `│  Risk Level    : ${result.security.riskLevel}`,
    `│  Suspicious    : ${result.security.isSuspicious ? 'YES ⚠' : 'NO ✓'}`,
    `│  Embedded Arc  : ${result.security.hasEmbeddedArchive ? 'YES ⚠' : 'NO ✓'}`,
    `│  Renamed Exec  : ${result.security.isRenamedExecutable ? 'YES ⚠' : 'NO ✓'}`,
  );

  if (result.security.flags.length) {
    lines.push('│  Flags:');
    result.security.flags.forEach(flag => lines.push(`│    ⚑ ${flag}`));
  } else {
    lines.push('│  Flags         : No security flags raised');
  }

  lines.push(
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ AI CONTENT CLASSIFICATION ─────────────────────────────────┐',
    `│  Category      : ${result.aiClassification.category}`,
    `│  Confidence    : ${result.aiClassification.confidence}%`,
    `│  Language      : ${result.aiClassification.language}`,
    `│  Sensitive PII : ${result.aiClassification.sensitiveInfoDetected ? 'YES ⚠' : 'NO ✓'}`,
    `│  Summary       : ${result.aiClassification.summary}`,
  );

  if (result.aiClassification.keywords.length) {
    lines.push(`│  Keywords      : ${result.aiClassification.keywords.join(', ')}`);
  }

  lines.push(
    '└────────────────────────────────────────────────────────────┘',
    '',
    '┌─ REPAIR RECOMMENDATION ─────────────────────────────────────┐',
    `│  Can Repair    : ${result.repair.canRepair ? 'YES' : 'NO'}`,
    `│  New Filename  : ${result.repair.newFileName}`,
    `│  Explanation   : ${result.repair.explanation}`,
  );

  if (result.repair.warnings.length) {
    lines.push('│  Warnings:');
    result.repair.warnings.forEach(w => lines.push(`│    ⚠ ${w}`));
  }

  lines.push(
    '└────────────────────────────────────────────────────────────┘',
    '',
    divider,
    '   Made by kamranikramofficial.me',
    divider,
  );

  return lines.join('\n');
}
