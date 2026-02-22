import React, { useState, useMemo, useCallback } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import { useContractContext } from '../contracts/ContractProvider';
import { LINK_TYPE_OPTIONS, IMPORTANCE_OPTIONS, LINK_TYPES } from './linkConstants';

export default function LinkWizard({ contractId, contract, onSubmit, onCancel, checkDuplicate }) {
  const { contracts } = useContractContext();
  const [step, setStep] = useState(1);
  const [sourceClause, setSourceClause] = useState(null);
  const [targetContractId, setTargetContractId] = useState(contractId);
  const [targetClause, setTargetClause] = useState(null);
  const [linkType, setLinkType] = useState('depends_on');
  const [reason, setReason] = useState('');
  const [importance, setImportance] = useState('medium');
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [search, setSearch] = useState('');

  // All contracts with parsed clauses (for cross-contract target selection)
  const contractOptions = useMemo(() =>
    contracts.filter(c => c.parsed?.clauses?.length > 0),
    [contracts]
  );

  const targetContract = useMemo(() =>
    contractOptions.find(c => c.id === targetContractId),
    [contractOptions, targetContractId]
  );

  // Source clauses from the current contract
  const sourceClauses = useMemo(() => {
    if (!contract?.clauses) return [];
    if (!search.trim()) return contract.clauses;
    const q = search.toLowerCase();
    return contract.clauses.filter(c =>
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.number && c.number.toLowerCase().includes(q))
    );
  }, [contract, search]);

  // Target clauses, excluding the selected source if same contract
  const targetClauses = useMemo(() => {
    if (!targetContract?.parsed?.clauses) return [];
    const all = targetContract.parsed.clauses;
    const filtered = targetContractId === contractId && sourceClause
      ? all.filter(c => c.id !== sourceClause.id)
      : all;
    if (!search.trim()) return filtered;
    const q = search.toLowerCase();
    return filtered.filter(c =>
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.number && c.number.toLowerCase().includes(q))
    );
  }, [targetContract, targetContractId, contractId, sourceClause, search]);

  const handleSourceSelect = useCallback((clause) => {
    setSourceClause(clause);
    // If target is same clause, clear it
    if (targetClause && targetContractId === contractId && targetClause.id === clause.id) {
      setTargetClause(null);
    }
    setDuplicateWarning(false);
    setSearch('');
  }, [targetClause, targetContractId, contractId]);

  const handleTargetSelect = useCallback((clause) => {
    setTargetClause(clause);
    setDuplicateWarning(false);
    setSearch('');
  }, []);

  const handleStep1Next = useCallback(() => {
    if (!sourceClause || !targetClause) return;
    if (checkDuplicate && checkDuplicate(contractId, sourceClause.id, targetContractId, targetClause.id)) {
      setDuplicateWarning(true);
      return;
    }
    setStep(2);
  }, [sourceClause, targetClause, contractId, targetContractId, checkDuplicate]);

  const handleReasonConfirm = useCallback(() => {
    setStep(3);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!sourceClause || !targetClause) return;
    onSubmit({
      sourceContractId: contractId,
      sourceClauseId: sourceClause.id,
      targetContractId,
      targetClauseId: targetClause.id,
      type: linkType,
      reason: reason.trim(),
      importance,
    });
  }, [sourceClause, targetClause, contractId, targetContractId, linkType, reason, importance, onSubmit]);

  const overlayStyle = {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  };

  const modalStyle = {
    backgroundColor: TOKENS.colors.bgElevated,
    border: `1px solid ${TOKENS.colors.border}`,
    borderRadius: TOKENS.radius.lg,
    padding: 24,
    width: 520,
    maxWidth: '90vw',
    maxHeight: '85vh',
    overflowY: 'auto',
    boxShadow: TOKENS.shadow.lg,
  };

  const headerStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  };

  const titleStyle = {
    fontFamily: TOKENS.fonts.display,
    fontStyle: 'italic',
    fontSize: 20,
    fontWeight: 400,
    color: TOKENS.colors.text,
    margin: 0,
  };

  const stepIndicatorStyle = {
    display: 'flex',
    gap: 8,
    marginBottom: 20,
  };

  const renderStepDot = (n) => (
    <div key={n} style={{
      width: 8, height: 8, borderRadius: '50%',
      backgroundColor: step >= n ? TOKENS.colors.accent : TOKENS.colors.border,
      transition: 'background-color 0.2s',
    }} />
  );

  const buttonStyle = (primary, disabled) => ({
    padding: '8px 20px',
    backgroundColor: primary ? TOKENS.colors.accent : 'transparent',
    color: primary ? '#fff' : TOKENS.colors.textMuted,
    border: primary ? 'none' : `1px solid ${TOKENS.colors.border}`,
    borderRadius: TOKENS.radius.sm,
    fontFamily: TOKENS.fonts.body,
    fontSize: 13,
    fontWeight: 600,
    cursor: disabled ? 'default' : 'pointer',
    transition: 'opacity 0.15s',
    opacity: disabled ? 0.4 : 1,
  });

  const sectionLabelStyle = {
    fontSize: 11,
    fontWeight: 600,
    color: TOKENS.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: 6,
    fontFamily: TOKENS.fonts.body,
  };

  // Compact clause chip for showing a selected clause
  const renderSelectedChip = (clause, onClear) => (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '8px 12px',
      backgroundColor: TOKENS.colors.accentGlow,
      border: `1px solid ${TOKENS.colors.accent}`,
      borderRadius: TOKENS.radius.sm,
    }}>
      <span style={{
        fontSize: 13, fontWeight: 600, color: TOKENS.colors.accent,
        fontFamily: TOKENS.fonts.body, flex: 1,
      }}>
        {clause.number} &mdash; {clause.title}
      </span>
      <div
        onClick={onClear}
        style={{ cursor: 'pointer', color: TOKENS.colors.accent, display: 'flex' }}
      >
        <Icon name="close" size={14} />
      </div>
    </div>
  );

  // Scrollable clause list
  const renderClauseList = (clauses, onSelect, selectedId) => (
    <div style={{
      maxHeight: 180,
      overflowY: 'auto',
      border: `1px solid ${TOKENS.colors.border}`,
      borderRadius: TOKENS.radius.sm,
    }}>
      {clauses.length === 0 ? (
        <div style={{
          padding: 16, textAlign: 'center',
          color: TOKENS.colors.textDim, fontSize: 13, fontFamily: TOKENS.fonts.body,
        }}>
          No clauses found
        </div>
      ) : (
        clauses.map(c => (
          <div
            key={c.id}
            onClick={() => onSelect(c)}
            style={{
              padding: '8px 14px',
              cursor: 'pointer',
              borderBottom: `1px solid ${TOKENS.colors.border}`,
              backgroundColor: c.id === selectedId ? TOKENS.colors.accentGlow : 'transparent',
              transition: 'background-color 0.15s',
            }}
            onMouseEnter={(e) => { if (c.id !== selectedId) e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover; }}
            onMouseLeave={(e) => { if (c.id !== selectedId) e.currentTarget.style.backgroundColor = c.id === selectedId ? TOKENS.colors.accentGlow : 'transparent'; }}
          >
            <div style={{
              fontSize: 13, fontWeight: 600,
              color: c.id === selectedId ? TOKENS.colors.accent : TOKENS.colors.text,
              fontFamily: TOKENS.fonts.body,
            }}>
              {c.number} &mdash; {c.title}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div style={overlayStyle} onClick={onCancel}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={headerStyle}>
          <h2 style={titleStyle}>Create Link</h2>
          <div onClick={onCancel} style={{ cursor: 'pointer', color: TOKENS.colors.textMuted }}>
            <Icon name="close" size={18} />
          </div>
        </div>

        {/* Step indicator */}
        <div style={stepIndicatorStyle}>
          {[1, 2, 3].map(renderStepDot)}
          <span style={{
            fontSize: 11, color: TOKENS.colors.textDim, fontFamily: TOKENS.fonts.body, marginLeft: 4,
          }}>
            Step {step} of 3
          </span>
        </div>

        {/* Step 1: Link two clauses */}
        {step === 1 && (
          <div>
            <div style={{
              fontSize: 14, fontWeight: 600, color: TOKENS.colors.text,
              marginBottom: 16, fontFamily: TOKENS.fonts.body,
            }}>
              Link two clauses
            </div>

            {/* Search (shared between source/target) */}
            <div style={{ position: 'relative', marginBottom: 14 }}>
              <Icon name="search" size={14} style={{
                position: 'absolute', left: 10, top: 9,
                color: TOKENS.colors.textDim,
              }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clauses..."
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 30px',
                  backgroundColor: TOKENS.colors.bgCard,
                  border: `1px solid ${TOKENS.colors.border}`,
                  borderRadius: TOKENS.radius.sm,
                  color: TOKENS.colors.text,
                  fontFamily: TOKENS.fonts.body,
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Source clause */}
            <div style={{ marginBottom: 14 }}>
              <div style={sectionLabelStyle}>From</div>
              {sourceClause
                ? renderSelectedChip(sourceClause, () => { setSourceClause(null); setDuplicateWarning(false); })
                : renderClauseList(sourceClauses, handleSourceSelect, null)
              }
            </div>

            {/* Arrow */}
            {sourceClause && (
              <div style={{
                display: 'flex', justifyContent: 'center', marginBottom: 14,
                color: TOKENS.colors.accent,
              }}>
                <Icon name="chevron-down" size={20} />
              </div>
            )}

            {/* Target clause (shown after source is selected) */}
            {sourceClause && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={sectionLabelStyle}>To</span>
                  {contractOptions.length > 1 && (
                    <select
                      value={targetContractId || ''}
                      onChange={(e) => { setTargetContractId(e.target.value); setTargetClause(null); }}
                      style={{
                        padding: '2px 8px',
                        backgroundColor: TOKENS.colors.bgCard,
                        border: `1px solid ${TOKENS.colors.border}`,
                        borderRadius: TOKENS.radius.sm,
                        color: TOKENS.colors.textMuted,
                        fontFamily: TOKENS.fonts.body,
                        fontSize: 11,
                        outline: 'none',
                      }}
                    >
                      {contractOptions.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.id === contractId ? 'Same contract' : (c.parsed?.title || c.title)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                {targetClause
                  ? renderSelectedChip(targetClause, () => { setTargetClause(null); setDuplicateWarning(false); })
                  : renderClauseList(targetClauses, handleTargetSelect, null)
                }
              </div>
            )}

            {/* Duplicate warning */}
            {duplicateWarning && (
              <div style={{
                marginBottom: 12, padding: '10px 14px',
                backgroundColor: 'rgba(251,191,36,0.1)',
                border: '1px solid rgba(251,191,36,0.3)',
                borderRadius: TOKENS.radius.sm,
                fontSize: 13, color: TOKENS.colors.warning,
                fontFamily: TOKENS.fonts.body,
              }}>
                A link between these clauses already exists.
              </div>
            )}

            {/* Next */}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                style={buttonStyle(true, !sourceClause || !targetClause)}
                onClick={handleStep1Next}
                disabled={!sourceClause || !targetClause}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Reason + importance */}
        {step === 2 && (
          <div>
            <div style={{
              fontSize: 14, fontWeight: 600, color: TOKENS.colors.text,
              marginBottom: 4, fontFamily: TOKENS.fonts.body,
            }}>
              Reason &amp; importance
            </div>

            {/* Summary of selected link */}
            <div style={{
              padding: '8px 12px',
              backgroundColor: TOKENS.colors.bgCard,
              borderRadius: TOKENS.radius.sm,
              marginBottom: 16,
              fontSize: 12,
              color: TOKENS.colors.textMuted,
              fontFamily: TOKENS.fonts.body,
              display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
            }}>
              <span style={{ fontWeight: 600, color: TOKENS.colors.accent }}>{sourceClause?.number}</span>
              <span>{sourceClause?.title}</span>
              <Icon name="arrow-right" size={12} style={{ color: TOKENS.colors.accent }} />
              <span style={{ fontWeight: 600, color: TOKENS.colors.accent }}>{targetClause?.number}</span>
              <span>{targetClause?.title}</span>
            </div>

            <label style={{
              display: 'block', ...sectionLabelStyle, marginBottom: 6,
            }}>
              Why are these clauses linked?
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the relationship..."
              rows={3}
              style={{
                width: '100%',
                padding: '8px 12px',
                backgroundColor: TOKENS.colors.bgCard,
                border: `1px solid ${TOKENS.colors.border}`,
                borderRadius: TOKENS.radius.sm,
                color: TOKENS.colors.text,
                fontFamily: TOKENS.fonts.body,
                fontSize: 13,
                resize: 'vertical',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />

            <div style={{ marginTop: 16 }}>
              <label style={{ display: 'block', ...sectionLabelStyle, marginBottom: 8 }}>
                Importance
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                {IMPORTANCE_OPTIONS.map(opt => {
                  const isActive = importance === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setImportance(opt.value)}
                      style={{
                        flex: 1,
                        padding: '8px 0',
                        backgroundColor: isActive ? TOKENS.colors.accentGlow : TOKENS.colors.bgCard,
                        border: `1px solid ${isActive ? TOKENS.colors.accent : TOKENS.colors.border}`,
                        borderRadius: TOKENS.radius.sm,
                        color: isActive ? TOKENS.colors.accent : TOKENS.colors.textMuted,
                        fontFamily: TOKENS.fonts.body,
                        fontSize: 12,
                        fontWeight: isActive ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
              <button style={buttonStyle(false)} onClick={() => setStep(1)}>Back</button>
              <button style={buttonStyle(true)} onClick={handleReasonConfirm}>Next</button>
            </div>
          </div>
        )}

        {/* Step 3: Relationship type */}
        {step === 3 && (
          <div>
            <div style={{
              fontSize: 14, fontWeight: 600, color: TOKENS.colors.text,
              marginBottom: 4, fontFamily: TOKENS.fonts.body,
            }}>
              Relationship type
            </div>

            {/* Summary of selected link */}
            <div style={{
              padding: '8px 12px',
              backgroundColor: TOKENS.colors.bgCard,
              borderRadius: TOKENS.radius.sm,
              marginBottom: 16,
              fontSize: 12,
              color: TOKENS.colors.textMuted,
              fontFamily: TOKENS.fonts.body,
              display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
            }}>
              <span style={{ fontWeight: 600, color: TOKENS.colors.accent }}>{sourceClause?.number}</span>
              <span>{sourceClause?.title}</span>
              <Icon name="arrow-right" size={12} style={{ color: TOKENS.colors.accent }} />
              <span style={{ fontWeight: 600, color: TOKENS.colors.accent }}>{targetClause?.number}</span>
              <span>{targetClause?.title}</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {LINK_TYPE_OPTIONS.map(opt => {
                const isActive = linkType === opt.value;
                const color = LINK_TYPES[opt.value].color;
                return (
                  <div
                    key={opt.value}
                    onClick={() => setLinkType(opt.value)}
                    style={{
                      padding: '10px 14px',
                      borderRadius: TOKENS.radius.sm,
                      border: `1px solid ${isActive ? color : TOKENS.colors.border}`,
                      backgroundColor: isActive ? color + '15' : 'transparent',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{
                      width: 10, height: 10, borderRadius: '50%',
                      backgroundColor: color,
                    }} />
                    <span style={{
                      fontSize: 13, fontWeight: isActive ? 600 : 400,
                      color: isActive ? color : TOKENS.colors.text,
                      fontFamily: TOKENS.fonts.body,
                    }}>
                      {opt.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button style={buttonStyle(false)} onClick={() => setStep(2)}>Back</button>
              <button style={buttonStyle(true)} onClick={handleSubmit}>Create Link</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
