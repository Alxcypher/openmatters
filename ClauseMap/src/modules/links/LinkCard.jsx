import React, { useState } from 'react';
import { TOKENS } from '../../tokens';
import { LINK_TYPES, IMPORTANCE_LEVELS } from './linkConstants';
import { useContractContext } from '../contracts/ContractProvider';
import Icon from '../shared/Icon';

function resolveClauseInfo(contractId, clauseId, contracts) {
  const contract = contracts.find(c => c.id === contractId);
  if (!contract?.parsed?.clauses) return { contractTitle: 'Unknown', clauseNumber: '?', clauseTitle: 'Unknown' };
  const clause = contract.parsed.clauses.find(c => c.id === clauseId);
  return {
    contractTitle: contract.parsed?.title || contract.title || 'Unknown',
    clauseNumber: clause?.number || '?',
    clauseTitle: clause?.title || 'Deleted clause',
  };
}

export default function LinkCard({ link, currentContractId, onDelete, onAccept, onReject, isSuggestion }) {
  const [hovered, setHovered] = useState(false);
  const { contracts } = useContractContext();

  const typeInfo = LINK_TYPES[link.type] || { label: link.type, color: TOKENS.colors.textMuted };
  const importanceInfo = IMPORTANCE_LEVELS[link.importance] || IMPORTANCE_LEVELS.medium;

  // Determine which side is "the other" relative to current contract
  const isSource = link.sourceContractId === currentContractId;
  const otherContractId = isSource ? link.targetContractId : link.sourceContractId;
  const otherClauseId = isSource ? link.targetClauseId : link.sourceClauseId;
  const sourceInfo = resolveClauseInfo(link.sourceContractId, link.sourceClauseId, contracts);
  const targetInfo = resolveClauseInfo(link.targetContractId, link.targetClauseId, contracts);
  const isCrossContract = link.sourceContractId !== link.targetContractId;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: hovered ? TOKENS.colors.bgHover : TOKENS.colors.bgCard,
        border: `1px solid ${TOKENS.colors.border}`,
        borderLeft: `3px solid ${typeInfo.color}`,
        borderRadius: TOKENS.radius.md,
        padding: '12px 16px',
        transition: 'background-color 0.15s',
        opacity: isSuggestion ? 0.85 : 1,
      }}
    >
      {/* Top row: type badge + importance dot + actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          padding: '2px 8px',
          borderRadius: TOKENS.radius.sm,
          fontSize: 11,
          fontWeight: 600,
          fontFamily: TOKENS.fonts.body,
          color: typeInfo.color,
          backgroundColor: typeInfo.color + '1A',
          textTransform: 'uppercase',
          letterSpacing: '0.3px',
        }}>
          {typeInfo.label}
        </span>
        <div style={{
          width: 8, height: 8, borderRadius: '50%',
          backgroundColor: importanceInfo.color,
        }} title={`Importance: ${importanceInfo.label}`} />
        {isSuggestion && (
          <span style={{
            fontSize: 10, fontWeight: 600, color: TOKENS.colors.accent,
            fontFamily: TOKENS.fonts.body, marginLeft: 'auto',
          }}>
            AI Suggested
          </span>
        )}
        {link.source === 'ai-suggested' && !isSuggestion && (
          <span style={{
            fontSize: 10, color: TOKENS.colors.textDim,
            fontFamily: TOKENS.fonts.body, marginLeft: 'auto',
          }}>
            via AI
          </span>
        )}

        {/* Actions */}
        <div style={{ marginLeft: isSuggestion || link.source === 'ai-suggested' ? 0 : 'auto', display: 'flex', gap: 4 }}>
          {isSuggestion && onAccept && (
            <button onClick={() => onAccept(link)} style={{
              padding: '3px 8px', backgroundColor: 'rgba(52,211,153,0.15)',
              border: '1px solid rgba(52,211,153,0.3)', borderRadius: TOKENS.radius.sm,
              color: TOKENS.colors.success, fontSize: 11, fontWeight: 600,
              fontFamily: TOKENS.fonts.body, cursor: 'pointer',
            }}>
              Accept
            </button>
          )}
          {isSuggestion && onReject && (
            <button onClick={() => onReject(link.id)} style={{
              padding: '3px 8px', backgroundColor: 'rgba(248,113,113,0.15)',
              border: '1px solid rgba(248,113,113,0.3)', borderRadius: TOKENS.radius.sm,
              color: TOKENS.colors.danger, fontSize: 11, fontWeight: 600,
              fontFamily: TOKENS.fonts.body, cursor: 'pointer',
            }}>
              Reject
            </button>
          )}
          {!isSuggestion && onDelete && (
            <div
              onClick={() => onDelete(link.id)}
              style={{
                cursor: 'pointer', color: TOKENS.colors.textDim,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: 24, height: 24, borderRadius: TOKENS.radius.sm,
                transition: 'color 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.color = TOKENS.colors.danger; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = TOKENS.colors.textDim; }}
            >
              <Icon name="close" size={14} />
            </div>
          )}
        </div>
      </div>

      {/* Source → Target */}
      <div style={{
        fontSize: 13, fontFamily: TOKENS.fonts.body, color: TOKENS.colors.text,
        display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
      }}>
        <span style={{ fontWeight: 600 }}>{sourceInfo.clauseNumber}</span>
        <span style={{ color: TOKENS.colors.textDim }}>{sourceInfo.clauseTitle}</span>
        <Icon name="arrow-right" size={12} style={{ color: typeInfo.color }} />
        <span style={{ fontWeight: 600 }}>{targetInfo.clauseNumber}</span>
        <span style={{ color: TOKENS.colors.textDim }}>{targetInfo.clauseTitle}</span>
      </div>

      {/* Cross-contract indicator */}
      {isCrossContract && (
        <div style={{
          fontSize: 11, color: TOKENS.colors.textDim, marginTop: 4,
          fontFamily: TOKENS.fonts.body,
        }}>
          Cross-contract: {isSource ? targetInfo.contractTitle : sourceInfo.contractTitle}
        </div>
      )}

      {/* Reason */}
      {link.reason && (
        <div style={{
          fontSize: 12, color: TOKENS.colors.textMuted, marginTop: 6,
          lineHeight: 1.4, fontFamily: TOKENS.fonts.body,
        }}>
          {link.reason}
        </div>
      )}

      {/* Confidence for suggestions */}
      {isSuggestion && link.confidence != null && (
        <div style={{
          fontSize: 11, color: TOKENS.colors.textDim, marginTop: 4,
          fontFamily: TOKENS.fonts.mono,
        }}>
          Confidence: {Math.round(link.confidence * 100)}%
        </div>
      )}
    </div>
  );
}
