import React from 'react';
import Icon from '../shared/Icon';
import { TOKENS } from '../../tokens';
import { LEGAL_SOURCES } from './SourceRegistry';

export default function AgentPanel({ onClose }) {
  const architectureItems = [
    {
      icon: 'shield',
      color: TOKENS.colors.success,
      text: 'Contract text never leaves your session',
    },
    {
      icon: 'search',
      color: TOKENS.colors.accent,
      text: 'Only clause categories used as search queries',
    },
    {
      icon: 'flow',
      color: TOKENS.colors.definition,
      text: 'MCP protocol for agent orchestration',
    },
    {
      icon: 'check',
      color: TOKENS.colors.success,
      text: 'Whitelisted legal databases only',
    },
  ];

  return (
    <div
      style={{
        width: 440,
        height: '100%',
        backgroundColor: TOKENS.colors.bgElevated,
        borderLeft: `1px solid ${TOKENS.colors.border}`,
        overflowY: 'auto',
        padding: 28,
        position: 'relative',
        boxSizing: 'border-box',
        fontFamily: TOKENS.fonts.body,
      }}
    >
      {/* Close button */}
      <div
        onClick={onClose}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClose(); }}
        style={{
          position: 'absolute',
          top: 16,
          right: 16,
          cursor: 'pointer',
          color: TOKENS.colors.textMuted,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 32,
          height: 32,
          borderRadius: TOKENS.radius.sm,
          transition: 'all 0.15s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover;
          e.currentTarget.style.color = TOKENS.colors.text;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'transparent';
          e.currentTarget.style.color = TOKENS.colors.textMuted;
        }}
      >
        <Icon name="close" size={18} />
      </div>

      {/* Icon + Heading */}
      <div style={{ textAlign: 'center', marginBottom: 24, paddingTop: 8 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            backgroundColor: TOKENS.colors.warning + '1A',
            border: `1px solid ${TOKENS.colors.warning}4D`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto',
          }}
        >
          <Icon name="bot" size={40} style={{ color: TOKENS.colors.warning }} />
        </div>
        <h2
          style={{
            fontFamily: TOKENS.fonts.display,
            fontStyle: 'italic',
            fontSize: 24,
            fontWeight: 400,
            color: TOKENS.colors.text,
            marginTop: 16,
            marginBottom: 0,
          }}
        >
          Coming Soon
        </h2>
      </div>

      {/* Description */}
      <p
        style={{
          fontFamily: TOKENS.fonts.body,
          color: TOKENS.colors.textMuted,
          fontSize: 14,
          lineHeight: 1.6,
          margin: '0 0 28px 0',
        }}
      >
        AI agents will automatically research relevant legislation, case law, and
        regulatory requirements for your contract clauses using the Model Context
        Protocol.
      </p>

      {/* Architecture Preview card */}
      <div
        style={{
          backgroundColor: TOKENS.colors.bgCard,
          border: `1px solid ${TOKENS.colors.border}`,
          borderRadius: TOKENS.radius.lg,
          padding: 20,
          marginBottom: 28,
        }}
      >
        <div
          style={{
            fontFamily: TOKENS.fonts.mono,
            color: TOKENS.colors.textMuted,
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: 8,
          }}
        >
          Architecture Preview
        </div>
        {architectureItems.map((item, idx) => (
          <div
            key={item.icon + idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 0',
              borderBottom:
                idx < architectureItems.length - 1
                  ? `1px solid ${TOKENS.colors.border}`
                  : 'none',
            }}
          >
            <Icon
              name={item.icon}
              size={18}
              style={{ color: item.color, flexShrink: 0 }}
            />
            <span
              style={{
                fontFamily: TOKENS.fonts.body,
                fontSize: 13,
                color: TOKENS.colors.text,
                lineHeight: 1.4,
              }}
            >
              {item.text}
            </span>
          </div>
        ))}
      </div>

      {/* Allowed Sources */}
      <div style={{ marginBottom: 28 }}>
        <div
          style={{
            fontFamily: TOKENS.fonts.mono,
            color: TOKENS.colors.textMuted,
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: 12,
          }}
        >
          Allowed Sources
        </div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          {LEGAL_SOURCES.map((source) => (
            <span
              key={source.id}
              style={{
                backgroundColor: TOKENS.colors.bgCard,
                border: `1px solid ${TOKENS.colors.border}`,
                borderRadius: TOKENS.radius.sm,
                padding: '5px 10px',
                fontFamily: TOKENS.fonts.mono,
                fontSize: 12,
                color: TOKENS.colors.textDim,
                whiteSpace: 'nowrap',
              }}
            >
              {source.name}
            </span>
          ))}
        </div>
      </div>

      {/* Security notice footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: TOKENS.colors.textDim,
          fontSize: 12,
          fontFamily: TOKENS.fonts.body,
        }}
      >
        <Icon name="lock" size={14} style={{ color: TOKENS.colors.textDim }} />
        <span>Strict data isolation enforced</span>
      </div>
    </div>
  );
}
