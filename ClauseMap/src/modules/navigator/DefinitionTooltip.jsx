import React from 'react';
import { TOKENS } from '../../tokens';

export default function DefinitionTooltip({ term, definition, relatedTerms, position, onClose }) {
  if (!position) return null;

  const tooltipStyle = {
    position: 'fixed',
    left: position.x,
    top: position.y - 8,
    transform: 'translateX(-50%) translateY(-100%)',
    zIndex: 1000,
    maxWidth: 320,
    padding: '12px 16px',
    backgroundColor: TOKENS.colors.bgCard,
    border: `1px solid rgba(167, 139, 250, 0.4)`,
    borderRadius: TOKENS.radius.md,
    boxShadow: '0 0 20px rgba(167, 139, 250, 0.15)',
    pointerEvents: 'auto',
  };

  const labelStyle = {
    fontSize: 9,
    fontFamily: TOKENS.fonts.mono,
    color: TOKENS.colors.textDim,
    textTransform: 'uppercase',
    letterSpacing: '1.5px',
    marginBottom: 4,
  };

  const termStyle = {
    fontFamily: TOKENS.fonts.display,
    fontStyle: 'italic',
    color: TOKENS.colors.definition,
    fontSize: 16,
    marginBottom: 8,
    lineHeight: 1.3,
  };

  const definitionStyle = {
    fontFamily: TOKENS.fonts.body,
    color: TOKENS.colors.text,
    fontSize: 13,
    lineHeight: 1.5,
    marginBottom: relatedTerms && relatedTerms.length > 0 ? 10 : 0,
  };

  const relatedLabelStyle = {
    fontSize: 10,
    fontFamily: TOKENS.fonts.mono,
    color: TOKENS.colors.textDim,
    textTransform: 'uppercase',
    letterSpacing: '1px',
    marginBottom: 6,
  };

  const chipStyle = {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: 999,
    fontSize: 11,
    fontFamily: TOKENS.fonts.body,
    color: TOKENS.colors.definition,
    backgroundColor: 'rgba(167, 139, 250, 0.15)',
    marginRight: 4,
    marginBottom: 4,
  };

  return (
    <div style={tooltipStyle} onMouseLeave={onClose}>
      <div style={labelStyle}>DEFINED TERM</div>
      <div style={termStyle}>&ldquo;{term}&rdquo;</div>
      <div style={definitionStyle}>{definition}</div>
      {relatedTerms && relatedTerms.length > 0 && (
        <div>
          <div style={relatedLabelStyle}>Related:</div>
          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
            {relatedTerms.map((rt) => (
              <span key={rt} style={chipStyle}>
                {rt}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
