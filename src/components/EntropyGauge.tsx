'use client';

import React from 'react';

interface EntropyGaugeProps {
  entropy: number; // 0-8
  size?: number;
}

function getEntropyColor(entropy: number): string {
  if (entropy < 3) return '#10b981';
  if (entropy < 5) return '#84cc16';
  if (entropy < 6.5) return '#f59e0b';
  if (entropy < 7.5) return '#ef4444';
  return '#b91c1c';
}

function getEntropyLabel(entropy: number): string {
  if (entropy < 3) return 'Low';
  if (entropy < 5) return 'Normal';
  if (entropy < 6.5) return 'Moderate';
  if (entropy < 7.5) return 'High';
  return 'Very High';
}

export default function EntropyGauge({ entropy, size = 120 }: EntropyGaugeProps) {
  const color = getEntropyColor(entropy);
  const label = getEntropyLabel(entropy);
  const pct = entropy / 8;
  const radius = (size / 2) - 12;
  const circumference = 2 * Math.PI * radius;
  const arc = circumference * 0.75;
  const filled = arc * pct;

  const cx = size / 2;
  const cy = size / 2;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(135deg)' }}>
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={10}
            strokeDasharray={`${arc} ${circumference - arc}`}
            strokeLinecap="round"
          />
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeDasharray={`${filled} ${circumference - filled}`}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 8px ${color})`,
              transition: 'all 1s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        </svg>

        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            fontSize: size > 100 ? 24 : 18,
            fontWeight: 800,
            color,
            fontFamily: 'var(--font-mono)',
            lineHeight: 1,
          }}>
            {entropy.toFixed(2)}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>
            / 8.00
          </div>
        </div>
      </div>

      <div style={{
        padding: '4px 14px',
        borderRadius: 100,
        background: `${color}18`,
        border: `1px solid ${color}40`,
        fontSize: 11,
        fontWeight: 700,
        color,
        letterSpacing: '0.08em',
        textTransform: 'uppercase' as const,
      }}>
        {label} Entropy
      </div>
    </div>
  );
}
