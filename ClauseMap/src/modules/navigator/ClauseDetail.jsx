import React, { useEffect, useState, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import { CATEGORY_COLORS } from '../shared/constants';
import HighlightedText from './HighlightedText';
import CategoryChip from '../shared/CategoryChip';
import RiskBadge from '../shared/RiskBadge';
import Icon from '../shared/Icon';
import { useLinkContext } from '../links/LinkProvider';
import { LINK_TYPES } from '../links/linkConstants';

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
  contractId,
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

  // Collect all definitions for the definitions clause, or definitions
  // whose terms appear in this clause's content
  const clauseDefinitions = useMemo(() => {
    if (!definitions || definitions.length === 0 || !clause) return [];
    const isDefClause = clause.category === 'definitions';
    if (isDefClause) {
      // Show ALL definitions from the entire contract
      return [...definitions].sort((a, b) => a.term.localeCompare(b.term));
    }
    // For other clauses, show definitions whose terms appear in the content
    if (!clause.content) return [];
    const contentLower = clause.content.toLowerCase();
    return definitions
      .filter((d) => contentLower.includes(d.term.toLowerCase()))
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [definitions, clause]);

  // User-created links for this clause
  const linkCtx = useLinkContext();
  const userLinks = useMemo(() => {
    if (!clause || !contractId || !linkCtx) return [];
    return linkCtx.getClauseLinks(clause.id, contractId);
  }, [clause, contractId, linkCtx]);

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
          <div
            style={{
              margin: 0,
              fontSize: 15,
              lineHeight: 1.6,
              color: TOKENS.colors.text,
            }}
          >
            <HighlightedText text={clause.summary} definitions={definitions} />
          </div>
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
          {clause.category === 'definitions' && clauseDefinitions.length > 0 ? (
            <div style={{ fontSize: 14, lineHeight: 1.7, color: TOKENS.colors.text }}>
              <p style={{ margin: '0 0 12px 0' }}>
                In this Agreement, the following terms shall have the meanings set forth below:
              </p>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  listStyleType: 'disc',
                }}
              >
                {clauseDefinitions.map((def) => (
                  <li key={def.term} style={{ paddingLeft: 4 }}>
                    <span
                      style={{
                        fontFamily: TOKENS.fonts.display,
                        fontStyle: 'italic',
                        fontWeight: 400,
                        color: TOKENS.colors.definition,
                      }}
                    >
                      {def.term}
                    </span>
                    <span style={{ color: TOKENS.colors.textMuted }}> &mdash; </span>
                    <span><HighlightedText text={def.definition} definitions={definitions} /></span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div
              style={{
                fontSize: 14,
                lineHeight: 1.7,
                color: TOKENS.colors.text,
              }}
            >
              <HighlightedText text={clause.content} definitions={definitions} />
            </div>
          )}
        </div>
      )}

      {/* ===== Section 3b: Defined Terms used in this clause ===== */}
      {clause.category !== 'definitions' && clauseDefinitions.length > 0 && (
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
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
            }}
          >
            <Icon name="book" size={14} style={{ color: TOKENS.colors.definition }} />
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: TOKENS.colors.textMuted,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Defined Terms in this Clause
            </span>
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              listStyleType: 'disc',
              fontSize: 13,
              lineHeight: 1.6,
              color: TOKENS.colors.text,
            }}
          >
            {clauseDefinitions.map((def) => (
              <li key={def.term} style={{ paddingLeft: 4 }}>
                <span
                  style={{
                    fontFamily: TOKENS.fonts.display,
                    fontStyle: 'italic',
                    fontWeight: 400,
                    color: TOKENS.colors.definition,
                  }}
                >
                  {def.term}
                </span>
                <span style={{ color: TOKENS.colors.textMuted }}> &mdash; </span>
                <span><HighlightedText text={def.definition} definitions={definitions} /></span>
              </li>
            ))}
          </ul>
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
                  definitions={definitions}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ===== Section 4b: User Links ===== */}
      {userLinks.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              marginBottom: 10,
            }}
          >
            <Icon name="link" size={14} style={{ color: TOKENS.colors.accent }} />
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: TOKENS.colors.textMuted,
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              User Links
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {userLinks.map((link) => {
              const typeInfo = LINK_TYPES[link.type] || { label: link.type, color: TOKENS.colors.textMuted };
              const isSource = link.sourceClauseId === clause.id && link.sourceContractId === contractId;
              const otherClauseId = isSource ? link.targetClauseId : link.sourceClauseId;
              const otherClause = allClauses?.find(c => c.id === otherClauseId);
              const isCross = link.sourceContractId !== link.targetContractId;
              return (
                <div
                  key={link.id}
                  onClick={() => !isCross && otherClause && onSelectClause(otherClauseId)}
                  style={{
                    backgroundColor: TOKENS.colors.bgCard,
                    border: `1px solid ${TOKENS.colors.border}`,
                    borderLeft: `3px solid ${typeInfo.color}`,
                    borderRadius: TOKENS.radius.md,
                    padding: '10px 14px',
                    cursor: isCross ? 'default' : 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => { if (!isCross) e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = TOKENS.colors.bgCard; }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: link.reason ? 4 : 0 }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600, color: typeInfo.color,
                      fontFamily: TOKENS.fonts.body, textTransform: 'uppercase',
                    }}>
                      {typeInfo.label}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: TOKENS.colors.text, fontFamily: TOKENS.fonts.body }}>
                      {otherClause ? `Clause ${otherClause.number} — ${otherClause.title}` : `Clause ${otherClauseId}`}
                    </span>
                    {isCross && (
                      <span style={{ fontSize: 10, color: TOKENS.colors.textDim, fontFamily: TOKENS.fonts.body }}>
                        (cross-contract)
                      </span>
                    )}
                  </div>
                  {link.reason && (
                    <div style={{
                      fontSize: 12, color: TOKENS.colors.textMuted,
                      lineHeight: 1.4, fontFamily: TOKENS.fonts.body,
                    }}>
                      {link.reason}
                    </div>
                  )}
                </div>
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
function RelatedClauseCard({ related, reason, onSelectClause, definitions }) {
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
        Clause {related.number} — {related.title}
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
          <HighlightedText text={reason} definitions={definitions} />
        </div>
      )}
    </div>
  );
}
