// ─────────────────────────────────────────────────────────────────
// AnalyzerHook – orchestrates all forensic services in the browser
// ─────────────────────────────────────────────────────────────────
'use client';

import { useState, useCallback } from 'react';
import { FileAnalysisResult, PickedFile, MismatchStatus, MismatchResult } from '../types';
import { detectFileType, checkExtensionMismatch } from '../services/FileTypeService';
import { hashBytes } from '../services/HashService';
import { validateStructure } from '../services/CorruptionService';
import { analyseSecurityRisk } from '../services/SecurityService';
import { classifyDocument } from '../services/AiClassificationService';
import { buildRepairSuggestion } from '../services/RepairService';
import { generateReport } from '../services/ReportService';
import {
  computeEntropy, toHexPreview, toAsciiPreview,
  nullByteRatio, printableRatio, generateId,
} from '../utils/formatters';

const HEADER_SIZE = 8192; // 8 KB for detection

async function readFileSlice(file: File, maxBytes: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const slice = file.slice(0, maxBytes);
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(slice);
  });
}

export interface AnalyzerState {
  isAnalyzing: boolean;
  progress: number;
  progressLabel: string;
  error: string | null;
}

export function useFileAnalyzer() {
  const [state, setState] = useState<AnalyzerState>({
    isAnalyzing: false,
    progress: 0,
    progressLabel: '',
    error: null,
  });

  const analyzeFile = useCallback(async (file: File): Promise<FileAnalysisResult | null> => {
    setState({ isAnalyzing: true, progress: 5, progressLabel: 'Reading file header…', error: null });

    try {
      // Step 1: Read header (8 KB)
      const header = await readFileSlice(file, HEADER_SIZE);
      setState(s => ({ ...s, progress: 15, progressLabel: 'Detecting file type via magic bytes…' }));

      // Step 2: File type detection
      const fileType = detectFileType(header, file.name);
      setState(s => ({ ...s, progress: 25, progressLabel: 'Checking extension mismatch…' }));

      // Step 3: Extension mismatch
      const extCheck = checkExtensionMismatch(file.name, fileType);
      const mismatch: MismatchResult = {
        status: extCheck.match ? MismatchStatus.Match : MismatchStatus.Mismatch,
        actualExt: fileType?.detectedExt ?? extCheck.currentExt,
        currentExt: extCheck.currentExt,
        suggestedExt: fileType?.detectedExt ?? extCheck.currentExt,
        message: extCheck.match
          ? `Extension matches detected format (.${extCheck.currentExt})`
          : `File extension ".${extCheck.currentExt}" does not match detected format ".${fileType?.detectedExt ?? 'unknown'}"`,
      };
      setState(s => ({ ...s, progress: 35, progressLabel: 'Computing cryptographic hashes…' }));

      // Step 4: Hashes (up to 5 MB for performance)
      const fullData = await readFileSlice(file, 5 * 1024 * 1024);
      const hashes = hashBytes(fullData);
      setState(s => ({ ...s, progress: 55, progressLabel: 'Analysing file structure & corruption…' }));

      // Step 5: Corruption
      const corruption = validateStructure(header, fileType?.detectedExt ?? '', file.size);
      setState(s => ({ ...s, progress: 65, progressLabel: 'Running security risk assessment…' }));

      // Step 6: Security
      const security = analyseSecurityRisk(header, fileType, mismatch, file.size, extCheck.currentExt);
      setState(s => ({ ...s, progress: 75, progressLabel: 'AI content classification…' }));

      // Step 7: AI classification
      const aiClassification = classifyDocument(header);
      setState(s => ({ ...s, progress: 85, progressLabel: 'Computing binary statistics…' }));

      // Step 8: Binary stats
      const binaryStats = {
        entropy: computeEntropy(header),
        nullByteRatio: nullByteRatio(header.slice(0, 512)),
        printableRatio: printableRatio(header.slice(0, 512)),
        hexPreview: toHexPreview(header, 64),
        asciiPreview: toAsciiPreview(header, 128),
      };
      setState(s => ({ ...s, progress: 92, progressLabel: 'Generating repair suggestions…' }));

      // Step 9: Repair
      const repair = buildRepairSuggestion(file.name, fileType, mismatch.status, corruption);
      setState(s => ({ ...s, progress: 97, progressLabel: 'Compiling forensic report…' }));

      // Step 10: Build result
      const pickedFile: PickedFile = {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified,
      };

      const result: FileAnalysisResult = {
        id: generateId(),
        pickedFile,
        analyzedAt: new Date().toISOString(),
        fileType,
        mismatch,
        hashes,
        corruption,
        security,
        aiClassification,
        binaryStats,
        repair,
        reportText: '',
      };

      // Generate report text
      result.reportText = generateReport(result);

      setState({ isAnalyzing: false, progress: 100, progressLabel: 'Analysis complete!', error: null });
      return result;

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis failed';
      setState({ isAnalyzing: false, progress: 0, progressLabel: '', error: message });
      return null;
    }
  }, []);

  return { analyzeFile, ...state };
}
