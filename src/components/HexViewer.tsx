'use client';

import React from 'react';

interface HexViewerProps {
  hexString: string;   // space-separated hex bytes e.g. "FF D8 FF E0 ..."
  asciiString: string;
}

export default function HexViewer({ hexString, asciiString }: HexViewerProps) {
  const bytes = hexString.split(' ').filter(Boolean);
  const COLS = 16;
  const rows: string[][] = [];

  for (let i = 0; i < bytes.length; i += COLS) {
    rows.push(bytes.slice(i, i + COLS));
  }

  return (
    <div className="hex-viewer">
      {rows.map((row, rowIdx) => {
        const offset = (rowIdx * COLS).toString(16).padStart(4, '0').toUpperCase();
        const rowAscii = asciiString.slice(rowIdx * COLS, (rowIdx + 1) * COLS);
        return (
          <div key={rowIdx} style={{
            display: 'flex',
            gap: 0,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            lineHeight: '1.8',
            flexWrap: 'nowrap',
          }}>
            <span className="hex-offset">{offset}</span>
            <span style={{ flex: 1, letterSpacing: '0.04em', color: '#7dd3fc' }}>
              {row.map((b, i) => (
                <React.Fragment key={i}>
                  <span className="hex-byte">{b}</span>
                  {(i + 1) % 8 === 0 && i < row.length - 1 && (
                    <span style={{ marginRight: 6 }} />
                  )}
                </React.Fragment>
              ))}
              {/* Pad short last row */}
              {Array.from({ length: COLS - row.length }).map((_, i) => (
                <span key={`pad-${i}`} style={{ marginRight: 8, color: 'transparent' }}>--</span>
              ))}
            </span>
            <span className="hex-ascii">
              {rowAscii || ''}
            </span>
          </div>
        );
      })}

      {bytes.length === 0 && (
        <div style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
          No data available for hex preview
        </div>
      )}
    </div>
  );
}
