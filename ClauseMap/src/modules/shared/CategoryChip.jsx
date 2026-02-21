import React from 'react';
import { TOKENS } from '../../tokens';
import { CATEGORY_COLORS, CATEGORY_LABELS } from './constants';

export default function CategoryChip({ category }) {
  const color = CATEGORY_COLORS[category] || CATEGORY_COLORS.general;
  const label = CATEGORY_LABELS[category] || category;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: TOKENS.radius.sm,
      fontSize: 11, fontWeight: 500, fontFamily: TOKENS.fonts.body,
      color: color, backgroundColor: color + '1A',
      textTransform: 'capitalize'
    }}>
      {label}
    </span>
  );
}
