'use client';

import React, { useState, useCallback } from 'react';
import { FileProvider, useFileContext } from '../context/FileContext';
import { useFileAnalyzer } from '../hooks/useFileAnalyzer';
import DragDropZone from '../components/DragDropZone';
import FileCard from '../components/FileCard';
import RiskMeter from '../components/RiskMeter';
import EntropyGauge from '../components/EntropyGauge';
import { FileAnalysisResult, RiskLevel, CorruptionSeverity } from '../types';
import { formatBytes, formatDate } from '../utils/formatters';
import { downloadCorrectedCopy } from '../services/RepairService';
import InspectView from './inspect/InspectView';

// ── Sub-component: scanning overlay ───────────────────────────────
function ScanOverlay({ progress, label }: { progress: number; label: string }) {
  return (
    <div className="scan-overlay animate-fadeIn">
      <div className="scan-box">
        {/* Animated scanner ring */}
        <div style={{ position: 'relative', width: 80, height: 80, margin: '0 auto 24px' }}>
          <svg width="80" height="80" style={{ animation: 'spin 2s linear infinite', position: 'absolute', inset: 0 }}>
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(0,212,255,0.15)" strokeWidth="4"/>
            <circle cx="40" cy="40" r="34" fill="none" stroke="var(--accent-cyan)" strokeWidth="4"
              strokeDasharray="50 164" strokeLinecap="round"
            />
          </svg>
          <div style={{
            position: 'absolute', inset: 0, display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
          </div>
        </div>

        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>
          Analysing File…
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 24 }}>{label}</p>

        {/* Progress bar */}
        <div className="progress-track" style={{ marginBottom: 8 }}>
          <div className="progress-fill" style={{
            width: `${progress}%`,
            background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-purple))',
          }}/>
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          {progress}%
        </p>
      </div>
    </div>
  );
}

// ── Sub-component: stat card ───────────────────────────────────────
function StatCard({ label, value, icon, accentColor }: {
  label: string; value: string | number; icon: React.ReactNode; accentColor: string;
}) {
  return (
    <div className="stat-card" style={{ '--accent-line': `linear-gradient(90deg, ${accentColor}, transparent)` } as React.CSSProperties}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          {label}
        </span>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: `${accentColor}18`,
          border: `1px solid ${accentColor}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: accentColor,
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
        {value}
      </div>
    </div>
  );
}

// ── Main dashboard ─────────────────────────────────────────────────
function Dashboard() {
  const { results, addResult, setCurrentFile, currentFile, clearResults } = useFileContext();
  const { analyzeFile, isAnalyzing, progress, progressLabel, error } = useFileAnalyzer();
  const [inspecting, setInspecting] = useState<FileAnalysisResult | null>(null);

  // Store the original File objects for repair downloads
  const [fileStore, setFileStore] = useState<Map<string, File>>(new Map());

  const handleFiles = useCallback(async (files: File[]) => {
    for (const file of files) {
      const result = await analyzeFile(file);
      if (result) {
        addResult(result);
        setFileStore(prev => new Map(prev).set(result.id, file));
      }
    }
  }, [analyzeFile, addResult]);

  const openInspect = useCallback((r: FileAnalysisResult) => {
    setCurrentFile(r);
    setInspecting(r);
  }, [setCurrentFile]);

  const closeInspect = useCallback(() => {
    setInspecting(null);
    setCurrentFile(null);
  }, [setCurrentFile]);

  const handleRepair = useCallback((result: FileAnalysisResult) => {
    const file = fileStore.get(result.id);
    if (file && result.repair.canRepair) {
      downloadCorrectedCopy(file, result.repair.newFileName);
    }
  }, [fileStore]);

  const handleDownloadReport = useCallback((result: FileAnalysisResult) => {
    const blob = new Blob([result.reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.pickedFile.name}_forensic_report.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  // Stats
  const totalFiles = results.length;
  const totalMismatches = results.filter(r => r.mismatch.status === 'MISMATCH').length;
  const highRisk = results.filter(r =>
    r.security.riskLevel === RiskLevel.High || r.security.riskLevel === RiskLevel.Critical
  ).length;
  const corrupted = results.filter(r =>
    r.corruption.severity !== CorruptionSeverity.None
  ).length;

  if (inspecting) {
    return (
      <InspectView
        result={inspecting}
        originalFile={fileStore.get(inspecting.id)}
        onBack={closeInspect}
        onRepair={() => handleRepair(inspecting)}
        onDownloadReport={() => handleDownloadReport(inspecting)}
      />
    );
  }

  return (
    <>
      {isAnalyzing && <ScanOverlay progress={progress} label={progressLabel} />}

      {/* ── Navbar ── */}
      <nav className="navbar">
        <div className="container-main" style={{
          height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Logo */}
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-purple))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/>
                <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                <line x1="11" y1="8" x2="11" y2="14"/>
                <line x1="8" y1="11" x2="14" y2="11"/>
              </svg>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>
                File Inspector AI
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: -2 }}>
                Forensic Analysis Engine
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              padding: '4px 12px',
              borderRadius: 100,
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              fontSize: 11,
              fontWeight: 600,
              color: '#10b981',
              display: 'flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }}/>
              100% Offline
            </div>
            {results.length > 0 && (
              <button className="btn btn-ghost" onClick={clearResults} style={{ fontSize: 12, padding: '6px 14px' }}>
                Clear All
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* ── Main content ── */}
      <main style={{ flex: 1, padding: '32px 0 60px' }}>
        <div className="container-main">

          {/* Hero header */}
          <div style={{ textAlign: 'center', marginBottom: 40 }} className="animate-fadeInUp">
            <h1 style={{
              fontSize: 'clamp(28px, 5vw, 48px)',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              background: 'linear-gradient(135deg, #e2e8f0 0%, #00d4ff 50%, #8b5cf6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              marginBottom: 12,
            }}>
              Deep Forensic File Analysis
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: 16, maxWidth: 540, margin: '0 auto' }}>
              Detect real file types via magic bytes, verify integrity, assess security risks,
              and classify document content — all offline in your browser.
            </p>
          </div>

          {/* Stats row */}
          {results.length > 0 && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 16,
              marginBottom: 32,
            }} className="animate-fadeInUp delay-100">
              <StatCard label="Files Scanned" value={totalFiles} accentColor="var(--accent-cyan)"
                icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>}
              />
              <StatCard label="Type Mismatches" value={totalMismatches} accentColor="#f59e0b"
                icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>}
              />
              <StatCard label="High Risk Files" value={highRisk} accentColor="#ef4444"
                icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>}
              />
              <StatCard label="Corrupted Files" value={corrupted} accentColor="#8b5cf6"
                icon={<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>}
              />
            </div>
          )}

          {/* Drop zone */}
          <div style={{ marginBottom: 40 }} className="animate-fadeInUp delay-200">
            <DragDropZone onFilesSelected={handleFiles} isAnalyzing={isAnalyzing} />
          </div>

          {/* Error banner */}
          {error && (
            <div style={{
              padding: '14px 20px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.35)',
              borderRadius: 'var(--radius-md)',
              color: '#fca5a5',
              fontSize: 14,
              marginBottom: 24,
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          {/* Results list */}
          {results.length > 0 && (
            <div className="animate-fadeInUp delay-300">
              <div className="section-header" style={{ marginBottom: 16 }}>
                <h3>Analysis Results</h3>
                <div className="section-line"/>
                <span style={{ color: 'var(--text-muted)', fontSize: 12, flexShrink: 0 }}>
                  {results.length} file{results.length > 1 ? 's' : ''}
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {results.map(r => (
                  <FileCard key={r.id} result={r} onClick={() => openInspect(r)} />
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {results.length === 0 && !isAnalyzing && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }} className="animate-fadeIn delay-300">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{ margin: '0 auto 16px', opacity: 0.4 }}>
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
              <p style={{ fontSize: 14 }}>No files inspected yet. Drop a file above to begin.</p>
            </div>
          )}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="footer-credit">
        Made by <a href="https://kamranikramofficial.me" target="_blank" rel="noopener noreferrer">kamranikramofficial.me</a>
        {' · '}File Inspector AI · 100% Offline · No data leaves your browser
      </footer>
    </>
  );
}

export default function HomePage() {
  return (
    <FileProvider>
      <Dashboard />
    </FileProvider>
  );
}
