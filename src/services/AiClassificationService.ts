// ──────────────────────────────────────────────────────────────
// AiClassificationService – fully offline, rule-based classifier
// Analyses extracted text/byte content to categorise documents.
// ──────────────────────────────────────────────────────────────
import { AiCategory, AiClassificationResult } from '../types';

interface CategoryRule {
  category: AiCategory;
  keywords: string[];
  weight: number;
}

// ── Keyword rule table ────────────────────────────────────────
const RULES: CategoryRule[] = [
  {
    category: AiCategory.Invoice,
    keywords: ['invoice', 'bill to', 'payment due', 'total amount', 'subtotal', 'tax', 'vat',
                'qty', 'unit price', 'purchase order', 'p.o.', 'remittance', 'due date', 'receipt'],
    weight: 10,
  },
  {
    category: AiCategory.Contract,
    keywords: ['agreement', 'contract', 'parties', 'whereas', 'hereinafter', 'obligations',
                'terms and conditions', 'termination', 'indemnification', 'warranty', 'covenant',
                'binding', 'governing law', 'dispute resolution', 'force majeure'],
    weight: 10,
  },
  {
    category: AiCategory.HR,
    keywords: ['employee', 'employer', 'salary', 'employment', 'onboarding', 'performance review',
                'job description', 'role', 'hr department', 'human resources', 'leave policy',
                'resignation', 'probation', 'benefits', 'payroll', 'appraisal'],
    weight: 10,
  },
  {
    category: AiCategory.Financial,
    keywords: ['balance sheet', 'income statement', 'cash flow', 'profit', 'loss', 'assets',
                'liabilities', 'equity', 'revenue', 'expense', 'ebitda', 'fiscal year',
                'financial report', 'quarterly', 'annual report', 'dividend'],
    weight: 10,
  },
  {
    category: AiCategory.Technical,
    keywords: ['specification', 'architecture', 'api', 'function', 'class', 'module', 'interface',
                'protocol', 'algorithm', 'database schema', 'server', 'endpoint', 'deployment',
                'configuration', 'sdk', 'framework', 'repository', 'version control'],
    weight: 10,
  },
  {
    category: AiCategory.Personal,
    keywords: ['dear', 'sincerely', 'regards', 'birthday', 'personal', 'diary', 'journal',
                'family', 'friend', 'love', 'miss you', 'wish you', 'greetings', 'letter'],
    weight: 8,
  },
  {
    category: AiCategory.Legal,
    keywords: ['plaintiff', 'defendant', 'court', 'jurisdiction', 'subpoena', 'affidavit',
                'testimony', 'evidence', 'verdict', 'attorney', 'barrister', 'counsel',
                'litigation', 'statute', 'regulation', 'motion', 'hearing', 'injunction'],
    weight: 10,
  },
  {
    category: AiCategory.Medical,
    keywords: ['patient', 'diagnosis', 'prescription', 'dosage', 'medication', 'symptom',
                'treatment', 'physician', 'hospital', 'clinic', 'medical record', 'lab report',
                'blood pressure', 'radiology', 'icd-10', 'prognosis', 'therapy', 'referral'],
    weight: 10,
  },
];

// ── Sensitive information patterns ───────────────────────────
const SENSITIVE_PATTERNS = [
  /\b\d{3}[-.\s]?\d{2}[-.\s]?\d{4}\b/,   // SSN
  /\b4[0-9]{12}(?:[0-9]{3})?\b/,          // Visa card
  /\b5[1-5][0-9]{14}\b/,                  // MasterCard
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email
  /\b\d{10,16}\b/,                         // Long numeric (account?)
  /password\s*[:=]/i,
  /secret\s*[:=]/i,
  /api[_\s]?key\s*[:=]/i,
];

// ── Language detection (very lightweight) ────────────────────
function detectLanguage(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(le|la|les|je|vous|nous|ils|une|est)\b/.test(lower)) return 'French';
  if (/\b(der|die|das|ist|und|nicht|sie|mit)\b/.test(lower)) return 'German';
  if (/\b(el|la|los|las|es|de|en|un|una)\b/.test(lower)) return 'Spanish';
  if (/\b(il|la|le|di|che|non|per|una)\b/.test(lower)) return 'Italian';
  if (/\b(и|в|не|на|что|он|она|они)\b/.test(lower)) return 'Russian';
  return 'English';
}

// ── Text extraction from binary (printable chars) ────────────
export function extractText(data: Uint8Array, maxBytes = 8192): string {
  const slice = data.slice(0, maxBytes);
  let text = '';
  for (let i = 0; i < slice.length; i++) {
    const c = slice[i];
    if (c >= 32 && c <= 126) {
      text += String.fromCharCode(c);
    } else if (c === 9 || c === 10 || c === 13) {
      text += ' ';
    }
  }
  // Collapse whitespace
  return text.replace(/\s+/g, ' ').trim();
}

// ── Simple summariser ────────────────────────────────────────
function makeSummary(category: AiCategory, matchedKeywords: string[], text: string): string {
  const kw = matchedKeywords.slice(0, 3).join(', ');
  const wordCount = text.split(/\s+/).length;
  if (category === AiCategory.Unknown) {
    return 'Document type could not be determined from content analysis.';
  }
  return `Classified as ${category} based on keyword matches: "${kw}". Document contains ~${wordCount} readable words.`;
}

// ── Main classifier ──────────────────────────────────────────

/**
 * Classify document using offline rule-based analysis.
 * @param data - raw file bytes (first 8-16 KB is sufficient)
 */
export function classifyDocument(data: Uint8Array): AiClassificationResult {
  const text  = extractText(data);
  const lower = text.toLowerCase();

  // Score each category
  const scores = new Map<AiCategory, number>();
  const matchedKeywords: string[] = [];

  for (const rule of RULES) {
    let score = 0;
    const matched: string[] = [];
    for (const kw of rule.keywords) {
      if (lower.includes(kw)) {
        score += rule.weight;
        matched.push(kw);
      }
    }
    if (score > 0) {
      scores.set(rule.category, score);
      matchedKeywords.push(...matched);
    }
  }

  // Pick best category
  let bestCategory = AiCategory.Unknown;
  let bestScore    = 0;
  for (const [cat, score] of scores) {
    if (score > bestScore) {
      bestScore    = score;
      bestCategory = cat;
    }
  }

  // Confidence: cap at 95, scale by score
  const maxPossibleScore = 15 * 10; // 15 keywords × weight 10
  const confidence = bestScore === 0
    ? 0
    : Math.min(95, Math.round((bestScore / maxPossibleScore) * 100));

  // Sensitive info detection
  const sensitiveInfoDetected = SENSITIVE_PATTERNS.some(p => p.test(text));

  // Language
  const language = detectLanguage(text);

  // Keywords (unique, max 10)
  const uniqueKeywords = [...new Set(matchedKeywords)].slice(0, 10);

  return {
    category: bestCategory,
    confidence,
    keywords: uniqueKeywords,
    summary: makeSummary(bestCategory, uniqueKeywords, text),
    language,
    sensitiveInfoDetected,
  };
}
