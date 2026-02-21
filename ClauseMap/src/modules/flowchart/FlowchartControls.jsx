import React from 'react';
import { TOKENS } from '../../tokens';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '../shared/constants';

export default function FlowchartControls({ categories }) {
  return (
    <>
      {/* Legend - bottom left */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          backgroundColor: TOKENS.colors.bgCard + 'E6',
          padding: '12px 16px',
          borderRadius: TOKENS.radius.md,
          border: `1px solid ${TOKENS.colors.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          pointerEvents: 'none',
        }}
      >
        {categories.map((cat) => (
          <div
            key={cat}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: CATEGORY_COLORS[cat] || CATEGORY_COLORS.general,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: TOKENS.fonts.body,
                fontSize: 12,
                color: TOKENS.colors.textMuted,
                textTransform: 'capitalize',
              }}
            >
              {CATEGORY_LABELS[cat] || cat}
            </span>
          </div>
        ))}
      </div>

      {/* Controls hint - top right */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 16,
          fontFamily: TOKENS.fonts.mono,
          fontSize: 12,
          color: TOKENS.colors.textDim,
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        Scroll to zoom &nbsp;&bull;&nbsp; Drag to pan &nbsp;&bull;&nbsp; Click a node to inspect
      </div>
    </>
  );
}
