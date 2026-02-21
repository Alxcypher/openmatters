import React, { useState, useRef, useCallback, useMemo } from 'react';
import { TOKENS } from '../../tokens';
import DefinitionTooltip from './DefinitionTooltip';

function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function HighlightedText({ text, definitions }) {
  const [activeTooltip, setActiveTooltip] = useState(null);
  const hideTimeoutRef = useRef(null);

  // Build a lookup map: lowercase term -> definition object
  const termMap = useMemo(() => {
    if (!definitions || definitions.length === 0) return new Map();
    const map = new Map();
    for (const def of definitions) {
      map.set(def.term.toLowerCase(), def);
    }
    return map;
  }, [definitions]);

  // Build regex matching all defined terms, longest first for greedy matching
  const termRegex = useMemo(() => {
    if (!definitions || definitions.length === 0) return null;
    // Sort by length descending so longer terms match first
    const sorted = [...definitions].sort(
      (a, b) => b.term.length - a.term.length
    );
    const pattern = sorted
      .map((d) => escapeRegExp(d.term))
      .join('|');
    return new RegExp(`\\b(${pattern})\\b`, 'gi');
  }, [definitions]);

  // Split text into segments: plain text and matched terms
  const segments = useMemo(() => {
    if (!text) return [];
    if (!termRegex) return [{ type: 'text', value: text }];

    const result = [];
    let lastIndex = 0;
    let match;

    // Reset regex state
    termRegex.lastIndex = 0;

    while ((match = termRegex.exec(text)) !== null) {
      // Add preceding plain text
      if (match.index > lastIndex) {
        result.push({
          type: 'text',
          value: text.slice(lastIndex, match.index),
        });
      }

      // Add matched term segment with original casing from text
      const matchedText = match[0];
      const defObj = termMap.get(matchedText.toLowerCase());
      result.push({
        type: 'term',
        value: matchedText,
        definition: defObj,
      });

      lastIndex = match.index + matchedText.length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      result.push({ type: 'text', value: text.slice(lastIndex) });
    }

    return result;
  }, [text, termRegex, termMap]);

  const showTooltip = useCallback(
    (event, segment) => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      setActiveTooltip({
        term: segment.definition.term,
        definition: segment.definition.definition,
        relatedTerms: segment.definition.relatedTerms,
        position: {
          x: rect.left + rect.width / 2,
          y: rect.top,
        },
      });
    },
    []
  );

  const hideTooltip = useCallback(() => {
    hideTimeoutRef.current = setTimeout(() => {
      setActiveTooltip(null);
      hideTimeoutRef.current = null;
    }, 200);
  }, []);

  const cancelHide = useCallback(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  }, []);

  const termSpanStyle = {
    borderBottom: `2px dotted ${TOKENS.colors.definition}`,
    cursor: 'pointer',
    paddingBottom: 1,
  };

  return (
    <span style={{ fontFamily: TOKENS.fonts.body, lineHeight: 1.6 }}>
      {segments.map((seg, i) => {
        if (seg.type === 'text') {
          return <span key={i}>{seg.value}</span>;
        }
        return (
          <span
            key={i}
            style={termSpanStyle}
            onMouseEnter={(e) => showTooltip(e, seg)}
            onMouseLeave={hideTooltip}
          >
            {seg.value}
          </span>
        );
      })}
      {activeTooltip && (
        <span
          onMouseEnter={cancelHide}
          onMouseLeave={hideTooltip}
        >
          <DefinitionTooltip
            term={activeTooltip.term}
            definition={activeTooltip.definition}
            relatedTerms={activeTooltip.relatedTerms}
            position={activeTooltip.position}
            onClose={hideTooltip}
          />
        </span>
      )}
    </span>
  );
}
