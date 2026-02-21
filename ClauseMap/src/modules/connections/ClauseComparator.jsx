import React from 'react';
import { TOKENS } from '../../tokens';
import HighlightedText from '../navigator/HighlightedText';

function severityColorMap(severity) {
  switch (severity) {
    case 'conflict': return TOKENS.colors.danger;
    case 'warning': return TOKENS.colors.warning;
    case 'info':
    default: return TOKENS.colors.accent;
  }
}

function findClause(contract, clauseId) {
  if (!contract?.clauses || !clauseId) return null;
  return contract.clauses.find(c => c.id === clauseId) || null;
}

export default function ClauseComparator({ conflict, contractA, contractB, definitions }) {
  if (!conflict) return null;

  const sevColor = severityColorMap(conflict.severity);
  const clauseA = findClause(contractA?.parsed, conflict.contractA_clauseId);
  const clauseB = findClause(contractB?.parsed, conflict.contractB_clauseId);

  const styles = {
    container: {
      background: TOKENS.colors.bgCard,
      border: `1px solid ${TOKENS.colors.border}`,
      borderRadius: TOKENS.radius.md,
      padding: '24px',
      fontFamily: TOKENS.fonts.body,
    },
    headerRow: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      marginBottom: '12px',
    },
    severityBadge: {
      display: 'inline-block',
      padding: '3px 12px',
      borderRadius: '999px',
      fontSize: '12px',
      fontWeight: 600,
      color: '#fff',
      backgroundColor: sevColor,
      textTransform: 'capitalize',
    },
    categoryLabel: {
      fontSize: '13px',
      color: TOKENS.colors.textMuted,
      textTransform: 'capitalize',
    },
    description: {
      fontSize: '14px',
      color: TOKENS.colors.text,
      lineHeight: 1.6,
      marginBottom: '20px',
    },
    paneRow: {
      display: 'flex',
      gap: '24px',
    },
    pane: (isLeft) => ({
      flex: 1,
      borderRight: isLeft ? `1px solid ${TOKENS.colors.border}` : 'none',
      paddingRight: isLeft ? '24px' : '0',
    }),
    paneHeader: {
      fontSize: '12px',
      color: TOKENS.colors.textMuted,
      marginBottom: '8px',
    },
    clauseTitle: {
      fontSize: '14px',
      fontWeight: 700,
      color: TOKENS.colors.text,
      marginBottom: '8px',
    },
    clauseContent: {
      fontSize: '14px',
      color: TOKENS.colors.text,
      lineHeight: 1.6,
    },
    noClause: {
      fontSize: '13px',
      color: TOKENS.colors.textDim,
      fontStyle: 'italic',
    },
    footer: {
      marginTop: '20px',
      paddingTop: '12px',
      borderTop: `1px solid ${TOKENS.colors.border}`,
      fontSize: '12px',
      color: TOKENS.colors.textDim,
    },
  };

  const renderPane = (contract, clause, isLeft) => (
    <div style={styles.pane(isLeft)}>
      <div style={styles.paneHeader}>
        {contract?.title || (isLeft ? 'Contract A' : 'Contract B')}
      </div>
      {clause ? (
        <>
          <div style={styles.clauseTitle}>
            {clause.number ? `${clause.number}. ` : ''}{clause.title || 'Untitled Clause'}
          </div>
          <div style={styles.clauseContent}>
            <HighlightedText text={clause.content || ''} definitions={definitions || []} />
          </div>
        </>
      ) : (
        <div style={styles.noClause}>Clause not found</div>
      )}
    </div>
  );

  return (
    <div style={styles.container}>
      {/* Header row */}
      <div style={styles.headerRow}>
        <span style={styles.severityBadge}>{conflict.severity}</span>
        {conflict.category && (
          <span style={styles.categoryLabel}>{conflict.category}</span>
        )}
      </div>

      {/* Conflict description */}
      <div style={styles.description}>{conflict.description}</div>

      {/* Side-by-side panes */}
      <div style={styles.paneRow}>
        {renderPane(contractA, clauseA, true)}
        {renderPane(contractB, clauseB, false)}
      </div>

      {/* Footer */}
      <div style={styles.footer}>
        Conflict detection is informational. Have a lawyer review any identified issues.
      </div>
    </div>
  );
}
