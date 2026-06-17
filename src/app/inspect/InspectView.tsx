'use client';

import React, { useState } from 'react';
import { FileAnalysisResult, MismatchStatus, CorruptionSeverity, RiskLevel } from '../../types';
import { formatBytes, formatDate, riskColor, corruptionColor } from '../../utils/formatters';
import RiskMeter from '../../components/RiskMeter';
import EntropyGauge from '../../components/EntropyGauge';
import HexViewer from '../../components/HexViewer';

interface InspectViewProps {
  result: FileAnalysisResult;
  originalFile?: File;
  onBack: () => void;
  onRepair: () => void;
  onDownloadReport: () => void;
}

type TabId = 'general' | 'technical' | 'security' | 'ai' | 'repair';

function InfoRow({ label, value, mono, accent }: {
  label: string; value: React.ReactNode; mono?: boolean; accent?: boolean;
}) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value" style={{
        fontFamily: mono ? 'var(--font-mono)' : undefined,
        color: accent ? 'var(--accent-cyan)' : undefined,
        wordBreak: 'break-all',
        textAlign: 'right',
      }}>
        {value}
      </span>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="section-header">
      <span style={{ color: 'var(--accent-cyan)' }}>{icon}</span>
      <h3 style={{ color: 'var(--text-secondary)', fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        {title}
      </h3>
      <div className="section-line" />
    </div>
  );
}

// ── Tab: General ──────────────────────────────────────────────────
function GeneralTab({ result }: { result: FileAnalysisResult }) {
  const { pickedFile, fileType, mismatch } = result;
  const hasMismatch = mismatch.status === MismatchStatus.Mismatch;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Mismatch Alert */}
      {hasMismatch && (
        <div style={{
          padding: '16px 20px',
          background: 'rgba(245, 158, 11, 0.08)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: 'var(--radius-md)',
          borderLeft: '4px solid #f59e0b',
        }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            <div>
              <div style={{ fontWeight: 700, color: '#f59e0b', marginBottom: 4, fontSize: 14 }}>
                Extension Mismatch Detected
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.6 }}>
                {mismatch.message}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* File Identity */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
          </svg>
        } title="File Identity" />
        <InfoRow label="File Name" value={pickedFile.name} mono />
        <InfoRow label="File Size" value={`${formatBytes(pickedFile.size)} (${pickedFile.size.toLocaleString()} bytes)`} />
        <InfoRow label="Last Modified" value={formatDate(pickedFile.lastModified)} />
        <InfoRow label="Browser MIME" value={pickedFile.type || '(none)'} mono />
        <InfoRow label="Analysed At" value={formatDate(result.analyzedAt)} />
      </div>

      {/* Detected Type */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        } title="File Type Detection (Magic Bytes)" />
        {fileType ? (
          <>
            <InfoRow label="Detected Format" value={fileType.label} accent />
            <InfoRow label="Extension" value={`.${fileType.detectedExt}`} mono accent />
            <InfoRow label="MIME Type" value={fileType.detectedMime} mono />
            <InfoRow label="Confidence" value={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                <div className="progress-track" style={{ width: 80 }}>
                  <div className="progress-fill" style={{
                    width: `${fileType.confidence}%`,
                    background: fileType.confidence > 80 ? '#10b981' : fileType.confidence > 60 ? '#f59e0b' : '#ef4444',
                  }} />
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-primary)' }}>
                  {fileType.confidence}%
                </span>
              </div>
            } />
          </>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '8px 0' }}>
            No matching binary signature found — file type is unknown.
          </div>
        )}
      </div>

      {/* Extension Mismatch */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
        } title="Extension Analysis" />
        <InfoRow label="Status" value={
          <span style={{
            padding: '2px 10px', borderRadius: 100, fontSize: 11, fontWeight: 700,
            background: hasMismatch ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
            border: `1px solid ${hasMismatch ? 'rgba(245,158,11,0.4)' : 'rgba(16,185,129,0.4)'}`,
            color: hasMismatch ? '#f59e0b' : '#10b981',
          }}>
            {mismatch.status}
          </span>
        } />
        <InfoRow label="Current Extension" value={`.${mismatch.currentExt || 'none'}`} mono />
        <InfoRow label="Detected Extension" value={`.${mismatch.actualExt || 'none'}`} mono accent={hasMismatch} />
        <InfoRow label="Suggested Fix" value={`.${mismatch.suggestedExt || 'none'}`} mono accent />
      </div>
    </div>
  );
}

// ── Tab: Technical ────────────────────────────────────────────────
function TechnicalTab({ result }: { result: FileAnalysisResult }) {
  const { hashes, binaryStats, corruption } = result;
  const corrColor = corruptionColor(corruption.severity);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Gauges */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
        } title="Binary Statistics" />
        <div style={{ display: 'flex', gap: 40, justifyContent: 'center', padding: '16px 0', flexWrap: 'wrap' }}>
          <EntropyGauge entropy={binaryStats.entropy} size={140} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, justifyContent: 'center', minWidth: 200 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Printable Chars
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                  {(binaryStats.printableRatio * 100).toFixed(1)}%
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{
                  width: `${binaryStats.printableRatio * 100}%`,
                  background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-blue))',
                }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                <span style={{ color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Null Bytes
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
                  {(binaryStats.nullByteRatio * 100).toFixed(1)}%
                </span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{
                  width: `${binaryStats.nullByteRatio * 100}%`,
                  background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-rose))',
                }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hex Preview */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/>
            <line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>
          </svg>
        } title="Hex Dump (First 64 Bytes)" />
        <HexViewer hexString={binaryStats.hexPreview} asciiString={binaryStats.asciiPreview} />
      </div>

      {/* Hashes */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
          </svg>
        } title="Cryptographic Hashes" />
        <InfoRow label="MD5" value={hashes.md5} mono />
        <InfoRow label="SHA-256" value={hashes.sha256} mono />
      </div>

      {/* Corruption */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        } title="Corruption Analysis" />
        <InfoRow label="Severity" value={
          <span style={{
            padding: '2px 10px', borderRadius: 100, fontSize: 11, fontWeight: 700,
            background: `${corrColor}15`,
            border: `1px solid ${corrColor}40`,
            color: corrColor,
          }}>
            {corruption.severity}
          </span>
        } />
        <InfoRow label="Recoverable" value={corruption.isRecoverable ? '✓ Yes' : '✗ No'} />
        <InfoRow label="Description" value={corruption.description} />
        {corruption.issues.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
              Issues Found
            </div>
            {corruption.issues.map((issue, i) => (
              <div key={i} style={{
                display: 'flex', gap: 8, alignItems: 'flex-start',
                padding: '6px 0', borderBottom: i < corruption.issues.length - 1 ? '1px solid var(--border-secondary)' : 'none',
              }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={corrColor} strokeWidth="2" style={{ flexShrink: 0, marginTop: 2 }}>
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{issue}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab: Security ─────────────────────────────────────────────────
function SecurityTab({ result }: { result: FileAnalysisResult }) {
  const { security } = result;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Risk overview */}
      <div className="glass-card" style={{ padding: '28px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
          </svg>
        } title="Risk Assessment" />
        <div style={{ display: 'flex', gap: 40, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', padding: '16px 0' }}>
          <RiskMeter score={security.riskScore} level={security.riskLevel} size={150} />
          <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { label: 'Suspicious File', val: security.isSuspicious, icon: '⚠' },
              { label: 'Embedded Archive', val: security.hasEmbeddedArchive, icon: '📦' },
              { label: 'Renamed Executable', val: security.isRenamedExecutable, icon: '⚙️' },
            ].map(({ label, val, icon }) => (
              <div key={label} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px', borderRadius: 8,
                background: val ? 'rgba(239,68,68,0.07)' : 'rgba(16,185,129,0.07)',
                border: `1px solid ${val ? 'rgba(239,68,68,0.25)' : 'rgba(16,185,129,0.25)'}`,
              }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{icon}</span>{label}
                </span>
                <span style={{
                  fontSize: 11, fontWeight: 700,
                  color: val ? '#ef4444' : '#10b981',
                  fontFamily: 'var(--font-mono)',
                }}>
                  {val ? 'YES' : 'NO'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Flags */}
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
            <line x1="4" y1="22" x2="4" y2="15"/>
          </svg>
        } title="Security Flags" />
        {security.flags.length === 0 ? (
          <div style={{
            padding: '16px', textAlign: 'center',
            color: '#10b981', fontSize: 14,
            background: 'rgba(16,185,129,0.07)',
            border: '1px solid rgba(16,185,129,0.25)',
            borderRadius: 8,
          }}>
            ✓ No security flags raised — file appears safe
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {security.flags.map((flag, i) => (
              <div key={i} style={{
                display: 'flex', gap: 10, alignItems: 'flex-start',
                padding: '12px 14px', borderRadius: 8,
                background: 'rgba(239,68,68,0.07)',
                border: '1px solid rgba(239,68,68,0.2)',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                  <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
                </svg>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{flag}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab: AI Classification ────────────────────────────────────────
function AiTab({ result }: { result: FileAnalysisResult }) {
  const { aiClassification } = result;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="glass-card" style={{ padding: '20px 24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
          </svg>
        } title="AI Content Classification (Offline)" />

        {/* Category badge */}
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div style={{
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}>
            <div style={{
              width: 80, height: 80, borderRadius: '50%',
              background: 'rgba(139, 92, 246, 0.12)',
              border: '2px solid rgba(139, 92, 246, 0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 36,
            }}>
              {(() => {
                const icons: Record<string, string> = {
                  'Invoice': '🧾', 'Contract': '📋', 'HR Document': '👥',
                  'Financial Report': '💰', 'Technical Document': '⚙️',
                  'Personal Document': '👤', 'Legal Document': '⚖️',
                  'Medical Document': '🏥', 'Unknown': '❓',
                };
                return icons[aiClassification.category] ?? '📄';
              })()}
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
                {aiClassification.category}
              </div>
              <div style={{
                fontSize: 12, fontWeight: 600, color: 'var(--accent-purple)',
                padding: '2px 12px', borderRadius: 100,
                background: 'rgba(139, 92, 246, 0.12)',
                border: '1px solid rgba(139, 92, 246, 0.35)',
                display: 'inline-block',
              }}>
                {aiClassification.confidence}% Confidence
              </div>
            </div>
          </div>
        </div>

        <div className="progress-track" style={{ marginBottom: 24 }}>
          <div className="progress-fill" style={{
            width: `${aiClassification.confidence}%`,
            background: 'linear-gradient(90deg, var(--accent-purple), var(--accent-cyan))',
          }} />
        </div>

        <InfoRow label="Language" value={aiClassification.language} />
        <InfoRow label="Sensitive PII" value={
          <span style={{ color: aiClassification.sensitiveInfoDetected ? '#ef4444' : '#10b981', fontWeight: 700 }}>
            {aiClassification.sensitiveInfoDetected ? '⚠ Detected' : '✓ Not Detected'}
          </span>
        } />
        <InfoRow label="Summary" value={
          <span style={{ fontFamily: 'inherit', textAlign: 'left', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, display: 'block' }}>
            {aiClassification.summary}
          </span>
        } />
      </div>

      {/* Keywords */}
      {aiClassification.keywords.length > 0 && (
        <div className="glass-card" style={{ padding: '20px 24px' }}>
          <SectionTitle icon={
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
              <line x1="7" y1="7" x2="7.01" y2="7"/>
            </svg>
          } title="Matched Keywords" />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {aiClassification.keywords.map((kw, i) => (
              <span key={i} style={{
                padding: '4px 12px', borderRadius: 100,
                background: 'rgba(0, 212, 255, 0.08)',
                border: '1px solid rgba(0, 212, 255, 0.25)',
                fontSize: 12, fontWeight: 600, color: 'var(--accent-cyan)',
                fontFamily: 'var(--font-mono)',
              }}>
                {kw}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab: Repair ───────────────────────────────────────────────────
function RepairTab({ result, onRepair, onDownloadReport }: {
  result: FileAnalysisResult;
  onRepair: () => void;
  onDownloadReport: () => void;
}) {
  const { repair, mismatch, fileType } = result;
  const hasMismatch = mismatch.status === MismatchStatus.Mismatch;
  const [copied, setCopied] = React.useState(false);

  const copyReport = async () => {
    await navigator.clipboard.writeText(result.reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Repair Action */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
          </svg>
        } title="File Repair" />

        <div style={{
          padding: 20,
          borderRadius: 10,
          background: repair.canRepair
            ? 'rgba(16, 185, 129, 0.07)'
            : 'rgba(255, 255, 255, 0.03)',
          border: `1px solid ${repair.canRepair ? 'rgba(16,185,129,0.3)' : 'var(--border-secondary)'}`,
          marginBottom: 20,
        }}>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {repair.explanation || 'No repair action required — file type and extension match.'}
          </div>
        </div>

        {repair.warnings.map((w, i) => (
          <div key={i} style={{
            display: 'flex', gap: 8, alignItems: 'flex-start',
            padding: '10px 12px', marginBottom: 8, borderRadius: 8,
            background: 'rgba(245, 158, 11, 0.07)',
            border: '1px solid rgba(245, 158, 11, 0.25)',
            fontSize: 13, color: 'var(--text-secondary)',
          }}>
            <span style={{ color: '#f59e0b', fontSize: 14 }}>⚠</span>
            {w}
          </div>
        ))}

        {repair.canRepair && (
          <div style={{ marginTop: 20 }}>
            <div style={{ marginBottom: 12 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Corrected Filename
              </span>
              <div style={{
                marginTop: 6, padding: '10px 14px', borderRadius: 8,
                background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-secondary)',
                fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--accent-cyan)',
              }}>
                {repair.newFileName}
              </div>
            </div>
            <button className="btn btn-scan" onClick={onRepair} style={{ width: '100%' }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Download Repaired Copy (.{repair.suggestedExtension})
            </button>
          </div>
        )}

        {!repair.canRepair && !hasMismatch && (
          <div style={{
            padding: '16px', textAlign: 'center', borderRadius: 8,
            background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.25)',
            color: '#10b981', fontSize: 14,
          }}>
            ✓ File extension and type match — no repair needed
          </div>
        )}
      </div>

      {/* Report */}
      <div className="glass-card" style={{ padding: '24px' }}>
        <SectionTitle icon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
        } title="Forensic Report" />
        <pre style={{
          fontFamily: 'var(--font-mono)', fontSize: 11,
          background: 'rgba(0,0,0,0.4)', border: '1px solid var(--border-secondary)',
          borderRadius: 8, padding: 16, overflowX: 'auto', overflowY: 'auto',
          maxHeight: 280, color: '#7dd3fc', lineHeight: 1.7,
          whiteSpace: 'pre-wrap', wordBreak: 'break-word',
        }}>
          {result.reportText}
        </pre>
        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <button className="btn btn-primary" onClick={onDownloadReport} style={{ flex: 1 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download Report
          </button>
          <button className="btn btn-ghost" onClick={copyReport} style={{ flex: 1 }}>
            {copied ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Copied!
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                Copy to Clipboard
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── InspectView root ──────────────────────────────────────────────
export default function InspectView({ result, originalFile, onBack, onRepair, onDownloadReport }: InspectViewProps) {
  const [activeTab, setActiveTab] = useState<TabId>('general');

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'general', label: 'General',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
      </svg>,
    },
    {
      id: 'technical', label: 'Technical',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
      </svg>,
    },
    {
      id: 'security', label: 'Security',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      </svg>,
    },
    {
      id: 'ai', label: 'AI Analysis',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
      </svg>,
    },
    {
      id: 'repair', label: 'Repair',
      icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
      </svg>,
    },
  ];

  const riskCol = riskColor(result.security.riskLevel);

  return (
    <>
      {/* ── Navbar ── */}
      <nav className="navbar">
        <div className="container-main" style={{
          height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="btn btn-ghost" onClick={onBack} style={{ padding: '8px 14px', fontSize: 13 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
              Back
            </button>
            <div style={{ width: 1, height: 24, background: 'var(--border-secondary)' }} />
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {result.pickedFile.name}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {result.repair.canRepair && (
              <button className="btn btn-primary" onClick={onRepair} style={{ fontSize: 12, padding: '7px 14px' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
                </svg>
                Fix & Download
              </button>
            )}
            <button className="btn btn-ghost" onClick={onDownloadReport} style={{ fontSize: 12, padding: '7px 14px' }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Report
            </button>
          </div>
        </div>
      </nav>

      <main style={{ flex: 1, padding: '28px 0 60px' }}>
        <div className="container-main">

          {/* File summary header */}
          <div className="glass-card animate-fadeInUp" style={{ padding: '20px 24px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: `${riskCol}15`, border: `1px solid ${riskCol}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, flexShrink: 0,
            }}>
              {result.fileType ? '🔍' : '❓'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {result.pickedFile.name}
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                {result.fileType && (
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{result.fileType.label}</span>
                )}
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>·</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                  {formatBytes(result.pickedFile.size)}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
              <span style={{
                padding: '4px 12px', borderRadius: 100, fontSize: 11, fontWeight: 700,
                background: `${riskCol}18`, border: `1px solid ${riskCol}40`, color: riskCol,
                letterSpacing: '0.06em', textTransform: 'uppercase',
              }}>
                {result.security.riskLevel} RISK
              </span>
              {result.mismatch.status === 'MISMATCH' && (
                <span style={{
                  padding: '4px 12px', borderRadius: 100, fontSize: 11, fontWeight: 700,
                  background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.4)',
                  color: '#f59e0b',
                }}>
                  EXT MISMATCH
                </span>
              )}
            </div>
          </div>

          {/* Tab bar */}
          <div className="tab-bar animate-fadeInUp delay-100" style={{ marginBottom: 24 }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`tab-item ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="animate-fadeIn">
            {activeTab === 'general'   && <GeneralTab   result={result} />}
            {activeTab === 'technical' && <TechnicalTab result={result} />}
            {activeTab === 'security'  && <SecurityTab  result={result} />}
            {activeTab === 'ai'        && <AiTab        result={result} />}
            {activeTab === 'repair'    && (
              <RepairTab
                result={result}
                onRepair={onRepair}
                onDownloadReport={onDownloadReport}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="footer-credit">
        Made by <a href="https://kamranikramofficial.me" target="_blank" rel="noopener noreferrer">kamranikramofficial.me</a>
        {' · '}File Inspector AI
      </footer>
    </>
  );
}
