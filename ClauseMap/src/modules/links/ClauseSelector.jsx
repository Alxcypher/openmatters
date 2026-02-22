import React, { useState, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import { useContractContext } from '../contracts/ContractProvider';
import Icon from '../shared/Icon';

export default function ClauseSelector({ sourceContractId, sourceClauseId, onSelect }) {
  const { contracts } = useContractContext();
  const [selectedContractId, setSelectedContractId] = useState(sourceContractId);
  const [search, setSearch] = useState('');

  const contractOptions = useMemo(() =>
    contracts.filter(c => c.parsed?.clauses?.length > 0),
    [contracts]
  );

  const selectedContract = useMemo(() =>
    contractOptions.find(c => c.id === selectedContractId),
    [contractOptions, selectedContractId]
  );

  const clauses = useMemo(() => {
    if (!selectedContract?.parsed?.clauses) return [];
    const all = selectedContract.parsed.clauses;
    // Exclude the source clause if same contract
    const filtered = selectedContractId === sourceContractId
      ? all.filter(c => c.id !== sourceClauseId)
      : all;
    if (!search.trim()) return filtered;
    const q = search.toLowerCase();
    return filtered.filter(c =>
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.number && c.number.toLowerCase().includes(q)) ||
      (c.summary && c.summary.toLowerCase().includes(q))
    );
  }, [selectedContract, selectedContractId, sourceContractId, sourceClauseId, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Contract dropdown */}
      <div>
        <label style={{
          display: 'block',
          fontSize: 11,
          fontWeight: 600,
          color: TOKENS.colors.textMuted,
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
          marginBottom: 6,
          fontFamily: TOKENS.fonts.body,
        }}>
          Target Contract
        </label>
        <select
          value={selectedContractId || ''}
          onChange={(e) => setSelectedContractId(e.target.value)}
          style={{
            width: '100%',
            padding: '8px 12px',
            backgroundColor: TOKENS.colors.bgCard,
            border: `1px solid ${TOKENS.colors.border}`,
            borderRadius: TOKENS.radius.sm,
            color: TOKENS.colors.text,
            fontFamily: TOKENS.fonts.body,
            fontSize: 13,
            outline: 'none',
          }}
        >
          {contractOptions.map(c => (
            <option key={c.id} value={c.id}>
              {c.id === sourceContractId ? `${c.parsed?.title || c.title} (current)` : (c.parsed?.title || c.title)}
            </option>
          ))}
        </select>
      </div>

      {/* Search */}
      <div style={{ position: 'relative' }}>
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

      {/* Clause list */}
      <div style={{
        maxHeight: 240,
        overflowY: 'auto',
        border: `1px solid ${TOKENS.colors.border}`,
        borderRadius: TOKENS.radius.sm,
      }}>
        {clauses.length === 0 ? (
          <div style={{
            padding: 16,
            textAlign: 'center',
            color: TOKENS.colors.textDim,
            fontSize: 13,
            fontFamily: TOKENS.fonts.body,
          }}>
            No clauses found
          </div>
        ) : (
          clauses.map(c => (
            <div
              key={c.id}
              onClick={() => onSelect({ contractId: selectedContractId, clause: c })}
              style={{
                padding: '10px 14px',
                cursor: 'pointer',
                borderBottom: `1px solid ${TOKENS.colors.border}`,
                transition: 'background-color 0.15s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              <div style={{
                fontSize: 13,
                fontWeight: 600,
                color: TOKENS.colors.text,
                fontFamily: TOKENS.fonts.body,
              }}>
                {c.number} &mdash; {c.title}
              </div>
              {c.summary && (
                <div style={{
                  fontSize: 12,
                  color: TOKENS.colors.textMuted,
                  marginTop: 2,
                  lineHeight: 1.4,
                  fontFamily: TOKENS.fonts.body,
                }}>
                  {c.summary.length > 80 ? c.summary.slice(0, 80) + '...' : c.summary}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
