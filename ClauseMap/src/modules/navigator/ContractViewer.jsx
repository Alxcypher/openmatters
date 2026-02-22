import React, { useState, useMemo, useCallback } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import { useNavigation } from './useNavigation';
import { useContractContext } from '../contracts/ContractProvider';
import SearchBar from './SearchBar';
import ClauseTree from './ClauseTree';
import ClauseDetail from './ClauseDetail';
import FlowchartView from '../flowchart/FlowchartView';
import ObligationPanel from '../obligations/ObligationPanel';
import AgentPanel from '../agents/AgentPanel';
import HighlightedText from './HighlightedText';
import ClauseListView from './ClauseListView';
import LinkPanel from '../links/LinkPanel';

const TABS = [
  { id: 'text', label: 'Text', icon: 'document' },
  { id: 'clauses', label: 'Clauses', icon: 'list' },
  { id: 'flowchart', label: 'Flowchart', icon: 'flow' },
  { id: 'obligations', label: 'Obligations', icon: 'clock' },
  { id: 'links', label: 'Links', icon: 'link' },
];

export default function ContractViewer({ onBack, contract, contractFull, onContractSelect, hideBack, hideSuiteBar }) {
  const [activeTab, setActiveTab] = useState('text');
  const [showDefinitions, setShowDefinitions] = useState(false);
  const [showAgents, setShowAgents] = useState(false);

  const { contracts, getSuiteForContract, suites } = useContractContext();
  const nav = useNavigation();

  // Resolve contractId — contractFull may be null for demo auto-load
  const resolvedContractId = useMemo(() => {
    if (contractFull?.id) return contractFull.id;
    // Fallback: find the contract whose parsed data matches
    const match = contracts.find(c => c.parsed === contract);
    return match?.id || null;
  }, [contractFull, contracts, contract]);

  // Find the suite this contract belongs to
  const currentSuite = useMemo(() => {
    if (!contractFull) return null;
    return getSuiteForContract(contractFull.id);
  }, [contractFull, getSuiteForContract]);

  const suiteContracts = useMemo(() => {
    if (!currentSuite) return [];
    return currentSuite.contractIds
      .map(id => contracts.find(c => c.id === id))
      .filter(Boolean);
  }, [currentSuite, contracts]);

  const {
    selectedClauseId,
    selectClause,
    expandedClauses,
    toggleExpand,
    searchQuery,
    setSearchQuery,
    categoryFilter,
    setCategoryFilter,
    riskFilter,
    setRiskFilter,
    filteredClauses,
    clearFilters,
  } = nav;

  const visibleClauses = useMemo(
    () => filteredClauses(contract.clauses),
    [filteredClauses, contract.clauses]
  );

  const selectedClause = useMemo(() => {
    if (!selectedClauseId || !contract.clauses) return null;
    return contract.clauses.find((c) => c.id === selectedClauseId) || null;
  }, [selectedClauseId, contract.clauses]);

  const handleDeselectClause = useCallback(() => {
    selectClause(null);
  }, [selectClause]);

  const handleToggleDefinitions = useCallback(() => {
    setShowDefinitions((prev) => !prev);
  }, []);

  const handleToggleAgents = useCallback(() => {
    setShowAgents((prev) => !prev);
  }, []);

  // ===== Styles =====

  const headerStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '12px 20px',
    backgroundColor: TOKENS.colors.bgElevated,
    borderBottom: `1px solid ${TOKENS.colors.border}`,
    position: 'sticky',
    top: 0,
    zIndex: 100,
    flexShrink: 0,
  };

  const backButtonStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: TOKENS.radius.sm,
    border: 'none',
    backgroundColor: 'transparent',
    color: TOKENS.colors.textMuted,
    cursor: 'pointer',
    flexShrink: 0,
    padding: 0,
  };

  const titleStyle = {
    fontFamily: TOKENS.fonts.display,
    fontStyle: 'italic',
    fontSize: 20,
    fontWeight: 400,
    color: TOKENS.colors.text,
    margin: 0,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    flexShrink: 1,
    minWidth: 0,
  };

  const tabRowStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    flexShrink: 0,
  };

  const rightButtonsStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginLeft: 16,
    flexShrink: 0,
  };

  const contentStyle = {
    flex: 1,
    display: 'flex',
    flexDirection: 'row',
    overflow: 'hidden',
  };

  // ===== Tab Button =====
  const renderTabButton = (tab) => {
    const isActive = activeTab === tab.id;
    return (
      <button
        key={tab.id}
        onClick={() => setActiveTab(tab.id)}
        onMouseEnter={(e) => {
          if (!isActive) {
            e.currentTarget.style.color = TOKENS.colors.text;
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive) {
            e.currentTarget.style.color = TOKENS.colors.textMuted;
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 14px',
          backgroundColor: 'transparent',
          border: 'none',
          borderBottom: isActive ? `2px solid ${TOKENS.colors.accent}` : '2px solid transparent',
          color: isActive ? TOKENS.colors.accent : TOKENS.colors.textMuted,
          fontFamily: TOKENS.fonts.body,
          fontSize: 13,
          fontWeight: isActive ? 600 : 400,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'color 0.15s ease',
          marginBottom: -1,
        }}
      >
        <Icon name={tab.icon} size={16} />
        {tab.label}
      </button>
    );
  };

  // ===== Header Toolbar Button =====
  const renderToolbarButton = (iconName, isActive, onClick, label) => {
    return (
      <button
        onClick={onClick}
        title={label}
        onMouseEnter={(e) => {
          if (!isActive) {
            e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover;
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive) {
            e.currentTarget.style.backgroundColor = 'transparent';
          }
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          padding: '8px 12px',
          backgroundColor: isActive ? TOKENS.colors.accentGlow : 'transparent',
          border: isActive ? `1px solid ${TOKENS.colors.accent}` : `1px solid ${TOKENS.colors.border}`,
          borderRadius: TOKENS.radius.sm,
          color: isActive ? TOKENS.colors.accent : TOKENS.colors.textMuted,
          fontFamily: TOKENS.fonts.body,
          fontSize: 13,
          fontWeight: 500,
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'all 0.15s ease',
        }}
      >
        <Icon name={iconName} size={16} />
        {label}
      </button>
    );
  };

  // ===== Text Tab Content =====
  const renderTextTab = () => {
    return (
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left pane: SearchBar + ClauseTree */}
        <div
          style={{
            flex: 1,
            minWidth: 300,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRight: selectedClause ? `1px solid ${TOKENS.colors.border}` : 'none',
          }}
        >
          <div style={{ padding: '16px 16px 12px 16px', flexShrink: 0 }}>
            <SearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              categoryFilter={categoryFilter}
              onCategoryChange={setCategoryFilter}
              riskFilter={riskFilter}
              onRiskChange={setRiskFilter}
              onClear={clearFilters}
            />
          </div>
          <ClauseTree
            clauses={visibleClauses}
            definitions={contract.definitions}
            selectedClauseId={selectedClauseId}
            onSelectClause={selectClause}
            expandedClauses={expandedClauses}
            onToggleExpand={toggleExpand}
          />
        </div>

        {/* Right pane: ClauseDetail */}
        {selectedClause && (
          <ClauseDetail
            clause={selectedClause}
            allClauses={contract.clauses}
            definitions={contract.definitions}
            keyDates={contract.keyDates}
            onSelectClause={selectClause}
            onClose={handleDeselectClause}
            contractId={resolvedContractId}
          />
        )}
      </div>
    );
  };

  // ===== Flowchart Tab Content =====
  const handleFlowchartSelectClause = useCallback((id) => {
    selectClause(id);
  }, [selectClause]);

  const renderFlowchartTab = () => {
    return (
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <FlowchartView
            clauses={contract.clauses}
            onSelectClause={handleFlowchartSelectClause}
          />
        </div>
        {selectedClause && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              width: 520,
              maxWidth: '100%',
              zIndex: 150,
              boxShadow: TOKENS.shadow.lg,
            }}
          >
            <ClauseDetail
              clause={selectedClause}
              allClauses={contract.clauses}
              definitions={contract.definitions}
              keyDates={contract.keyDates}
              onSelectClause={selectClause}
              onClose={handleDeselectClause}
              contractId={resolvedContractId}
            />
          </div>
        )}
      </div>
    );
  };

  // ===== Placeholder Tabs =====
  const renderPlaceholderTab = (iconName, message) => {
    return (
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          color: TOKENS.colors.textMuted,
          fontFamily: TOKENS.fonts.body,
          fontSize: 16,
        }}
      >
        <Icon name={iconName} size={32} style={{ color: TOKENS.colors.textDim }} />
        {message}
      </div>
    );
  };

  // ===== Tab Content Router =====
  const renderTabContent = () => {
    switch (activeTab) {
      case 'text':
        return renderTextTab();
      case 'clauses':
        return (
          <ClauseListView
            clauses={contract.clauses}
            definitions={contract.definitions}
            onSelectClause={selectClause}
          />
        );
      case 'flowchart':
        return renderFlowchartTab();
      case 'obligations':
        return (
          <ObligationPanel
            contract={contract}
            onNavigateToClause={(id) => {
              nav.selectClause(id);
              setActiveTab('text');
            }}
          />
        );
      case 'links':
        return (
          <LinkPanel
            contractId={resolvedContractId}
            contract={contract}
          />
        );
      default:
        return renderTextTab();
    }
  };

  // ===== Definitions Panel =====
  const renderDefinitionsPanel = () => {
    if (!showDefinitions) return null;

    const definitions = contract.definitions || [];

    return (
      <div
        style={{
          width: 520,
          flexShrink: 0,
          backgroundColor: TOKENS.colors.bgElevated,
          borderLeft: `1px solid ${TOKENS.colors.border}`,
          boxShadow: TOKENS.shadow.lg,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Panel header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px 16px 24px',
            borderBottom: `1px solid ${TOKENS.colors.border}`,
            flexShrink: 0,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontFamily: TOKENS.fonts.display,
              fontStyle: 'italic',
              fontSize: 20,
              fontWeight: 400,
              color: TOKENS.colors.text,
            }}
          >
            Defined Terms
          </h3>
          <div
            onClick={() => setShowDefinitions(false)}
            style={{
              cursor: 'pointer',
              color: TOKENS.colors.textMuted,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 32,
              height: 32,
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
        </div>

        {/* Definitions grid */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 24,
          }}
        >
          {definitions.length === 0 ? (
            <div
              style={{
                color: TOKENS.colors.textMuted,
                fontFamily: TOKENS.fonts.body,
                fontSize: 14,
                textAlign: 'center',
                paddingTop: 40,
              }}
            >
              No definitions found in this contract.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 16,
              }}
            >
              {definitions.map((def, idx) => (
                <div
                  key={def.term || idx}
                  style={{
                    backgroundColor: TOKENS.colors.bgCard,
                    border: `1px solid ${TOKENS.colors.border}`,
                    borderRadius: TOKENS.radius.md,
                    padding: 16,
                  }}
                >
                  <div
                    style={{
                      fontFamily: TOKENS.fonts.display,
                      fontStyle: 'italic',
                      fontSize: 15,
                      fontWeight: 400,
                      color: TOKENS.colors.definition,
                      marginBottom: 8,
                    }}
                  >
                    {def.term}
                  </div>
                  <div
                    style={{
                      fontFamily: TOKENS.fonts.body,
                      fontSize: 13,
                      color: TOKENS.colors.textMuted,
                      lineHeight: 1.5,
                    }}
                  >
                    <HighlightedText text={def.definition} definitions={definitions} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // ===== Agents Panel =====
  const renderAgentsPanel = () => {
    if (!showAgents) return null;

    return (
      <div
        style={{
          width: 440,
          flexShrink: 0,
          borderLeft: `1px solid ${TOKENS.colors.border}`,
          boxShadow: TOKENS.shadow.lg,
          overflow: 'hidden',
        }}
      >
        <AgentPanel onClose={() => setShowAgents(false)} />
      </div>
    );
  };

  // ===== Suite Navigation Bar =====
  const renderSuiteBar = () => {
    if (!currentSuite || suiteContracts.length < 2) return null;

    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 20px',
          backgroundColor: TOKENS.colors.bgCard,
          borderBottom: `1px solid ${TOKENS.colors.border}`,
          flexShrink: 0,
          overflow: 'hidden',
        }}
      >
        <Icon name="link" size={14} style={{ color: TOKENS.colors.accent, flexShrink: 0 }} />
        <span
          style={{
            fontFamily: TOKENS.fonts.body,
            fontSize: 12,
            color: TOKENS.colors.textDim,
            flexShrink: 0,
          }}
        >
          {currentSuite.name}
        </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            overflow: 'auto',
            flex: 1,
          }}
        >
          {suiteContracts.map((sc, idx) => {
            const isCurrent = contractFull && sc.id === contractFull.id;
            return (
              <React.Fragment key={sc.id}>
                {idx > 0 && (
                  <Icon name="chevron-right" size={12} style={{ color: TOKENS.colors.textDim, flexShrink: 0 }} />
                )}
                <span
                  onClick={() => {
                    if (!isCurrent && onContractSelect) onContractSelect(sc);
                  }}
                  style={{
                    fontFamily: TOKENS.fonts.body,
                    fontSize: 12,
                    fontWeight: isCurrent ? 600 : 400,
                    color: isCurrent ? TOKENS.colors.accent : TOKENS.colors.textMuted,
                    cursor: isCurrent ? 'default' : 'pointer',
                    whiteSpace: 'nowrap',
                    padding: '2px 8px',
                    borderRadius: TOKENS.radius.sm,
                    backgroundColor: isCurrent ? TOKENS.colors.accentGlow : 'transparent',
                    transition: 'background-color 0.15s, color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    if (!isCurrent) {
                      e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover;
                      e.currentTarget.style.color = TOKENS.colors.text;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isCurrent) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = TOKENS.colors.textMuted;
                    }
                  }}
                >
                  {sc.title}
                </span>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    );
  };

  // ===== Main Render =====
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: TOKENS.colors.bg,
        color: TOKENS.colors.text,
        fontFamily: TOKENS.fonts.body,
      }}
    >
      {/* Header bar */}
      <div style={headerStyle}>
        {/* Back button */}
        {!hideBack && (
          <button
            onClick={onBack}
            style={backButtonStyle}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = TOKENS.colors.bgHover;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <Icon name="arrow-left" size={20} />
          </button>
        )}

        {/* Contract title */}
        <h1 style={titleStyle}>{contract.title}</h1>

        {/* Tab row */}
        <div style={tabRowStyle}>
          {TABS.map(renderTabButton)}
        </div>

        {/* Right side buttons */}
        <div style={rightButtonsStyle}>
          {renderToolbarButton('book', showDefinitions, handleToggleDefinitions, 'Definitions')}
          {renderToolbarButton('bot', showAgents, handleToggleAgents, 'Agents')}
        </div>
      </div>

      {/* Suite navigation */}
      {!hideSuiteBar && renderSuiteBar()}

      {/* Tab content + overlay panels */}
      <div style={contentStyle}>
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minWidth: 0 }}>
          {renderTabContent()}
        </div>
        {renderDefinitionsPanel()}
        {renderAgentsPanel()}
      </div>
    </div>
  );
}
