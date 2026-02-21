import React, { useRef, useEffect, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { TOKENS, CATEGORY_COLORS } from '../../tokens';
import { CATEGORY_LABELS } from '../shared/constants';
import { buildGraph } from './graphUtils';
import { useFlowchart } from './useFlowchart';
import FlowchartControls from './FlowchartControls';

function getRadius(d, selectedId) {
  if (d.id === selectedId) return 38;
  if (d.isCritical) return 32;
  return 26;
}

function TooltipCard({ number, title, category, riskLevel, summary }) {
  const catColor = CATEGORY_COLORS[category] || CATEGORY_COLORS.general;
  const riskColors = {
    low: TOKENS.colors.success,
    medium: TOKENS.colors.warning,
    high: TOKENS.colors.danger,
  };
  const riskColor = riskColors[riskLevel] || riskColors.low;

  return (
    <div
      style={{
        position: 'absolute',
        top: 12,
        left: 16,
        backgroundColor: TOKENS.colors.bgCard,
        border: `1px solid ${TOKENS.colors.border}`,
        borderRadius: TOKENS.radius.md,
        padding: '14px 18px',
        maxWidth: 300,
        pointerEvents: 'none',
        boxShadow: TOKENS.shadow.md,
        zIndex: 50,
      }}
    >
      <div
        style={{
          fontFamily: TOKENS.fonts.mono,
          fontSize: 11,
          color: TOKENS.colors.textDim,
          marginBottom: 4,
        }}
      >
        {number}
      </div>
      <div
        style={{
          fontFamily: TOKENS.fonts.body,
          fontSize: 14,
          fontWeight: 600,
          color: TOKENS.colors.text,
          marginBottom: 8,
          lineHeight: 1.3,
        }}
      >
        {title}
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '2px 8px',
            borderRadius: TOKENS.radius.sm,
            fontSize: 11,
            fontWeight: 500,
            fontFamily: TOKENS.fonts.body,
            color: catColor,
            backgroundColor: catColor + '1A',
            textTransform: 'capitalize',
          }}
        >
          {CATEGORY_LABELS[category] || category}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '2px 8px',
            borderRadius: TOKENS.radius.sm,
            fontSize: 11,
            fontWeight: 600,
            fontFamily: TOKENS.fonts.body,
            color: riskColor,
            backgroundColor: riskColor + '26',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          {riskLevel}
        </span>
      </div>
      {summary && (
        <div
          style={{
            fontFamily: TOKENS.fonts.body,
            fontSize: 12,
            color: TOKENS.colors.textMuted,
            lineHeight: 1.5,
          }}
        >
          {summary.length > 100 ? summary.slice(0, 100) + '...' : summary}
        </div>
      )}
    </div>
  );
}

export default function FlowchartView({ clauses, onSelectClause }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const { selectedNodeId, selectNode, zoomLevel, setZoomLevel } = useFlowchart();
  const [tooltip, setTooltip] = useState(null);

  const categories = useMemo(
    () => [...new Set(clauses.map((c) => c.category))],
    [clauses]
  );

  useEffect(() => {
    if (!containerRef.current || !svgRef.current || !clauses || clauses.length === 0) return;

    const svgEl = svgRef.current;

    // Clear previous content
    d3.select(svgEl).selectAll('*').remove();

    // Build graph data
    const { nodes, links } = buildGraph(clauses);

    // Container dimensions
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 600;

    // Create SVG
    const svg = d3.select(svgEl)
      .attr('width', width)
      .attr('height', height);

    // SVG Defs: arrowhead marker and glow filter
    const defs = svg.append('defs');

    defs.append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 0 10 7')
      .attr('refX', 10)
      .attr('refY', 3.5)
      .attr('markerWidth', 8)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('polygon')
      .attr('points', '0 0, 10 3.5, 0 7')
      .attr('fill', TOKENS.colors.textDim);

    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    filter.append('feGaussianBlur')
      .attr('stdDeviation', '3')
      .attr('result', 'blur');

    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'blur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Container group for zoom/pan
    const container = svg.append('g');

    // D3 Force Simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id((d) => d.id).distance(140))
      .force('charge', d3.forceManyBody().strength(-600))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius((d) => getRadius(d, null) + 20));

    // Zoom behavior
    const zoom = d3.zoom()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        container.attr('transform', event.transform);
        setZoomLevel(event.transform.k);
      });

    svg.call(zoom);

    // Links (rendered first, behind nodes)
    const linkElements = container.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) =>
        d.type === 'hierarchy' ? '#4A9EFF66' : TOKENS.colors.textDim
      )
      .attr('stroke-width', (d) => (d.type === 'hierarchy' ? 2 : 1.5))
      .attr('stroke-dasharray', (d) => (d.type === 'reference' ? '6,4' : null))
      .attr('marker-end', 'url(#arrowhead)');

    // Node groups
    const nodeGroups = container.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'pointer');

    // Main circle for each node
    nodeGroups.append('circle')
      .attr('r', (d) => getRadius(d, null))
      .attr('fill', (d) => (CATEGORY_COLORS[d.category] || CATEGORY_COLORS.general) + '1F')
      .attr('stroke', (d) => CATEGORY_COLORS[d.category] || CATEGORY_COLORS.general)
      .attr('stroke-width', 2);

    // High-risk outer dashed ring
    nodeGroups.filter((d) => d.isCritical)
      .append('circle')
      .attr('r', (d) => getRadius(d, null) + 6)
      .attr('fill', 'none')
      .attr('stroke', '#F8717180')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4,3');

    // Text label (clause number)
    nodeGroups.append('text')
      .text((d) => d.number || '')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('fill', TOKENS.colors.textMuted)
      .attr('font-size', 12)
      .attr('font-weight', 600)
      .attr('font-family', TOKENS.fonts.mono)
      .attr('pointer-events', 'none')
      .attr('user-select', 'none');

    // Drag behavior
    const drag = d3.drag()
      .on('start', (event, d) => {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on('drag', (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on('end', (event, d) => {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
      });

    nodeGroups.call(drag);

    // Click handler
    nodeGroups.on('click', (event, d) => {
      event.stopPropagation();
      selectNode(d.id);
      if (onSelectClause) onSelectClause(d.id);

      // Update visual selection
      nodeGroups.select('circle:first-child')
        .attr('r', (n) => getRadius(n, d.id))
        .attr('filter', (n) => (n.id === d.id ? 'url(#glow)' : null));
    });

    // Click on SVG background to deselect
    svg.on('click', () => {
      selectNode(null);
      nodeGroups.select('circle:first-child')
        .attr('r', (n) => getRadius(n, null))
        .attr('filter', null);
    });

    // Hover tooltip
    nodeGroups.on('mouseenter', (event, d) => {
      setTooltip({
        number: d.number,
        title: d.title,
        category: d.category,
        riskLevel: d.riskLevel,
        summary: d.summary,
      });
    });

    nodeGroups.on('mouseleave', () => {
      setTooltip(null);
    });

    // Simulation tick
    simulation.on('tick', () => {
      linkElements
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);

      nodeGroups.attr('transform', (d) => `translate(${d.x},${d.y})`);
    });

    // Cleanup
    return () => {
      simulation.stop();
    };
  }, [clauses]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: TOKENS.colors.bg,
        overflow: 'hidden',
      }}
    >
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
      {tooltip && <TooltipCard {...tooltip} />}
      <FlowchartControls categories={categories} />
    </div>
  );
}
