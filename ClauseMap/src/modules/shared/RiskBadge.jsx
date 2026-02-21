import React from 'react';
import { TOKENS } from '../../tokens';

const RISK_STYLES = {
  low: { color: TOKENS.colors.success, bg: TOKENS.colors.success + '26' },
  medium: { color: TOKENS.colors.warning, bg: TOKENS.colors.warning + '26' },
  high: { color: TOKENS.colors.danger, bg: TOKENS.colors.danger + '26' }
};

export default function RiskBadge({ level }) {
  const s = RISK_STYLES[level] || RISK_STYLES.low;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: TOKENS.radius.sm,
      fontSize: 11, fontWeight: 600, fontFamily: TOKENS.fonts.body,
      color: s.color, backgroundColor: s.bg, textTransform: 'uppercase',
      letterSpacing: '0.5px'
    }}>
      {level}
    </span>
  );
}
