import React, { useState, useMemo, useCallback } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import Spinner from '../shared/Spinner';
import { useLinkContext } from './LinkProvider';
import { LINK_TYPES, IMPORTANCE_LEVELS } from './linkConstants';
import LinkCard from './LinkCard';
import LinkWizard from './LinkWizard';

const TYPE_FILTERS = [
  { label: 'All', value: null },
  ...Object.entries(LINK_TYPES).map(([value, { label }]) => ({ label, value })),
];

const IMPORTANCE_FILTERS = [
  { label: 'All', value: null },
  ...Object.entries(IMPORTANCE_LEVELS).map(([value, { label }]) => ({ label, value })),
];

export default function LinkPanel({ contractId, contract }) {
  const {
    filteredLinks,
    suggestions,
    typeFilter,
    setTypeFilter,
    importanceFilter,
    setImportanceFilter,
    createLink,
    deleteLink,
    checkDuplicate,
    confirmSuggestion,
    rejectSuggestion,
    confirmedCount,
    suggestLinksForContract,
    isSuggesting,
  } = useLinkContext();

  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardSource, setWizardSource] = useState(null);

  const contractLinks = useMemo(() => filteredLinks(contractId), [filteredLinks, contractId]);

  const stats = useMemo(() => {
    const all = contractLinks;
    return {
      total: all.length,
      user: all.filter(l => l.source === 'user').length,
      ai: all.filter(l => l.source === 'ai-suggested').length,
    };
  }, [contractLinks]);

  const contractSuggestions = useMemo(() =>
    suggestions.filter(s => s.sourceContractId === contractId || s.targetContractId === contractId),
    [suggestions, contractId]
  );

  const handleOpenWizard = useCallback((clauseId, clauseTitle) => {
    setWizardSource({ clauseId, clauseTitle });
    setWizardOpen(true);
  }, []);

  const handleWizardSubmit = useCallback((linkData) => {
    createLink(linkData);
    setWizardOpen(false);
    setWizardSource(null);
  }, [createLink]);

  const handleSuggest = useCallback(() => {
    if (contract && contractId) {
      suggestLinksForContract(contract, contractId);
    }
  }, [contract, contractId, suggestLinksForContract]);

  const handleWizardCancel = useCallback(() => {
    setWizardOpen(false);
    setWizardSource(null);
  }, []);

  const clauses = contract?.clauses || [];

  // Pill renderer (matches ObligationPanel pattern)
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
    return (
      <button
        key={item.label}
        onClick={onClick}
        style={{
          ...(isActive ? activeStyle : inactiveStyle),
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

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Summary bar */}
      <div style={{
        display: 'flex', alignItems: 'center', padding: '12px 20px',
        borderBottom: `1px solid ${TOKENS.colors.border}`,
        fontFamily: TOKENS.fonts.body, fontSize: 14, flexShrink: 0, gap: 4,
      }}>
        <span>
          <span style={{ color: TOKENS.colors.accent, fontWeight: 600 }}>{stats.total}</span>
          <span style={{ color: TOKENS.colors.textMuted }}> links</span>
        </span>
        <span style={{ color: TOKENS.colors.textDim, margin: '0 8px' }}>&bull;</span>
        <span>
          <span style={{ color: TOKENS.colors.text, fontWeight: 600 }}>{stats.user}</span>
          <span style={{ color: TOKENS.colors.textMuted }}> manual</span>
        </span>
        <span style={{ color: TOKENS.colors.textDim, margin: '0 8px' }}>&bull;</span>
        <span>
          <span style={{ color: '#A78BFA', fontWeight: 600 }}>{stats.ai}</span>
          <span style={{ color: TOKENS.colors.textMuted }}> AI-sourced</span>
        </span>
        {contractSuggestions.length > 0 && (
          <>
            <span style={{ color: TOKENS.colors.textDim, margin: '0 8px' }}>&bull;</span>
            <span style={{
              color: TOKENS.colors.warning, fontWeight: 600, fontSize: 12,
            }}>
              {contractSuggestions.length} pending suggestions
            </span>
          </>
        )}
      </div>

      {/* Filter row */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 8,
        padding: '12px 20px',
        borderBottom: `1px solid ${TOKENS.colors.border}`,
        flexShrink: 0,
      }}>
        {TYPE_FILTERS.map(item =>
          renderPill(item, typeFilter === item.value, () => setTypeFilter(item.value))
        )}
        <div style={{
          width: 1, height: 24, backgroundColor: TOKENS.colors.border,
          alignSelf: 'center', margin: '0 4px',
        }} />
        {IMPORTANCE_FILTERS.map(item =>
          renderPill(item, importanceFilter === item.value, () => setImportanceFilter(item.value))
        )}
      </div>

      {/* Link list */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: 20,
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        {/* AI Suggestions section */}
        {contractSuggestions.length > 0 && (
          <div style={{ marginBottom: 8 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12,
            }}>
              <Icon name="bot" size={16} style={{ color: TOKENS.colors.accent }} />
              <span style={{
                fontSize: 13, fontWeight: 600, color: TOKENS.colors.accent,
                fontFamily: TOKENS.fonts.body,
              }}>
                AI Suggestions
              </span>
              <span style={{
                padding: '1px 8px', borderRadius: TOKENS.radius.sm,
                backgroundColor: TOKENS.colors.accentGlow,
                color: TOKENS.colors.accent, fontSize: 11, fontWeight: 600,
                fontFamily: TOKENS.fonts.body,
              }}>
                {contractSuggestions.length}
              </span>
            </div>
            {contractSuggestions.map(s => (
              <LinkCard
                key={s.id}
                link={s}
                currentContractId={contractId}
                isSuggestion
                onAccept={confirmSuggestion}
                onReject={rejectSuggestion}
              />
            ))}
          </div>
        )}

        {/* Confirmed links */}
        {contractLinks.length > 0 ? (
          contractLinks.map(link => (
            <LinkCard
              key={link.id}
              link={link}
              currentContractId={contractId}
              onDelete={deleteLink}
            />
          ))
        ) : (
          contractSuggestions.length === 0 && (
            <div style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: 12, padding: 40,
            }}>
              <Icon name="link" size={48} style={{ color: TOKENS.colors.textDim }} />
              <span style={{
                fontFamily: TOKENS.fonts.body, fontSize: 14,
                color: TOKENS.colors.textMuted, textAlign: 'center',
              }}>
                No clause links yet. Create your first link to connect related clauses.
              </span>
            </div>
          )
        )}
      </div>

      {/* Action bar */}
      <div style={{
        padding: '12px 20px',
        borderTop: `1px solid ${TOKENS.colors.border}`,
        flexShrink: 0,
        display: 'flex', justifyContent: 'center', gap: 10,
      }}>
        {clauses.length > 0 ? (
          <>
            <button
              onClick={() => handleOpenWizard(clauses[0]?.id, clauses[0]?.title || 'Clause 1')}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 24px',
                backgroundColor: TOKENS.colors.accent,
                color: '#fff',
                border: 'none',
                borderRadius: TOKENS.radius.sm,
                fontFamily: TOKENS.fonts.body,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'opacity 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.85'; }}
              onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
            >
              <Icon name="plus" size={14} />
              Create Link
            </button>
            {confirmedCount >= 3 && (
              <button
                onClick={handleSuggest}
                disabled={isSuggesting}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '10px 20px',
                  backgroundColor: 'transparent',
                  color: isSuggesting ? TOKENS.colors.textDim : TOKENS.colors.accent,
                  border: `1px solid ${isSuggesting ? TOKENS.colors.border : TOKENS.colors.accent}`,
                  borderRadius: TOKENS.radius.sm,
                  fontFamily: TOKENS.fonts.body,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: isSuggesting ? 'default' : 'pointer',
                  transition: 'all 0.15s',
                  opacity: isSuggesting ? 0.6 : 1,
                }}
              >
                {isSuggesting ? <Spinner size={14} /> : <Icon name="bot" size={14} />}
                {isSuggesting ? 'Analyzing...' : 'Get AI Suggestions'}
              </button>
            )}
          </>
        ) : (
          <span style={{
            fontFamily: TOKENS.fonts.body, fontSize: 11,
            color: TOKENS.colors.textDim,
          }}>
            Links require at least one parsed clause.
          </span>
        )}
      </div>

      {/* Wizard modal */}
      {wizardOpen && wizardSource && (
        <LinkWizard
          sourceContractId={contractId}
          sourceClauseId={wizardSource.clauseId}
          sourceClauseTitle={wizardSource.clauseTitle}
          onSubmit={handleWizardSubmit}
          onCancel={handleWizardCancel}
          checkDuplicate={checkDuplicate}
        />
      )}
    </div>
  );
}
