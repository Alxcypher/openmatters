import React, { useState, useCallback } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import ClauseSelector from './ClauseSelector';
import { LINK_TYPE_OPTIONS, IMPORTANCE_OPTIONS, LINK_TYPES } from './linkConstants';

export default function LinkWizard({ sourceContractId, sourceClauseId, sourceClauseTitle, onSubmit, onCancel, checkDuplicate }) {
  const [step, setStep] = useState(1);
  const [target, setTarget] = useState(null); // { contractId, clause }
  const [linkType, setLinkType] = useState('depends_on');
  const [reason, setReason] = useState('');
  const [importance, setImportance] = useState('medium');
  const [duplicateWarning, setDuplicateWarning] = useState(false);

  const handleTargetSelect = useCallback((selection) => {
    setTarget(selection);
    if (checkDuplicate && checkDuplicate(sourceContractId, sourceClauseId, selection.contractId, selection.clause.id)) {
      setDuplicateWarning(true);
    } else {
      setDuplicateWarning(false);
      setStep(2);
    }
  }, [sourceContractId, sourceClauseId, checkDuplicate]);

  const handleTypeConfirm = useCallback(() => {
    setStep(3);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!target) return;
    onSubmit({
      sourceContractId,
      sourceClauseId,
      targetContractId: target.contractId,
      targetClauseId: target.clause.id,
      type: linkType,
      reason: reason.trim(),
      importance,
    });
  }, [target, sourceContractId, sourceClauseId, linkType, reason, importance, onSubmit]);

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
    width: 460,
    maxWidth: '90vw',
    maxHeight: '80vh',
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

  const buttonStyle = (primary) => ({
    padding: '8px 20px',
    backgroundColor: primary ? TOKENS.colors.accent : 'transparent',
    color: primary ? '#fff' : TOKENS.colors.textMuted,
    border: primary ? 'none' : `1px solid ${TOKENS.colors.border}`,
    borderRadius: TOKENS.radius.sm,
    fontFamily: TOKENS.fonts.body,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'opacity 0.15s',
  });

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

        {/* Source info */}
        <div style={{
          padding: '8px 12px',
          backgroundColor: TOKENS.colors.bgCard,
          borderRadius: TOKENS.radius.sm,
          marginBottom: 16,
          fontSize: 12,
          color: TOKENS.colors.textMuted,
          fontFamily: TOKENS.fonts.body,
        }}>
          From: <span style={{ color: TOKENS.colors.accent, fontWeight: 600 }}>{sourceClauseTitle || sourceClauseId}</span>
        </div>

        {/* Step 1: Select target clause */}
        {step === 1 && (
          <div>
            <div style={{
              fontSize: 14, fontWeight: 600, color: TOKENS.colors.text,
              marginBottom: 12, fontFamily: TOKENS.fonts.body,
            }}>
              Select target clause
            </div>
            <ClauseSelector
              sourceContractId={sourceContractId}
              sourceClauseId={sourceClauseId}
              onSelect={handleTargetSelect}
            />
            {duplicateWarning && (
              <div style={{
                marginTop: 12, padding: '10px 14px',
                backgroundColor: 'rgba(251,191,36,0.1)',
                border: '1px solid rgba(251,191,36,0.3)',
                borderRadius: TOKENS.radius.sm,
                fontSize: 13, color: TOKENS.colors.warning,
                fontFamily: TOKENS.fonts.body,
              }}>
                A link between these clauses already exists.
              </div>
            )}
          </div>
        )}

        {/* Step 2: Link type */}
        {step === 2 && (
          <div>
            <div style={{
              fontSize: 14, fontWeight: 600, color: TOKENS.colors.text,
              marginBottom: 4, fontFamily: TOKENS.fonts.body,
            }}>
              Relationship type
            </div>
            <div style={{
              fontSize: 12, color: TOKENS.colors.textMuted, marginBottom: 12,
              fontFamily: TOKENS.fonts.body,
            }}>
              To: <span style={{ fontWeight: 600, color: TOKENS.colors.text }}>
                {target?.clause?.number} &mdash; {target?.clause?.title}
              </span>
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
              <button style={buttonStyle(false)} onClick={() => setStep(1)}>Back</button>
              <button style={buttonStyle(true)} onClick={handleTypeConfirm}>Next</button>
            </div>
          </div>
        )}

        {/* Step 3: Reason + importance */}
        {step === 3 && (
          <div>
            <div style={{
              fontSize: 14, fontWeight: 600, color: TOKENS.colors.text,
              marginBottom: 12, fontFamily: TOKENS.fonts.body,
            }}>
              Reason &amp; importance
            </div>

            <label style={{
              display: 'block', fontSize: 11, fontWeight: 600,
              color: TOKENS.colors.textMuted, textTransform: 'uppercase',
              letterSpacing: '0.5px', marginBottom: 6, fontFamily: TOKENS.fonts.body,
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
              <label style={{
                display: 'block', fontSize: 11, fontWeight: 600,
                color: TOKENS.colors.textMuted, textTransform: 'uppercase',
                letterSpacing: '0.5px', marginBottom: 8, fontFamily: TOKENS.fonts.body,
              }}>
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
              <button style={buttonStyle(false)} onClick={() => setStep(2)}>Back</button>
              <button style={buttonStyle(true)} onClick={handleSubmit}>Create Link</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
