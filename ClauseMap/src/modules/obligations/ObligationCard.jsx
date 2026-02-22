import React, { useState, useRef, useEffect, useCallback } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import HighlightedText from '../navigator/HighlightedText';

// Inject keyframes once
if (typeof document !== 'undefined' && !document.getElementById('obl-card-anim')) {
  const style = document.createElement('style');
  style.id = 'obl-card-anim';
  style.textContent = `
    @keyframes oblExit {
      0%   { opacity: 1; transform: translateX(0) scale(1); }
      100% { opacity: 0; transform: translateX(40px) scale(0.96); }
    }
    @keyframes oblEnter {
      0%   { opacity: 0; transform: translateY(-12px) scale(0.97); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
  `;
  document.head.appendChild(style);
}

const STRIPE_COLORS = {
  green: '#34D399',
  amber: '#FBBF24',
  red: '#F87171',
  gray: '#8B95A5',
};

const TYPE_ICONS = {
  payment: 'dollar',
  notice: 'mail',
  delivery: 'download',
  renewal: 'refresh',
  reporting: 'document',
  compliance: 'shield',
};

const PRIORITY_STYLES = {
  low: { color: '#34D399', bg: 'rgba(52,211,153,0.12)', border: 'rgba(52,211,153,0.25)' },
  medium: { color: '#FBBF24', bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)' },
  high: { color: '#F87171', bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)' },
  critical: { color: '#F87171', bg: 'rgba(248,113,113,0.2)', border: 'rgba(248,113,113,0.4)' },
};

function getStripeColor(obligation) {
  if (obligation.status === 'completed') return STRIPE_COLORS.gray;
  if (obligation.status === 'overdue' || (obligation.daysUntil !== null && obligation.daysUntil < 7)) return STRIPE_COLORS.red;
  if (obligation.status === 'due_soon' || (obligation.daysUntil !== null && obligation.daysUntil >= 7 && obligation.daysUntil <= 30)) return STRIPE_COLORS.amber;
  return STRIPE_COLORS.green;
}

function getCountdownColor(obligation) {
  if (obligation.daysUntil === null) return TOKENS.colors.textDim;
  if (obligation.daysUntil < 7) return STRIPE_COLORS.red;
  if (obligation.daysUntil <= 30) return STRIPE_COLORS.amber;
  return STRIPE_COLORS.green;
}

function formatClauseNumber(clauseId) {
  if (!clauseId) return '';
  const num = clauseId.replace(/^c/, '');
  return num;
}

export default function ObligationCard({ obligation, clauseTitle, definitions, onNavigateToClause, onMarkComplete, onSnooze }) {
  const stripeColor = getStripeColor(obligation);
  const countdownColor = getCountdownColor(obligation);
  const typeIcon = TYPE_ICONS[obligation.type] || 'file';
  const priorityStyle = PRIORITY_STYLES[obligation.priority] || PRIORITY_STYLES.medium;
  const isCompleted = obligation.status === 'completed';

  // Animation state
  const [anim, setAnim] = useState(null); // 'exiting' | 'entering' | null
  const prevStatusRef = useRef(obligation.status);

  // Detect status change after parent re-render → play enter animation
  useEffect(() => {
    if (prevStatusRef.current !== obligation.status) {
      prevStatusRef.current = obligation.status;
      setAnim('entering');
      const t = setTimeout(() => setAnim(null), 380);
      return () => clearTimeout(t);
    }
  }, [obligation.status]);

  const handleToggle = useCallback(() => {
    if (anim) return; // block double-click during animation
    setAnim('exiting');
    setTimeout(() => {
      onMarkComplete && onMarkComplete(obligation.id);
    }, 300);
  }, [anim, onMarkComplete, obligation.id]);

  const renderCountdown = () => {
    const { daysUntil, isRecurring, recurringSchedule } = obligation;

    const parts = [];

    if (daysUntil !== null && daysUntil !== undefined) {
      let text;
      let style = { color: countdownColor, fontSize: 13, fontFamily: TOKENS.fonts.body, fontWeight: 500 };

      if (daysUntil > 0) {
        text = `in ${daysUntil} days`;
      } else if (daysUntil === 0) {
        text = 'Due today';
        style.color = STRIPE_COLORS.red;
      } else {
        text = `${Math.abs(daysUntil)} days overdue`;
        style.color = STRIPE_COLORS.red;
        style.fontWeight = 700;
      }

      parts.push(
        <span key="countdown" style={style}>{text}</span>
      );
    } else if (!isRecurring) {
      parts.push(
        <span key="tbd" style={{ color: TOKENS.colors.textDim, fontSize: 13, fontFamily: TOKENS.fonts.body }}>
          Date TBD
        </span>
      );
    }

    if (isRecurring && recurringSchedule) {
      parts.push(
        <span
          key="recurring-countdown"
          style={{
            color: TOKENS.colors.accent,
            fontSize: 12,
            fontFamily: TOKENS.fonts.body,
            fontWeight: 500,
          }}
        >
          recurring {recurringSchedule.toLowerCase()}
        </span>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
        {parts}
      </div>
    );
  };

  const animStyle = anim === 'exiting'
    ? { animation: 'oblExit 0.3s ease forwards' }
    : anim === 'entering'
      ? { animation: 'oblEnter 0.35s ease forwards' }
      : {};

  return (
    <div
      style={{
        backgroundColor: TOKENS.colors.bgCard,
        border: `1px solid ${TOKENS.colors.border}`,
        borderRadius: TOKENS.radius.md,
        padding: 0,
        display: 'flex',
        flexDirection: 'row',
        overflow: 'hidden',
        ...animStyle,
      }}
    >
      {/* Left color stripe */}
      <div
        style={{
          width: 4,
          backgroundColor: stripeColor,
          borderRadius: `${TOKENS.radius.md} 0 0 ${TOKENS.radius.md}`,
          flexShrink: 0,
        }}
      />

      {/* Card content */}
      <div style={{ display: 'flex', flexDirection: 'row', flex: 1, padding: 16, gap: 12, alignItems: 'flex-start' }}>
        {/* Left section: type icon */}
        <div style={{ flexShrink: 0, paddingTop: 2 }}>
          <Icon name={typeIcon} size={20} style={{ color: TOKENS.colors.textDim }} />
        </div>

        {/* Middle section */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
          {/* Description */}
          <div
            style={{
              fontFamily: TOKENS.fonts.body,
              fontSize: 14,
              color: TOKENS.colors.text,
              lineHeight: 1.5,
              textDecoration: isCompleted ? 'line-through' : 'none',
              opacity: isCompleted ? 0.5 : 1,
            }}
          >
            <HighlightedText text={obligation.description} definitions={definitions} />
          </div>

          {/* Source clause link */}
          {obligation.clauseId && (
            <div
              onClick={() => onNavigateToClause && onNavigateToClause(obligation.clauseId)}
              style={{
                fontFamily: TOKENS.fonts.body,
                fontSize: 12,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0,
              }}
            >
              <span style={{ color: TOKENS.colors.textMuted }}>from </span>
              <span style={{ color: TOKENS.colors.accent }}>Clause {formatClauseNumber(obligation.clauseId)}</span>
              {clauseTitle && (
                <span style={{ color: TOKENS.colors.textMuted }}> &mdash; {clauseTitle}</span>
              )}
            </div>
          )}

          {/* Recurring badge */}
          {obligation.isRecurring && obligation.recurringSchedule && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                backgroundColor: TOKENS.colors.accentGlow,
                border: `1px solid ${TOKENS.colors.accentDim}`,
                borderRadius: TOKENS.radius.sm,
                padding: '2px 8px',
                alignSelf: 'flex-start',
              }}
            >
              <Icon name="refresh" size={12} style={{ color: TOKENS.colors.accent }} />
              <span
                style={{
                  fontFamily: TOKENS.fonts.body,
                  fontSize: 11,
                  fontWeight: 500,
                  color: TOKENS.colors.accent,
                }}
              >
                Recurring: {obligation.recurringSchedule.toLowerCase()}
              </span>
            </div>
          )}
        </div>

        {/* Right section */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, flexShrink: 0 }}>
          {/* Countdown badge */}
          {renderCountdown()}

          {/* Priority badge */}
          <span
            style={{
              fontFamily: TOKENS.fonts.body,
              fontSize: 11,
              fontWeight: obligation.priority === 'critical' ? 700 : 500,
              color: priorityStyle.color,
              backgroundColor: priorityStyle.bg,
              border: `1px solid ${priorityStyle.border}`,
              borderRadius: TOKENS.radius.sm,
              padding: '2px 8px',
              textTransform: 'capitalize',
            }}
          >
            {obligation.priority}
          </span>

          {/* Checkbox / complete toggle */}
          <div
            onClick={handleToggle}
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              border: isCompleted
                ? `2px solid ${STRIPE_COLORS.green}`
                : `2px solid ${TOKENS.colors.border}`,
              backgroundColor: isCompleted ? STRIPE_COLORS.green : 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              flexShrink: 0,
            }}
          >
            {isCompleted && (
              <Icon name="check" size={14} style={{ color: TOKENS.colors.bg }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
