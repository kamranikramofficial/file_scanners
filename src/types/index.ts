// ─────────────────────────────────────────────
// File Inspector AI – TypeScript Types & Enums
// ─────────────────────────────────────────────

export enum CorruptionSeverity {
  None = 'NONE',
  Low = 'LOW',
  Medium = 'MEDIUM',
  High = 'HIGH',
  Critical = 'CRITICAL',
}

export enum MismatchStatus {
  Match = 'MATCH',
  Mismatch = 'MISMATCH',
  Unknown = 'UNKNOWN',
}

export enum RiskLevel {
  Safe = 'SAFE',
  Low = 'LOW',
  Medium = 'MEDIUM',
  High = 'HIGH',
  Critical = 'CRITICAL',
}

export enum AiCategory {
  Invoice = 'Invoice',
  Contract = 'Contract',
  HR = 'HR Document',
  Financial = 'Financial Report',
  Technical = 'Technical Document',
  Personal = 'Personal Document',
  Legal = 'Legal Document',
  Medical = 'Medical Document',
  Unknown = 'Unknown',
}

// Representing a file picked in the browser
export interface PickedFile {
  name: string;
  size: number;
  type: string;        // MIME type from browser
  lastModified: number;
  previewUrl?: string; // object URL for media/documents if previewable
}

// Result of magic-byte detection
export interface FileTypeResult {
  detectedExt: string;       // e.g. "pdf"
  detectedMime: string;      // e.g. "application/pdf"
  confidence: number;        // 0-100
  label: string;             // Human-readable label e.g. "PDF Document"
}

// Corruption analysis result
export interface CorruptionResult {
  severity: CorruptionSeverity;
  issues: string[];
  isRecoverable: boolean;
  description: string;
}

// Security analysis result
export interface SecurityResult {
  riskScore: number;         // 0-100
  riskLevel: RiskLevel;
  flags: string[];
  isSuspicious: boolean;
  hasEmbeddedArchive: boolean;
  isRenamedExecutable: boolean;
}

// AI classification result
export interface AiClassificationResult {
  category: AiCategory;
  confidence: number;        // 0-100
  keywords: string[];
  summary: string;
  language: string;
  sensitiveInfoDetected: boolean;
}

// Extension mismatch result
export interface MismatchResult {
  status: MismatchStatus;
  actualExt: string;
  currentExt: string;
  suggestedExt: string;
  message: string;
}

// Entropy & binary stats
export interface BinaryStats {
  entropy: number;           // Shannon entropy 0-8
  nullByteRatio: number;
  printableRatio: number;
  hexPreview: string;        // First 64 hex bytes
  asciiPreview: string;      // First 128 printable chars
}

// Repair suggestion
export interface RepairSuggestion {
  canRepair: boolean;
  suggestedExtension: string;
  newFileName: string;
  explanation: string;
  warnings: string[];
}

// Full analysis result for one file
export interface FileAnalysisResult {
  id: string;
  pickedFile: PickedFile;
  analyzedAt: string;        // ISO string representation
  fileType: FileTypeResult | null;
  mismatch: MismatchResult;
  hashes: { md5: string; sha256: string };
  corruption: CorruptionResult;
  security: SecurityResult;
  aiClassification: AiClassificationResult;
  binaryStats: BinaryStats;
  repair: RepairSuggestion;
  reportText: string;
}

// State for the file context
export interface FileContextState {
  results: FileAnalysisResult[];
  isAnalyzing: boolean;
  currentFile: FileAnalysisResult | null;
  addResult: (result: FileAnalysisResult) => void;
  setCurrentFile: (result: FileAnalysisResult | null) => void;
  clearResults: () => void;
}
