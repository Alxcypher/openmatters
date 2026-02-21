import React, { useState, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import Spinner from '../shared/Spinner';
import CategoryChip from '../shared/CategoryChip';
import { useAuthContext } from '../auth/AuthProvider';
import { useContractContext } from './ContractProvider';
import { useConnectionContext } from '../connections/ConnectionProvider';
import ConnectionMap from '../connections/ConnectionMap';
import ClauseComparator from '../connections/ClauseComparator';
import UploadHandler from './UploadHandler';

export default function Dashboard({ onContractSelect }) {
  const { user, logout } = useAuthContext();
  const {
    contracts,
    isLoading,
    loadingStatus,
    uploadContract,
    loadDemoContract,
  } = useContractContext();

  const {
    connections,
    isAnalyzing,
    linkContracts,
  } = useConnectionContext();

  const [hoveredCard, setHoveredCard] = useState(null);
  const [signOutHovered, setSignOutHovered] = useState(false);
  const [demoLinkHovered, setDemoLinkHovered] = useState(false);
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [analyzeHovered, setAnalyzeHovered] = useState(false);

  const hasContracts = contracts.length > 0;
  const canCompare = contracts.length >= 2;

  const contractAObj = useMemo(
    () => contracts.find(c => c.id === compareA) || null,
    [contracts, compareA]
  );
  const contractBObj = useMemo(
    () => contracts.find(c => c.id === compareB) || null,
    [contracts, compareB]
  );
  const bothSelected = !!compareA && !!compareB;

  // Find existing connection between selected contracts
  const existingConnection = useMemo(() => {
    if (!compareA || !compareB) return null;
    return connections.find(
      c =>
        (c.contractA.id === compareA && c.contractB.id === compareB) ||
        (c.contractA.id === compareB && c.contractB.id === compareA)
    ) || selectedConnection;
  }, [connections, compareA, compareB, selectedConnection]);

  // Combined definitions for the comparator
  const combinedDefinitions = useMemo(() => {
    const defsA = contractAObj?.parsed?.definitions || [];
    const defsB = contractBObj?.parsed?.definitions || [];
    const map = new Map();
    for (const d of [...defsA, ...defsB]) {
      if (!map.has(d.term.toLowerCase())) map.set(d.term.toLowerCase(), d);
    }
    return Array.from(map.values());
  }, [contractAObj, contractBObj]);

  const handleAnalyze = async () => {
    if (!contractAObj || !contractBObj || isAnalyzing) return;
    const conn = await linkContracts(contractAObj, contractBObj);
    setSelectedConnection(conn);
  };

  const handleSelectConnection = (conn) => {
    setSelectedConnection(conn);
    // Update dropdowns to match
    if (conn.contractA && conn.contractB) {
      setCompareA(conn.contractA.id);
      setCompareB(conn.contractB.id);
    }
  };

  const isGoogleUser = user?.provider === 'google';
  const displayName = user?.name || user?.email || 'User';
  const displayEmail = user?.email || '';

  const handleContractClick = (contract) => {
    if (onContractSelect) {
      onContractSelect(contract);
    }
  };

  const handleDemoClick = () => {
    const contract = loadDemoContract();
    if (onContractSelect && contract) {
      onContractSelect(contract);
    }
  };

  const formatDate = (isoString) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const getUniqueCategories = (clauses) => {
    if (!clauses || !Array.isArray(clauses)) return [];
    const categories = new Set(clauses.map(c => c.category).filter(Boolean));
    return Array.from(categories);
  };

  const getStats = (parsed) => {
    const clauseCount = parsed?.clauses?.length || 0;
    const defCount = parsed?.definitions?.length || 0;
    return `${clauseCount} clauses \u2022 ${defCount} definitions`;
  };

  const getPartyNames = (parsed) => {
    if (!parsed?.parties || !Array.isArray(parsed.parties)) return '';
    return parsed.parties.join(', ');
  };

  // ---- Styles ----
  const HEADER_HEIGHT = 56;

  const styles = {
    // Header
    header: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: `${HEADER_HEIGHT}px`,
      background: TOKENS.colors.bgElevated,
      borderBottom: `1px solid ${TOKENS.colors.border}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      zIndex: 100,
      fontFamily: TOKENS.fonts.body,
    },
    headerLeft: {
      display: 'flex',
      alignItems: 'center',
    },
    logoRe: {
      color: TOKENS.colors.textDim,
      fontFamily: TOKENS.fonts.mono,
      fontSize: '13px',
    },
    logoParse: {
      fontFamily: TOKENS.fonts.display,
      fontStyle: 'italic',
      fontSize: '22px',
      color: TOKENS.colors.text,
    },
    headerRight: {
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
    },
    encryptedBadge: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      color: TOKENS.colors.success,
      fontSize: '13px',
      fontWeight: 500,
    },
    userInfo: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      color: TOKENS.colors.textMuted,
      fontSize: '13px',
    },
    googleBadge: {
      color: '#4285F4',
      fontWeight: 700,
      fontSize: '13px',
    },
    signOutButton: {
      background: 'none',
      border: 'none',
      color: signOutHovered ? TOKENS.colors.text : TOKENS.colors.textMuted,
      fontSize: '13px',
      fontFamily: TOKENS.fonts.body,
      cursor: 'pointer',
      padding: '4px 8px',
      borderRadius: TOKENS.radius.sm,
      transition: 'color 0.2s',
    },

    // Main content
    main: {
      maxWidth: '900px',
      margin: '0 auto',
      paddingTop: `${HEADER_HEIGHT + 32}px`,
      paddingLeft: '24px',
      paddingRight: '24px',
      paddingBottom: '80px',
      minHeight: '100vh',
      boxSizing: 'border-box',
    },

    // Demo link
    demoLink: {
      marginTop: '16px',
      textAlign: 'center',
      color: demoLinkHovered ? TOKENS.colors.accentDim : TOKENS.colors.accent,
      fontSize: '14px',
      fontFamily: TOKENS.fonts.body,
      cursor: 'pointer',
      transition: 'color 0.2s',
    },

    // Contract cards container
    cardsList: {
      marginTop: '20px',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    },

    // Individual contract card
    card: (isHovered) => ({
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      padding: '16px 20px',
      background: isHovered ? TOKENS.colors.bgHover : TOKENS.colors.bgCard,
      border: `1px solid ${isHovered ? TOKENS.colors.borderActive : TOKENS.colors.border}`,
      borderRadius: TOKENS.radius.md,
      cursor: 'pointer',
      transition: 'background 0.2s, border-color 0.2s',
      fontFamily: TOKENS.fonts.body,
    }),
    cardIconArea: {
      flexShrink: 0,
      color: TOKENS.colors.textDim,
    },
    cardBody: {
      flex: 1,
      minWidth: 0,
    },
    cardTitle: {
      color: TOKENS.colors.text,
      fontSize: '15px',
      fontWeight: 600,
      margin: '0 0 4px 0',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    cardStats: {
      color: TOKENS.colors.textMuted,
      fontSize: '13px',
      margin: '0 0 4px 0',
    },
    cardParties: {
      color: TOKENS.colors.textMuted,
      fontSize: '12px',
      margin: '0 0 6px 0',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    cardChips: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: '4px',
    },
    cardRight: {
      flexShrink: 0,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-end',
      gap: '6px',
    },
    cardDate: {
      color: TOKENS.colors.textDim,
      fontSize: '12px',
      fontFamily: TOKENS.fonts.body,
    },
    cardRightIcons: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      color: TOKENS.colors.textDim,
    },

    // Status bar
    statusBar: {
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      height: '36px',
      background: TOKENS.colors.bgElevated,
      borderTop: `1px solid ${TOKENS.colors.border}`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      zIndex: 100,
      fontFamily: TOKENS.fonts.body,
      fontSize: '12px',
    },
    statusLeft: {
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
    },
    statusItem: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      color: TOKENS.colors.textMuted,
    },
    statusDot: (color) => ({
      width: '6px',
      height: '6px',
      borderRadius: '50%',
      backgroundColor: color,
      flexShrink: 0,
    }),
    statusRight: {
      color: TOKENS.colors.textDim,
    },

    // Compare Contracts section
    compareSection: {
      marginTop: '40px',
    },
    compareSectionTitle: {
      fontFamily: TOKENS.fonts.display,
      fontStyle: 'italic',
      fontSize: '18px',
      color: TOKENS.colors.text,
      marginBottom: '16px',
    },
    compareControls: {
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      marginBottom: '20px',
      flexWrap: 'wrap',
    },
    compareSelect: {
      flex: 1,
      minWidth: '180px',
      padding: '10px 14px',
      background: TOKENS.colors.bgElevated,
      border: `1px solid ${TOKENS.colors.border}`,
      borderRadius: TOKENS.radius.sm,
      color: TOKENS.colors.text,
      fontSize: '14px',
      fontFamily: TOKENS.fonts.body,
      appearance: 'none',
      cursor: 'pointer',
      outline: 'none',
    },
    analyzeButton: {
      padding: '10px 20px',
      background: bothSelected && !isAnalyzing ? TOKENS.colors.accent : TOKENS.colors.bgHover,
      color: bothSelected && !isAnalyzing ? '#fff' : TOKENS.colors.textDim,
      border: 'none',
      borderRadius: TOKENS.radius.sm,
      fontSize: '14px',
      fontWeight: 600,
      fontFamily: TOKENS.fonts.body,
      cursor: bothSelected && !isAnalyzing ? 'pointer' : 'not-allowed',
      opacity: bothSelected && !isAnalyzing ? (analyzeHovered ? 0.9 : 1) : 0.6,
      transition: 'opacity 0.2s, background 0.2s',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
    },
    analyzingRow: {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '16px 0',
      color: TOKENS.colors.textMuted,
      fontSize: '14px',
      fontFamily: TOKENS.fonts.body,
    },
    conflictList: {
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      marginTop: '20px',
    },
    noConflicts: {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      padding: '16px 20px',
      background: TOKENS.colors.bgCard,
      border: `1px solid ${TOKENS.colors.border}`,
      borderRadius: TOKENS.radius.md,
      color: TOKENS.colors.success,
      fontSize: '14px',
      fontFamily: TOKENS.fonts.body,
    },
  };

  return (
    <div style={{ background: TOKENS.colors.bg, minHeight: '100vh' }}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <span style={styles.logoRe}>re:</span>
          <span style={styles.logoParse}>Parse</span>
        </div>

        <div style={styles.headerRight}>
          <div style={styles.encryptedBadge}>
            <Icon name="shield" size={14} style={{ color: TOKENS.colors.success }} />
            <span>Encrypted Session</span>
          </div>

          <div style={styles.userInfo}>
            {isGoogleUser && <span style={styles.googleBadge}>G</span>}
            <span>{isGoogleUser ? displayName : displayEmail}</span>
          </div>

          <button
            style={styles.signOutButton}
            onClick={logout}
            onMouseEnter={() => setSignOutHovered(true)}
            onMouseLeave={() => setSignOutHovered(false)}
          >
            Sign Out
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        {!hasContracts ? (
          <>
            {/* Large upload zone */}
            <UploadHandler
              onUpload={uploadContract}
              isLoading={isLoading}
              loadingStatus={loadingStatus}
            />

            {/* Demo link */}
            <div
              style={styles.demoLink}
              onClick={handleDemoClick}
              onMouseEnter={() => setDemoLinkHovered(true)}
              onMouseLeave={() => setDemoLinkHovered(false)}
            >
              or load the demo SaaS contract &rarr;
            </div>
          </>
        ) : (
          <>
            {/* Compact upload zone */}
            <UploadHandler
              onUpload={uploadContract}
              isLoading={isLoading}
              loadingStatus={loadingStatus}
              compact
            />

            {/* Contract cards */}
            <div style={styles.cardsList}>
              {contracts.map((contract) => {
                const isHovered = hoveredCard === contract.id;
                const categories = getUniqueCategories(contract.parsed?.clauses);

                return (
                  <div
                    key={contract.id}
                    style={styles.card(isHovered)}
                    onClick={() => handleContractClick(contract)}
                    onMouseEnter={() => setHoveredCard(contract.id)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    {/* File icon */}
                    <div style={styles.cardIconArea}>
                      <Icon name="file" size={24} />
                    </div>

                    {/* Card body */}
                    <div style={styles.cardBody}>
                      <div style={styles.cardTitle}>{contract.title}</div>
                      <div style={styles.cardStats}>{getStats(contract.parsed)}</div>
                      <div style={styles.cardParties}>{getPartyNames(contract.parsed)}</div>
                      <div style={styles.cardChips}>
                        {categories.map((cat) => (
                          <CategoryChip key={cat} category={cat} />
                        ))}
                      </div>
                    </div>

                    {/* Right side */}
                    <div style={styles.cardRight}>
                      <span style={styles.cardDate}>{formatDate(contract.uploadedAt)}</span>
                      <div style={styles.cardRightIcons}>
                        <Icon name="lock" size={14} />
                        <Icon name="chevron-right" size={16} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compare Contracts section */}
            {canCompare && (
              <div style={styles.compareSection}>
                <div style={styles.compareSectionTitle}>Compare Contracts</div>

                <div style={styles.compareControls}>
                  <select
                    style={styles.compareSelect}
                    value={compareA}
                    onChange={(e) => {
                      setCompareA(e.target.value);
                      setSelectedConnection(null);
                      if (e.target.value === compareB) setCompareB('');
                    }}
                  >
                    <option value="">Select Contract A</option>
                    {contracts.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>

                  <select
                    style={styles.compareSelect}
                    value={compareB}
                    onChange={(e) => {
                      setCompareB(e.target.value);
                      setSelectedConnection(null);
                    }}
                  >
                    <option value="">Select Contract B</option>
                    {contracts
                      .filter((c) => c.id !== compareA)
                      .map((c) => (
                        <option key={c.id} value={c.id}>{c.title}</option>
                      ))}
                  </select>

                  <button
                    style={styles.analyzeButton}
                    disabled={!bothSelected || isAnalyzing}
                    onClick={handleAnalyze}
                    onMouseEnter={() => setAnalyzeHovered(true)}
                    onMouseLeave={() => setAnalyzeHovered(false)}
                  >
                    {isAnalyzing ? (
                      <>
                        <Spinner size={16} />
                        Analyzing connections...
                      </>
                    ) : (
                      'Analyze Connections'
                    )}
                  </button>
                </div>

                {/* Results area */}
                {existingConnection && (
                  <>
                    <ConnectionMap
                      connections={connections}
                      contracts={contracts}
                      onSelectConnection={handleSelectConnection}
                    />

                    {existingConnection.conflicts && existingConnection.conflicts.length > 0 ? (
                      <div style={styles.conflictList}>
                        {existingConnection.conflicts.map((conflict) => (
                          <ClauseComparator
                            key={conflict.id}
                            conflict={conflict}
                            contractA={existingConnection.contractA}
                            contractB={existingConnection.contractB}
                            definitions={combinedDefinitions}
                          />
                        ))}
                      </div>
                    ) : (
                      <div style={styles.noConflicts}>
                        <Icon name="check" size={18} style={{ color: TOKENS.colors.success }} />
                        No conflicts detected between these contracts
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Status Bar */}
      <footer style={styles.statusBar}>
        <div style={styles.statusLeft}>
          <div style={styles.statusItem}>
            <span style={styles.statusDot(TOKENS.colors.success)} />
            <span>AI Analysis Engine</span>
          </div>
          <div style={styles.statusItem}>
            <span style={styles.statusDot(TOKENS.colors.success)} />
            <span>Encryption Active</span>
          </div>
          <div style={styles.statusItem}>
            <span style={styles.statusDot(TOKENS.colors.warning)} />
            <span>Agent Scraper (pending)</span>
          </div>
        </div>

        <div style={styles.statusRight}>
          Not legal advice &bull; Always consult a qualified professional
        </div>
      </footer>
    </div>
  );
}
