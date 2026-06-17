'use client';

import React, { useCallback, useState } from 'react';

interface DragDropZoneProps {
  onFilesSelected: (files: File[]) => void;
  isAnalyzing?: boolean;
}

export default function DragDropZone({ onFilesSelected, isAnalyzing }: DragDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onFilesSelected(files);
  }, [onFilesSelected]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      onFilesSelected(files);
      e.target.value = '';
    }
  }, [onFilesSelected]);

  return (
    <div
      className={`drag-zone ${isDragging ? 'drag-active' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{ opacity: isAnalyzing ? 0.6 : 1, pointerEvents: isAnalyzing ? 'none' : 'auto' }}
    >
      <input
        type="file"
        multiple
        onChange={handleInputChange}
        disabled={isAnalyzing}
        title="Select files to inspect"
      />

      <div style={{ pointerEvents: 'none', position: 'relative', zIndex: 1 }}>
        {/* Icon */}
        <div style={{
          width: 80, height: 80, margin: '0 auto 24px',
          background: 'rgba(0, 212, 255, 0.08)',
          border: '2px solid rgba(0, 212, 255, 0.25)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.3s ease',
          ...(isDragging ? { background: 'rgba(0, 212, 255, 0.15)', borderColor: 'var(--accent-cyan)', transform: 'scale(1.1)' } : {}),
        }}>
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="1.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
        </div>

        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 10, color: 'var(--text-primary)' }}>
          {isDragging ? 'Drop files here' : 'Drop files to inspect'}
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20, lineHeight: 1.6 }}>
          Drag & drop any file type — PNG, PDF, EXE, ZIP, DOCX, and more
          <br />
          <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            All analysis happens 100% offline in your browser
          </span>
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 24 }}>
          <div style={{ height: 1, width: 60, background: 'var(--border-secondary)' }} />
          <span style={{ color: 'var(--text-muted)', fontSize: 12, fontWeight: 600 }}>OR</span>
          <div style={{ height: 1, width: 60, background: 'var(--border-secondary)' }} />
        </div>

        <button className="btn btn-primary" style={{ pointerEvents: 'none', fontSize: 14 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          Browse Files
        </button>

        <div style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['PDF', 'DOCX', 'PNG', 'EXE', 'ZIP', 'MP4', 'APK', 'XLS'].map(ext => (
            <span key={ext} style={{
              padding: '3px 10px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--border-secondary)',
              borderRadius: 100,
              fontSize: 11,
              color: 'var(--text-muted)',
              fontWeight: 600,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.05em',
            }}>
              .{ext}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
