import React, { useEffect, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import Spinner from '../shared/Spinner';
import { useObligationContext } from './ObligationProvider';
import { useAuthContext } from '../auth/AuthProvider';
import ObligationCard from './ObligationCard';

const TYPE_FILTERS = [
  { label: 'All', value: null },
  { label: 'Payment', value: 'payment' },
  { label: 'Notice', value: 'notice' },
  { label: 'Delivery', value: 'delivery' },
  { label: 'Renewal', value: 'renewal' },
  { label: 'Reporting', value: 'reporting' },
  { label: 'Compliance', value: 'compliance' },
];

const STATUS_FILTERS = [
  { label: 'All', value: null },
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Due Soon', value: 'due_soon' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Completed', value: 'completed' },
];

const STATUS_ORDER = { overdue: 0, due_soon: 1, upcoming: 2, completed: 3 };

function sortByUrgency(obligations) {
  return [...obligations].sort((a, b) => {
    const orderA = STATUS_ORDER[a.status] ?? 2;
    const orderB = STATUS_ORDER[b.status] ?? 2;

    if (orderA !== orderB) return orderA - orderB;

    // Within same status, sort by daysUntil
    const daysA = a.daysUntil ?? Infinity;
    const daysB = b.daysUntil ?? Infinity;

    // For overdue: most overdue first (most negative daysUntil)
    if (a.status === 'overdue') return daysA - daysB;

    // For due_soon and upcoming: fewest days first
    return daysA - daysB;
  });
}

function findClauseTitle(clauseId, clauses) {
  if (!clauses || !clauseId) return '';
  const clause = clauses.find(c => c.id === clauseId);
  return clause ? clause.title || '' : '';
}

export default function ObligationPanel({ contract, onNavigateToClause }) {
  const {
    obligations,
    isLoading,
    extractFromContract,
    activeTypeFilter,
    setActiveTypeFilter,
    activeStatusFilter,
    setActiveStatusFilter,
    filteredObligations,
    markComplete,
    snooze,
    stats,
  } = useObligationContext();

  const { sessionToken } = useAuthContext();

  // On first render, extract obligations if empty and not loading
  useEffect(() => {
    if (obligations.length === 0 && !isLoading && contract) {
      extractFromContract(contract, sessionToken);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sortedObligations = useMemo(
    () => sortByUrgency(filteredObligations),
    [filteredObligations]
  );

  // === Filter Pill ===
  const renderPill = (item, isActive, onClick) => {
    const activeStyle = {
      backgroundColor: TOKENS.colors.accentGlow,
      border: `1px solid ${TOKENS.colors.accent}`,
      color: TOKENS.colors.accent,
    };
    const inactiveStyle = {
      backgroundColor: TOKENS.colors.bgCard,
      border: `1px solid ${TOKENS.colors.border}`,
      color: TOKENS.colors.textMuted,
    };
    const style = isActive ? activeStyle : inactiveStyle;

    return (
      <button
        key={item.label}
        onClick={onClick}
        style={{
          ...style,
          fontFamily: TOKENS.fonts.body,
          fontSize: 12,
          fontWeight: 500,
          padding: '5px 12px',
          borderRadius: TOKENS.radius.sm,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'all 0.15s ease',
        }}
      >
        {item.label}
      </button>
    );
  };

  // === Loading State ===
  if (isLoading) {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
        }}
      >
        <Spinner size={32} />
        <span
          style={{
            fontFamily: TOKENS.fonts.body,
            fontSize: 14,
            color: TOKENS.colors.textMuted,
          }}
        >
          Extracting obligations...
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Summary bar */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          padding: '12px 20px',
          borderBottom: `1px solid ${TOKENS.colors.border}`,
          fontFamily: TOKENS.fonts.body,
          fontSize: 14,
          flexShrink: 0,
          gap: 4,
        }}
      >
        <span>
          <span style={{ color: '#34D399', fontWeight: 600 }}>{stats.upcoming}</span>
          <span style={{ color: TOKENS.colors.textMuted }}> upcoming</span>
        </span>
        <span style={{ color: TOKENS.colors.textDim, margin: '0 8px' }}>&bull;</span>
        <span>
          <span style={{ color: '#FBBF24', fontWeight: 600 }}>{stats.dueSoon}</span>
          <span style={{ color: TOKENS.colors.textMuted }}> due soon</span>
        </span>
        <span style={{ color: TOKENS.colors.textDim, margin: '0 8px' }}>&bull;</span>
        <span>
          <span style={{ color: '#F87171', fontWeight: 600 }}>{stats.overdue}</span>
          <span style={{ color: TOKENS.colors.textMuted }}> overdue</span>
        </span>
      </div>

      {/* Filter row */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 8,
          padding: '12px 20px',
          borderBottom: `1px solid ${TOKENS.colors.border}`,
          flexShrink: 0,
        }}
      >
        {/* Type filters */}
        {TYPE_FILTERS.map(item =>
          renderPill(
            item,
            activeTypeFilter === item.value,
            () => setActiveTypeFilter(item.value)
          )
        )}

        {/* Separator */}
        <div
          style={{
            width: 1,
            height: 24,
            backgroundColor: TOKENS.colors.border,
            alignSelf: 'center',
            margin: '0 4px',
          }}
        />

        {/* Status filters */}
        {STATUS_FILTERS.map(item =>
          renderPill(
            item,
            activeStatusFilter === item.value,
            () => setActiveStatusFilter(item.value)
          )
        )}
      </div>

      {/* Obligation list */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {sortedObligations.length > 0 ? (
          sortedObligations.map(obligation => (
            <ObligationCard
              key={obligation.id}
              obligation={obligation}
              clauseTitle={findClauseTitle(obligation.clauseId, contract.clauses)}
              onNavigateToClause={onNavigateToClause}
              onMarkComplete={markComplete}
              onSnooze={snooze}
            />
          ))
        ) : (
          /* Empty state */
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              padding: 40,
            }}
          >
            <Icon name="clock" size={48} style={{ color: TOKENS.colors.textDim }} />
            <span
              style={{
                fontFamily: TOKENS.fonts.body,
                fontSize: 14,
                color: TOKENS.colors.textMuted,
                textAlign: 'center',
              }}
            >
              No time-bound obligations detected in this contract
            </span>
          </div>
        )}
      </div>

      {/* Footer disclaimer */}
      <div
        style={{
          padding: '10px 20px',
          borderTop: `1px solid ${TOKENS.colors.border}`,
          textAlign: 'center',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontFamily: TOKENS.fonts.body,
            fontSize: 11,
            color: TOKENS.colors.textDim,
          }}
        >
          Obligation tracking is informational only. Verify all dates independently.
        </span>
      </div>
    </div>
  );
}
