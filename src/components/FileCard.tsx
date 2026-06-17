'use client';

import React from 'react';
import { FileAnalysisResult } from '../types';
import { formatBytes, formatDate, riskColor, corruptionColor } from '../utils/formatters';

interface FileCardProps {
  result: FileAnalysisResult;
  onClick: () => void;
}

function getFileIcon(ext: string): string {
  const icons: Record<string, string> = {
    pdf: '📄', doc: '📝', docx: '📝', xls: '📊', xlsx: '📊',
    ppt: '📋', pptx: '📋', txt: '📃', jpg: '🖼️', jpeg: '🖼️',
    png: '🖼️', gif: '🎞️', mp4: '🎬', mkv: '🎬', mp3: '🎵',
    wav: '🎵', zip: '📦', rar: '📦', '7z': '📦', exe: '⚙️',
    dll: '⚙️', apk: '📱', elf: '🐧', sqlite: '🗄️', default: '📁',
  };
  return icons[ext.toLowerCase()] ?? icons.default;
}

export default function FileCard({ result, onClick }: FileCardProps) {
  const { pickedFile, fileType, mismatch, security, corruption } = result;
  const riskCol = riskColor(security.riskLevel);
  const corrCol = corruptionColor(corruption.severity);
  const ext = fileType?.detectedExt ?? pickedFile.name.split('.').pop() ?? '?';
  const hasMismatch = mismatch.status === 'MISMATCH';

  return (
    <div className="file-card animate-fadeInUp" onClick={onClick}>
      {/* Icon */}
      <div className="file-icon" style={{
        background: `${riskCol}15`,
        border: `1px solid ${riskCol}30`,
        fontSize: 22,
      }}>
        {getFileIcon(ext)}
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{
            fontSize: 14,
            fontWeight: 600,
            color: 'var(--text-primary)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            maxWidth: '60%',
          }}>
            {pickedFile.name}
          </span>
          {hasMismatch && (
            <span style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '2px 7px',
              borderRadius: 100,
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#f59e0b',
              flexShrink: 0,
            }}>
              MISMATCH
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span>{formatBytes(pickedFile.size)}</span>
          <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-cyan)' }}>
            .{ext.toUpperCase()}
          </span>
          {fileType && (
            <span style={{ color: 'var(--text-muted)' }}>{fileType.label}</span>
          )}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
          {formatDate(result.analyzedAt)}
        </div>
      </div>

      {/* Risk badge */}
      <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
        <div style={{
          fontSize: 11,
          fontWeight: 700,
          padding: '3px 10px',
          borderRadius: 100,
          background: `${riskCol}18`,
          border: `1px solid ${riskCol}40`,
          color: riskCol,
          letterSpacing: '0.06em',
        }}>
          {security.riskLevel}
        </div>
        <div style={{
          fontSize: 11,
          fontWeight: 600,
          padding: '2px 8px',
          borderRadius: 100,
          background: `${corrCol}12`,
          border: `1px solid ${corrCol}30`,
          color: corrCol,
        }}>
          {corruption.severity}
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2" style={{ marginTop: 2 }}>
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </div>
    </div>
  );
}
