import React from 'react';
import { TOKENS } from '../../tokens';
import { CATEGORY_COLORS, CATEGORY_LABELS } from '../shared/constants';
import Icon from '../shared/Icon';

const categoryOptions = Object.keys(CATEGORY_COLORS);
const riskOptions = ['low', 'medium', 'high'];

export default function SearchBar({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryChange,
  riskFilter,
  onRiskChange,
  onClear,
}) {
  const hasActiveFilter = searchQuery || categoryFilter || riskFilter;

  const containerStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  };

  const inputWrapperStyle = {
    position: 'relative',
    flex: '1 1 200px',
    minWidth: 180,
  };

  const iconStyle = {
    position: 'absolute',
    left: 10,
    top: '50%',
    transform: 'translateY(-50%)',
    color: TOKENS.colors.textDim,
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
  };

  const inputStyle = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '8px 12px 8px 34px',
    backgroundColor: TOKENS.colors.bgElevated,
    border: `1px solid ${TOKENS.colors.border}`,
    borderRadius: TOKENS.radius.sm,
    color: TOKENS.colors.text,
    fontSize: 13,
    fontFamily: TOKENS.fonts.body,
    outline: 'none',
  };

  const selectStyle = {
    padding: '8px 12px',
    backgroundColor: TOKENS.colors.bgElevated,
    border: `1px solid ${TOKENS.colors.border}`,
    borderRadius: TOKENS.radius.sm,
    color: TOKENS.colors.text,
    fontSize: 13,
    fontFamily: TOKENS.fonts.body,
    outline: 'none',
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none',
    MozAppearance: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235A6577' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 8px center',
    paddingRight: 28,
  };

  const clearButtonStyle = {
    padding: '8px 12px',
    backgroundColor: 'transparent',
    border: 'none',
    color: TOKENS.colors.textMuted,
    fontSize: 12,
    fontFamily: TOKENS.fonts.body,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  };

  return (
    <div style={containerStyle}>
      <div style={inputWrapperStyle}>
        <div style={iconStyle}>
          <Icon name="search" size={16} />
        </div>
        <input
          type="text"
          placeholder="Search clauses..."
          value={searchQuery || ''}
          onChange={(e) => onSearchChange(e.target.value)}
          style={inputStyle}
        />
      </div>

      <select
        value={categoryFilter || ''}
        onChange={(e) => onCategoryChange(e.target.value || null)}
        style={selectStyle}
      >
        <option value="">All Categories</option>
        {categoryOptions.map((cat) => (
          <option key={cat} value={cat}>
            {CATEGORY_LABELS[cat] || cat}
          </option>
        ))}
      </select>

      <select
        value={riskFilter || ''}
        onChange={(e) => onRiskChange(e.target.value || null)}
        style={selectStyle}
      >
        <option value="">All Risk Levels</option>
        {riskOptions.map((level) => (
          <option key={level} value={level}>
            {level.charAt(0).toUpperCase() + level.slice(1)}
          </option>
        ))}
      </select>

      {hasActiveFilter && (
        <button style={clearButtonStyle} onClick={onClear}>
          Clear
        </button>
      )}
    </div>
  );
}
