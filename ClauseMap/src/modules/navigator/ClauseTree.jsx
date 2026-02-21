import React, { useState, useCallback, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import { CATEGORY_COLORS } from '../shared/constants';
import RiskBadge from '../shared/RiskBadge';
import Icon from '../shared/Icon';

function ClauseRow({
  clause,
  allClauses,
  selectedClauseId,
  onSelectClause,
  expandedClauses,
  onToggleExpand,
  depth,
}) {
  const [hovered, setHovered] = useState(false);

  const isSelected = clause.id === selectedClauseId;
  const isExpanded = expandedClauses.has(clause.id);
  const hasChildren = clause.children && clause.children.length > 0;
  const categoryColor = CATEGORY_COLORS[clause.category] || CATEGORY_COLORS.general;

  const children = useMemo(() => {
    if (!hasChildren || !isExpanded) return [];
    return allClauses.filter((c) => c.parentId === clause.id);
  }, [allClauses, clause.id, hasChildren, isExpanded]);

  const handleRowClick = useCallback(() => {
    onSelectClause(clause.id);
  }, [onSelectClause, clause.id]);

  const handleToggleExpand = useCallback(
    (e) => {
      e.stopPropagation();
      onToggleExpand(clause.id);
    },
    [onToggleExpand, clause.id]
  );

  const showRisk = clause.riskLevel === 'medium' || clause.riskLevel === 'high';

  return (
    <>
      <div
        style={{
          padding: '12px 16px',
          paddingLeft: 16 + depth * 24,
          borderLeft: `4px solid ${isSelected ? TOKENS.colors.accent : categoryColor}`,
          backgroundColor: isSelected
            ? 'rgba(74,158,255,0.08)'
            : hovered
            ? TOKENS.colors.bgHover
            : 'transparent',
          cursor: 'pointer',
          transition: 'background-color 0.15s ease',
          borderBottom: `1px solid ${TOKENS.colors.border}`,
        }}
        onClick={handleRowClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Title row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Expand/collapse chevron */}
          {hasChildren ? (
            <div
              onClick={handleToggleExpand}
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 20,
                height: 20,
                flexShrink: 0,
                transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                transition: 'transform 0.2s ease',
              }}
            >
              <Icon name="chevron-right" size={14} style={{ color: TOKENS.colors.textMuted }} />
            </div>
          ) : (
            <div style={{ width: 20, flexShrink: 0 }} />
          )}

          {/* Number badge */}
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              backgroundColor: categoryColor + '33',
              color: categoryColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: TOKENS.fonts.body,
              flexShrink: 0,
            }}
          >
            {clause.number}
          </div>

          {/* Title */}
          <span
            style={{
              fontFamily: TOKENS.fonts.body,
              fontWeight: 500,
              fontSize: 14,
              color: TOKENS.colors.text,
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {clause.title}
          </span>

          {/* Risk badge */}
          {showRisk && <RiskBadge level={clause.riskLevel} />}
        </div>

        {/* Summary */}
        {clause.summary && (
          <div
            style={{
              marginTop: 4,
              marginLeft: 52,
              fontFamily: TOKENS.fonts.body,
              fontSize: 13,
              color: TOKENS.colors.textMuted,
              lineHeight: 1.4,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {clause.summary}
          </div>
        )}

        {/* Related clause chips */}
        {clause.relatedClauses && clause.relatedClauses.length > 0 && (
          <div
            style={{
              marginTop: 6,
              marginLeft: 52,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: TOKENS.colors.textDim,
                fontFamily: TOKENS.fonts.body,
                marginRight: 2,
              }}
            >
              Links to:
            </span>
            {clause.relatedClauses.map((relatedId) => {
              const related = allClauses.find((c) => c.id === relatedId);
              const num = related ? related.number : relatedId;
              return (
                <span
                  key={relatedId}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectClause(relatedId);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '1px 6px',
                    borderRadius: TOKENS.radius.sm,
                    backgroundColor: 'rgba(52,211,153,0.15)',
                    color: TOKENS.colors.relationship,
                    fontSize: 11,
                    fontWeight: 500,
                    fontFamily: TOKENS.fonts.body,
                    cursor: 'pointer',
                  }}
                >
                  {'\u00A7'}{num}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Render children when expanded */}
      {isExpanded &&
        children.map((child) => (
          <ClauseRow
            key={child.id}
            clause={child}
            allClauses={allClauses}
            selectedClauseId={selectedClauseId}
            onSelectClause={onSelectClause}
            expandedClauses={expandedClauses}
            onToggleExpand={onToggleExpand}
            depth={depth + 1}
          />
        ))}
    </>
  );
}

export default function ClauseTree({
  clauses,
  definitions,
  selectedClauseId,
  onSelectClause,
  expandedClauses,
  onToggleExpand,
}) {
  const topLevelClauses = useMemo(() => {
    if (!clauses) return [];
    return clauses.filter((c) => c.parentId === null);
  }, [clauses]);

  if (!clauses || clauses.length === 0) {
    return (
      <div
        style={{
          padding: 24,
          color: TOKENS.colors.textMuted,
          fontFamily: TOKENS.fonts.body,
          fontSize: 14,
          textAlign: 'center',
        }}
      >
        No clauses to display.
      </div>
    );
  }

  return (
    <div style={{ overflowY: 'auto', flex: 1 }}>
      {topLevelClauses.map((clause) => (
        <ClauseRow
          key={clause.id}
          clause={clause}
          allClauses={clauses}
          selectedClauseId={selectedClauseId}
          onSelectClause={onSelectClause}
          expandedClauses={expandedClauses}
          onToggleExpand={onToggleExpand}
          depth={0}
        />
      ))}
    </div>
  );
}
