import React, { useEffect, useState, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import { CATEGORY_COLORS } from '../shared/constants';
import HighlightedText from './HighlightedText';
import CategoryChip from '../shared/CategoryChip';
import RiskBadge from '../shared/RiskBadge';
import Icon from '../shared/Icon';

// Inject slide-in keyframes once (following the Spinner pattern)
let injected = false;
function injectKeyframes() {
  if (injected) return;
  const style = document.createElement('style');
  style.textContent = `
    @keyframes clausedetail-slidein {
      from { transform: translateX(20px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
  document.head.appendChild(style);
  injected = true;
}

export default function ClauseDetail({
  clause,
  allClauses,
  definitions,
  keyDates,
  onSelectClause,
  onClose,
}) {
  injectKeyframes();

  const [animKey, setAnimKey] = useState(clause ? clause.id : null);

  // Re-trigger animation when selected clause changes
  useEffect(() => {
    if (clause) {
      setAnimKey(clause.id);
    }
  }, [clause]);

  const showRisk = clause && (clause.riskLevel === 'medium' || clause.riskLevel === 'high');
  const categoryColor = clause
    ? CATEGORY_COLORS[clause.category] || CATEGORY_COLORS.general
    : CATEGORY_COLORS.general;

  // Find related clause objects
  const relatedClauseObjects = useMemo(() => {
    if (!clause || !clause.relatedClauses || !allClauses) return [];
    return clause.relatedClauses
      .map((id) => allClauses.find((c) => c.id === id))
      .filter(Boolean);
  }, [clause, allClauses]);

  // Filter key dates relevant to this clause (show all if provided)
  const relevantDates = useMemo(() => {
    if (!keyDates || keyDates.length === 0) return [];
    return keyDates;
  }, [keyDates]);

  if (!clause) return null;

  return (
    <div
      key={animKey}
      style={{
        width: 480,
        minWidth: 480,
        backgroundColor: TOKENS.colors.bgElevated,
        borderLeft: `1px solid ${TOKENS.colors.border}`,
        height: '100%',
        overflowY: 'auto',
        padding: 24,
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        animation: 'clausedetail-slidein 0.3s ease-out both',
        fontFamily: TOKENS.fonts.body,
      }}
    >
      {/* ===== Section 1: Header ===== */}
      <div style={{ marginBottom: 20 }}>
        {/* Close button */}
        <div
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            cursor: 'pointer',
            color: TOKENS.colors.textMuted,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 28,
            height: 28,
            borderRadius: TOKENS.radius.sm,
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          <Icon name="close" size={18} />
        </div>

        {/* Clause number + category chip + risk badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', paddingRight: 32 }}>
          <span
            style={{
              color: TOKENS.colors.accent,
              fontWeight: 600,
              fontSize: 14,
              fontFamily: TOKENS.fonts.body,
            }}
          >
            Clause {clause.number}
          </span>
          <CategoryChip category={clause.category} />
          {showRisk && <RiskBadge level={clause.riskLevel} />}
        </div>

        {/* Title */}
        <h2
          style={{
            fontFamily: TOKENS.fonts.display,
            fontStyle: 'italic',
            fontSize: 20,
            fontWeight: 400,
            color: TOKENS.colors.text,
            margin: '8px 0 0 0',
            lineHeight: 1.3,
          }}
        >
          {clause.title}
        </h2>
      </div>

      {/* ===== Section 2: Plain English Card ===== */}
      {clause.summary && (
        <div
          style={{
            background: 'rgba(74,158,255,0.08)',
            border: '1px solid rgba(74,158,255,0.2)',
            borderRadius: TOKENS.radius.md,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <Icon name="eye" size={16} style={{ color: TOKENS.colors.accent }} />
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: TOKENS.colors.accent,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Plain English
            </span>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: 15,
              lineHeight: 1.6,
              color: TOKENS.colors.text,
            }}
          >
            {clause.summary}
          </p>
        </div>
      )}

      {/* ===== Section 3: Full Clause Text ===== */}
      {clause.content && (
        <div
          style={{
            backgroundColor: TOKENS.colors.bgCard,
            border: `1px solid ${TOKENS.colors.border}`,
            borderRadius: TOKENS.radius.md,
            padding: 16,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: TOKENS.colors.textMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: 10,
            }}
          >
            Full Clause Text
          </div>
          <div
            style={{
              fontSize: 14,
              lineHeight: 1.7,
              color: TOKENS.colors.text,
            }}
          >
            <HighlightedText text={clause.content} definitions={definitions} />
          </div>
        </div>
      )}

      {/* ===== Section 4: Related Clauses ===== */}
      {relatedClauseObjects.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: TOKENS.colors.textMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: 10,
            }}
          >
            Related Clauses
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {relatedClauseObjects.map((related) => {
              const reason =
                clause.relationshipReasons && clause.relationshipReasons[related.id]
                  ? clause.relationshipReasons[related.id]
                  : null;
              return (
                <RelatedClauseCard
                  key={related.id}
                  related={related}
                  reason={reason}
                  onSelectClause={onSelectClause}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ===== Section 5: Key Dates ===== */}
      {relevantDates.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: TOKENS.colors.textMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: 10,
            }}
          >
            Key Dates
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {relevantDates.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                <Icon
                  name="calendar"
                  size={16}
                  style={{ color: TOKENS.colors.accent, marginTop: 2, flexShrink: 0 }}
                />
                <div>
                  <div
                    style={{
                      color: TOKENS.colors.accent,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {item.date}
                  </div>
                  <div
                    style={{
                      color: TOKENS.colors.textMuted,
                      fontSize: 13,
                      lineHeight: 1.4,
                      marginTop: 2,
                    }}
                  >
                    {item.description}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===== Section 6: Footer Disclaimer ===== */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: 24,
          textAlign: 'center',
          color: TOKENS.colors.textDim,
          fontSize: 11,
          lineHeight: 1.4,
          fontFamily: TOKENS.fonts.body,
        }}
      >
        This is not legal advice. Consult a qualified professional.
      </div>
    </div>
  );
}

/** Small related-clause card sub-component */
function RelatedClauseCard({ related, reason, onSelectClause }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={() => onSelectClause(related.id)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: hovered ? TOKENS.colors.bgHover : TOKENS.colors.bgCard,
        border: `1px solid ${TOKENS.colors.border}`,
        borderRadius: TOKENS.radius.md,
        padding: '10px 14px',
        cursor: 'pointer',
        transition: 'background-color 0.15s ease',
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: TOKENS.colors.text,
          marginBottom: reason ? 4 : 0,
          fontFamily: TOKENS.fonts.body,
        }}
      >
        {'\u00A7'}{related.number} {related.title}
      </div>
      {reason && (
        <div
          style={{
            fontSize: 12,
            color: TOKENS.colors.textMuted,
            lineHeight: 1.4,
            fontFamily: TOKENS.fonts.body,
          }}
        >
          {reason}
        </div>
      )}
    </div>
  );
}
