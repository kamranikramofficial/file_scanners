'use client';

import React from 'react';
import { RiskLevel } from '../types';
import { riskColor } from '../utils/formatters';

interface RiskMeterProps {
  score: number;
  level: RiskLevel;
  size?: number;
}

export default function RiskMeter({ score, level, size = 120 }: RiskMeterProps) {
  const color = riskColor(level);
  const radius = (size / 2) - 12;
  const circumference = 2 * Math.PI * radius;
  // Arc covers 270° (from 135° to 405° = -225° to 45°)
  const arc = circumference * 0.75;
  const filled = arc * (score / 100);
  const offset = arc - filled;

  const cx = size / 2;
  const cy = size / 2;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(135deg)' }}>
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={10}
            strokeDasharray={`${arc} ${circumference - arc}`}
            strokeLinecap="round"
          />
          {/* Fill */}
          <circle
            cx={cx} cy={cy} r={radius}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeDasharray={`${filled} ${circumference - filled}`}
            strokeDashoffset={0}
            strokeLinecap="round"
            style={{
              filter: `drop-shadow(0 0 8px ${color})`,
              transition: 'all 1s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          />
        </svg>

        {/* Center score */}
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            fontSize: size > 100 ? 28 : 20,
            fontWeight: 800,
            color,
            fontFamily: 'var(--font-mono)',
            lineHeight: 1,
          }}>
            {score}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, marginTop: 2 }}>
            /100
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
        textTransform: 'uppercase',
      }}>
        {level}
      </div>
    </div>
  );
}
