// ─────────────────────────────────────────────────────────────────
// RepairService – extension fix suggestions and browser download
// ─────────────────────────────────────────────────────────────────
import { RepairSuggestion, FileTypeResult, MismatchStatus, CorruptionResult, CorruptionSeverity } from '../types';
import { getBaseName, getExtension } from '../utils/formatters';

/**
 * Build a RepairSuggestion from analysis results.
 */
export function buildRepairSuggestion(
  filename: string,
  fileType: FileTypeResult | null,
  mismatchStatus: MismatchStatus,
  corruption: CorruptionResult,
): RepairSuggestion {
  const currentExt     = getExtension(filename);
  const detectedExt    = fileType?.detectedExt ?? currentExt;
  const baseName       = getBaseName(filename);
  const newFileName    = `${baseName}_fixed.${detectedExt}`;
  const warnings: string[] = [];

  let canRepair = false;
  let explanation = '';

  if (mismatchStatus === MismatchStatus.Mismatch && fileType) {
    canRepair = true; // Repair is always possible on web via file download
    explanation = `This file is actually a ${fileType.label} (${detectedExt.toUpperCase()}) ` +
                  `but has the extension ".${currentExt}". ` +
                  `Downloading a repaired copy will save it with the correct ".${detectedExt}" extension, allowing standard applications to open it.`;
    warnings.push('A corrected copy will be downloaded; the original file remains unchanged.');
  }

  if (corruption.severity !== CorruptionSeverity.None) {
    explanation += corruption.isRecoverable
      ? ' File structure shows minor issues but may still be opened.'
      : ' File structure is severely damaged – downloading with correct extension may not fully fix it.';
    warnings.push('Corruption detected. Even with the correct extension, the file may not open properly.');
  }

  if (!fileType) {
    explanation = 'File type could not be detected from binary signatures. Repair is not possible.';
    canRepair = false;
  }

  return {
    canRepair,
    suggestedExtension: detectedExt,
    newFileName,
    explanation,
    warnings,
  };
}

/**
 * Trigger browser download of a file with a corrected filename.
 * 
 * @param file - the original browser File object
 * @param newFileName - the corrected filename with the proper extension
 */
export function downloadCorrectedCopy(file: File, newFileName: string) {
  // Create object URL from original file
  const url = URL.createObjectURL(file);
  
  // Create a temporary link element
  const a = document.createElement('a');
  a.href = url;
  a.download = newFileName;
  
  // Append, click, and cleanup
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generate a smart recommendation message for the UI.
 */
export function buildRecommendation(
  filename: string,
  fileType: FileTypeResult | null,
  mismatchStatus: MismatchStatus,
  corruption: CorruptionResult,
): string {
  const ext = getExtension(filename);
  const detected = fileType?.detectedExt?.toUpperCase() ?? 'UNKNOWN';

  if (!fileType) {
    return 'Unknown binary file. No automatic correction available.';
  }

  if (mismatchStatus === MismatchStatus.Mismatch) {
    if (corruption.severity !== CorruptionSeverity.None) {
      return `This file is likely corrupted. The correct format is ${detected}. ` +
             `The extension should be changed to ".${fileType.detectedExt}".`;
    }
    if (detected === 'PDF') {
      return `This file is actually a PDF but has a ".${ext}" extension. ` +
             `The extension should be changed to ".pdf".`;
    }
    if (['DOCX','DOC','XLSX','XLS','PPTX','PPT'].includes(detected)) {
      return `This file appears to be a ${detected} document renamed as ".${ext}".`;
    }
    if (['EXE','DLL'].includes(detected)) {
      return `⚠ WARNING: This file is a ${detected} executable disguised as ".${ext}". Treat with caution.`;
    }
    return `This file is actually a ${detected} file but has a ".${ext}" extension. ` +
           `The extension should be changed to ".${fileType.detectedExt}".`;
  }

  if (corruption.severity !== CorruptionSeverity.None) {
    return `This ${detected} file appears damaged. ${corruption.description}`;
  }

  return `File appears to be a valid ${detected} with a matching extension. No issues detected.`;
}
