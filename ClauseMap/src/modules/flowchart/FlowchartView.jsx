import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
import { TOKENS, CATEGORY_COLORS } from '../../tokens';
import { CATEGORY_LABELS } from '../shared/constants';
import { buildGraph, buildGraphWithLinks } from './graphUtils';
import { useFlowchart } from './useFlowchart';
import FlowchartControls from './FlowchartControls';
import Icon from '../shared/Icon';
import { useLinkContext } from '../links/LinkProvider';
import { LINK_TYPES } from '../links/linkConstants';

function getRadius(d, selectedId) {
  if (d.id === selectedId) return 36;
  if (d.isCritical) return 30;
  return 24;
}

function shortenLine(source, target, sourceR, targetR, markerPad) {
  const dx = target.x - source.x;
  const dy = target.y - source.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) return { x1: source.x, y1: source.y, x2: target.x, y2: target.y };
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x1: source.x + ux * sourceR,
    y1: source.y + uy * sourceR,
    x2: target.x - ux * (targetR + markerPad),
    y2: target.y - uy * (targetR + markerPad),
  };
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
  const { links: userLinks } = useLinkContext();
  const [tooltip, setTooltip] = useState(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const tiltRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0, raf: null });
  const updateSelectionRef = useRef(null);

  const handleMouseMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratioX = (e.clientX - rect.left) / rect.width - 0.5;  // -0.5 to 0.5
    const ratioY = (e.clientY - rect.top) / rect.height - 0.5;
    const maxDeg = 1.8;
    tiltRef.current.targetX = -ratioY * maxDeg;
    tiltRef.current.targetY = ratioX * maxDeg;

    if (!tiltRef.current.raf) {
      const animate = () => {
        const t = tiltRef.current;
        t.x += (t.targetX - t.x) * 0.08;
        t.y += (t.targetY - t.y) * 0.08;
        if (Math.abs(t.targetX - t.x) > 0.01 || Math.abs(t.targetY - t.y) > 0.01) {
          setTilt({ x: t.x, y: t.y });
          t.raf = requestAnimationFrame(animate);
        } else {
          t.x = t.targetX;
          t.y = t.targetY;
          setTilt({ x: t.x, y: t.y });
          t.raf = null;
        }
      };
      tiltRef.current.raf = requestAnimationFrame(animate);
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    tiltRef.current.targetX = 0;
    tiltRef.current.targetY = 0;
    if (!tiltRef.current.raf) {
      const animate = () => {
        const t = tiltRef.current;
        t.x += (0 - t.x) * 0.06;
        t.y += (0 - t.y) * 0.06;
        if (Math.abs(t.x) > 0.01 || Math.abs(t.y) > 0.01) {
          setTilt({ x: t.x, y: t.y });
          t.raf = requestAnimationFrame(animate);
        } else {
          t.x = 0;
          t.y = 0;
          setTilt({ x: 0, y: 0 });
          t.raf = null;
        }
      };
      tiltRef.current.raf = requestAnimationFrame(animate);
    }
  }, []);

  const categories = useMemo(
    () => [...new Set(clauses.map((c) => c.category))],
    [clauses]
  );

  useEffect(() => {
    if (!containerRef.current || !svgRef.current || !clauses || clauses.length === 0) return;

    const svgEl = svgRef.current;

    // Clear previous content
    d3.select(svgEl).selectAll('*').remove();

    // Build graph data (includes user-link edges for intra-contract links)
    const { nodes, links } = buildGraphWithLinks(clauses, userLinks);

    // Identify orphaned nodes (no links at all)
    const linkedIds = new Set();
    links.forEach((l) => {
      linkedIds.add(typeof l.source === 'object' ? l.source.id : l.source);
      linkedIds.add(typeof l.target === 'object' ? l.target.id : l.target);
    });
    nodes.forEach((n) => { n._orphan = !linkedIds.has(n.id); });
    console.log(`[Flowchart] ${nodes.length} nodes (${nodes.filter(n => n._orphan).length} orphans), ${links.length} links`);

    // Container dimensions
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width || 800;
    const height = rect.height || 600;

    // Create SVG
    const svg = d3.select(svgEl)
      .attr('width', width)
      .attr('height', height);

    // SVG Defs: arrowhead markers and glow filter
    const defs = svg.append('defs');

    // Small subtle arrowhead — sits outside nodes
    defs.append('marker')
      .attr('id', 'arrowhead-hierarchy')
      .attr('viewBox', '0 0 8 6')
      .attr('refX', 8)
      .attr('refY', 3)
      .attr('markerWidth', 6)
      .attr('markerHeight', 5)
      .attr('orient', 'auto')
      .append('polygon')
      .attr('points', '0 0, 8 3, 0 6')
      .attr('fill', TOKENS.colors.accent + '66');

    defs.append('marker')
      .attr('id', 'arrowhead-reference')
      .attr('viewBox', '0 0 8 6')
      .attr('refX', 8)
      .attr('refY', 3)
      .attr('markerWidth', 5)
      .attr('markerHeight', 4)
      .attr('orient', 'auto')
      .append('polygon')
      .attr('points', '0 0, 8 3, 0 6')
      .attr('fill', TOKENS.colors.textDim + '80');

    // User-link arrowhead markers (one per link type color)
    Object.entries(LINK_TYPES).forEach(([type, { color }]) => {
      defs.append('marker')
        .attr('id', `arrowhead-user-${type}`)
        .attr('viewBox', '0 0 8 6')
        .attr('refX', 8)
        .attr('refY', 3)
        .attr('markerWidth', 6)
        .attr('markerHeight', 5)
        .attr('orient', 'auto')
        .append('polygon')
        .attr('points', '0 0, 8 3, 0 6')
        .attr('fill', color);
    });

    // Glow filter for selected node
    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');

    filter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'blur');

    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'blur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Container group for zoom/pan
    const container = svg.append('g');

    // Track current selection inside D3 scope
    let currentSelectedId = null;

    // Separate connected and orphaned nodes
    const connectedNodes = nodes.filter((n) => !n._orphan);
    const orphanNodes = nodes.filter((n) => n._orphan);

    // D3 Force Simulation — ONLY for connected nodes (orphans placed deterministically)
    const simulation = d3.forceSimulation(connectedNodes)
      .force('link', d3.forceLink(links).id((d) => d.id).distance(160).strength(0.4))
      .force('charge', d3.forceManyBody().strength(-350).distanceMax(500))
      .force('center', d3.forceCenter(width / 2, height / 2).strength(0.08))
      .force('collision', d3.forceCollide().radius((d) => getRadius(d, null) + 25).strength(0.9))
      .force('x', d3.forceX(width / 2).strength(0.04))
      .force('y', d3.forceY(height / 2).strength(0.04))
      .alphaDecay(0.028)
      .velocityDecay(0.4);

    // Pre-compute layout for connected nodes
    simulation.stop();
    for (let i = 0; i < 300; i++) simulation.tick();

    // Place orphans in a grid BELOW the connected cluster
    let clusterMaxY = height / 2;
    connectedNodes.forEach((n) => { if (n.y > clusterMaxY) clusterMaxY = n.y; });
    let clusterMinX = Infinity, clusterMaxX = -Infinity;
    connectedNodes.forEach((n) => {
      if (n.x < clusterMinX) clusterMinX = n.x;
      if (n.x > clusterMaxX) clusterMaxX = n.x;
    });
    if (connectedNodes.length === 0) {
      clusterMinX = width / 2 - 200;
      clusterMaxX = width / 2 + 200;
    }
    const clusterCenterX = (clusterMinX + clusterMaxX) / 2;

    const orphanSpacing = 70;
    const orphanCols = Math.max(1, Math.ceil(Math.sqrt(orphanNodes.length)));
    const orphanStartY = clusterMaxY + 100;

    orphanNodes.forEach((n, i) => {
      const col = i % orphanCols;
      const row = Math.floor(i / orphanCols);
      n.x = clusterCenterX + (col - (orphanCols - 1) / 2) * orphanSpacing;
      n.y = orphanStartY + row * orphanSpacing;
    });

    // Safety: ensure every node has valid x/y (catch NaN or undefined)
    let fixedCount = 0;
    nodes.forEach((n, i) => {
      if (!Number.isFinite(n.x) || !Number.isFinite(n.y)) {
        n.x = width / 2 + (i % 10) * 70 - 315;
        n.y = height / 2 + Math.floor(i / 10) * 70;
        fixedCount++;
      }
    });
    if (fixedCount > 0) console.warn(`[Flowchart] Fixed ${fixedCount} nodes with invalid positions`);

    // Log every node position for debugging
    console.log('[Flowchart] Node positions:', nodes.map(n => `${n.id}(${n._orphan ? 'O' : 'C'}): ${Math.round(n.x)},${Math.round(n.y)}`).join(' | '));

    // Restart simulation with low alpha for interactive dragging of connected nodes
    simulation.alpha(0.05).restart();

    // Zoom behavior
    const zoom = d3.zoom()
      .scaleExtent([0.1, 3])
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
      .attr('stroke', (d) => {
        if (d.type === 'user-link') return (LINK_TYPES[d.linkType] || { color: TOKENS.colors.accent }).color;
        return d.type === 'hierarchy' ? TOKENS.colors.accent + '50' : TOKENS.colors.textDim + '60';
      })
      .attr('stroke-width', (d) => {
        if (d.type === 'user-link') return 2.5;
        return d.type === 'hierarchy' ? 2 : 1.2;
      })
      .attr('stroke-dasharray', (d) => (d.type === 'reference' ? '6,4' : null))
      .attr('marker-end', (d) => {
        if (d.type === 'user-link') return `url(#arrowhead-user-${d.linkType || 'depends_on'})`;
        return d.type === 'hierarchy' ? 'url(#arrowhead-hierarchy)' : 'url(#arrowhead-reference)';
      });

    // Node groups
    const nodeGroups = container.append('g')
      .attr('class', 'nodes')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'pointer');

    // Selection ring (hidden initially, shown on click)
    nodeGroups.append('circle')
      .attr('class', 'selection-ring')
      .attr('r', (d) => getRadius(d, null) + 5)
      .attr('fill', 'none')
      .attr('stroke', TOKENS.colors.accent)
      .attr('stroke-width', 3)
      .attr('opacity', 0);

    // Main circle for each node
    nodeGroups.append('circle')
      .attr('class', 'main-circle')
      .attr('r', (d) => getRadius(d, null))
      .attr('fill', (d) => (CATEGORY_COLORS[d.category] || CATEGORY_COLORS.general) + '20')
      .attr('stroke', (d) => CATEGORY_COLORS[d.category] || CATEGORY_COLORS.general)
      .attr('stroke-width', 2);

    // High-risk outer dashed ring
    nodeGroups.filter((d) => d.isCritical)
      .append('circle')
      .attr('class', 'risk-ring')
      .attr('r', (d) => getRadius(d, null) + 8)
      .attr('fill', 'none')
      .attr('stroke', TOKENS.colors.danger + '50')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4,3');

    // Text label (clause number) — bold and bright for readability
    nodeGroups.append('text')
      .attr('class', 'node-label')
      .text((d) => d.number || '')
      .attr('text-anchor', 'middle')
      .attr('dy', '0.38em')
      .attr('fill', TOKENS.colors.text)
      .attr('font-size', 13)
      .attr('font-weight', 700)
      .attr('font-family', TOKENS.fonts.mono)
      .attr('pointer-events', 'none')
      .style('user-select', 'none');

    // Drag behavior — connected nodes use simulation, orphans use manual drag
    const drag = d3.drag()
      .on('start', (event, d) => {
        if (d._orphan) {
          // Manual drag for orphans
          d._dragStartX = d.x;
          d._dragStartY = d.y;
        } else {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        }
      })
      .on('drag', (event, d) => {
        if (d._orphan) {
          d.x = event.x;
          d.y = event.y;
          d3.select(event.sourceEvent.target.closest('g')).attr('transform', `translate(${d.x},${d.y})`);
        } else {
          d.fx = event.x;
          d.fy = event.y;
        }
      })
      .on('end', (event, d) => {
        if (!d._orphan) {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        }
      });

    nodeGroups.call(drag);

    // Build adjacency lookup for quick neighbor checks
    const neighbors = new Map();
    links.forEach((l) => {
      const sId = typeof l.source === 'object' ? l.source.id : l.source;
      const tId = typeof l.target === 'object' ? l.target.id : l.target;
      if (!neighbors.has(sId)) neighbors.set(sId, new Set());
      if (!neighbors.has(tId)) neighbors.set(tId, new Set());
      neighbors.get(sId).add(tId);
      neighbors.get(tId).add(sId);
    });

    function isConnected(nodeId, selectedId) {
      if (!selectedId) return true;
      if (nodeId === selectedId) return true;
      return neighbors.get(selectedId)?.has(nodeId) || false;
    }

    function isLinkConnected(link, selectedId) {
      if (!selectedId) return true;
      const sId = typeof link.source === 'object' ? link.source.id : link.source;
      const tId = typeof link.target === 'object' ? link.target.id : link.target;
      return sId === selectedId || tId === selectedId;
    }

    // Update selection visuals
    function updateSelection(selectedId) {
      currentSelectedId = selectedId;

      // Selection ring
      nodeGroups.select('.selection-ring')
        .transition().duration(200)
        .attr('opacity', (n) => (n.id === selectedId ? 1 : 0))
        .attr('r', (n) => getRadius(n, selectedId) + 5);

      // Main circle — selected gets glow, connected stay visible, others dim
      nodeGroups.select('.main-circle')
        .transition().duration(200)
        .attr('r', (n) => getRadius(n, selectedId))
        .attr('filter', (n) => (n.id === selectedId ? 'url(#glow)' : null))
        .attr('stroke-width', (n) => (n.id === selectedId ? 3 : 2))
        .attr('opacity', (n) => (!selectedId || isConnected(n.id, selectedId) ? 1 : 0.4));

      // Label — selected white, connected normal, others subdued
      nodeGroups.select('.node-label')
        .transition().duration(200)
        .attr('fill', (n) => (n.id === selectedId ? '#FFFFFF' : TOKENS.colors.text))
        .attr('opacity', (n) => (!selectedId || isConnected(n.id, selectedId) ? 1 : 0.4));

      // Risk ring dims slightly with unconnected nodes
      nodeGroups.select('.risk-ring')
        .transition().duration(200)
        .attr('opacity', (n) => (!selectedId || isConnected(n.id, selectedId) ? 1 : 0.3));

      // Links — connected links brighten and thicken, others stay visible but subdued
      linkElements
        .transition().duration(200)
        .attr('stroke', (l) => {
          if (l.type === 'user-link') {
            const color = (LINK_TYPES[l.linkType] || { color: TOKENS.colors.accent }).color;
            if (!selectedId) return color;
            return isLinkConnected(l, selectedId) ? color : color + '40';
          }
          if (!selectedId) return l.type === 'hierarchy' ? TOKENS.colors.accent + '50' : TOKENS.colors.textDim + '60';
          if (!isLinkConnected(l, selectedId)) return l.type === 'hierarchy' ? TOKENS.colors.accent + '30' : TOKENS.colors.textDim + '35';
          return l.type === 'hierarchy' ? TOKENS.colors.accent + 'CC' : TOKENS.colors.relationship + '99';
        })
        .attr('stroke-width', (l) => {
          if (l.type === 'user-link') {
            if (!selectedId) return 2.5;
            return isLinkConnected(l, selectedId) ? 3.5 : 1.5;
          }
          if (!selectedId) return l.type === 'hierarchy' ? 2 : 1.2;
          if (!isLinkConnected(l, selectedId)) return l.type === 'hierarchy' ? 1.2 : 0.8;
          return l.type === 'hierarchy' ? 3 : 2.5;
        })
        .attr('opacity', 1);
    }

    // Expose updateSelection for external selectedNodeId changes
    updateSelectionRef.current = updateSelection;

    // Zoom-to-node helper
    function zoomToNode(d) {
      const scale = 1.8;
      const transform = d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(scale)
        .translate(-d.x, -d.y);
      svg.transition().duration(500).ease(d3.easeCubicInOut).call(zoom.transform, transform);
    }

    // Reset zoom helper — fits all nodes into view
    function resetZoom() {
      fitAll(true);
    }

    // Click handler — zoom into the clicked node
    nodeGroups.on('click', (event, d) => {
      event.stopPropagation();
      selectNode(d.id);
      if (onSelectClause) onSelectClause(d.id);
      updateSelection(d.id);
      zoomToNode(d);
    });

    // Click on SVG background to deselect and reset zoom
    svg.on('click', () => {
      selectNode(null);
      updateSelection(null);
      resetZoom();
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

    // Fit-all: compute bounds and zoom to show every node
    function fitAll(animate) {
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      nodes.forEach((n) => {
        const r = getRadius(n, null) + 10;
        if (n.x - r < minX) minX = n.x - r;
        if (n.x + r > maxX) maxX = n.x + r;
        if (n.y - r < minY) minY = n.y - r;
        if (n.y + r > maxY) maxY = n.y + r;
      });

      const graphWidth = maxX - minX;
      const graphHeight = maxY - minY;
      if (graphWidth <= 0 || graphHeight <= 0) return;

      const padding = 60;
      const scale = Math.min(
        (width - padding * 2) / graphWidth,
        (height - padding * 2) / graphHeight,
        1.5
      );
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      const transform = d3.zoomIdentity
        .translate(width / 2, height / 2)
        .scale(scale)
        .translate(-cx, -cy);

      if (animate) {
        svg.transition().duration(500).ease(d3.easeCubicInOut).call(zoom.transform, transform);
      } else {
        svg.call(zoom.transform, transform);
      }
    }

    // Position update function — shared by tick handler and initial render
    function updatePositions() {
      linkElements.each(function (d) {
        const sourceR = getRadius(d.source, currentSelectedId);
        const targetR = getRadius(d.target, currentSelectedId);
        const pts = shortenLine(d.source, d.target, sourceR, targetR, 4);
        d3.select(this)
          .attr('x1', pts.x1)
          .attr('y1', pts.y1)
          .attr('x2', pts.x2)
          .attr('y2', pts.y2);
      });

      // Update ALL node positions (connected get updated by sim, orphans stay at their grid positions)
      nodeGroups.attr('transform', (d) => `translate(${d.x},${d.y})`);
    }

    // Simulation tick — update connected nodes on each tick
    simulation.on('tick', updatePositions);

    // Apply all positions immediately (connected from simulation, orphans from grid)
    updatePositions();
    fitAll(false);

    console.log('[Flowchart] Positioned', connectedNodes.length, 'connected +', orphanNodes.length, 'orphans =', nodes.length, 'total');

    // Expose fitAll for the button
    if (containerRef.current) {
      containerRef.current._fitAll = () => fitAll(true);
    }

    // Cleanup
    return () => {
      simulation.stop();
      if (tiltRef.current.raf) {
        cancelAnimationFrame(tiltRef.current.raf);
        tiltRef.current.raf = null;
      }
    };
  }, [clauses, userLinks]);

  // Sync external selectedNodeId (e.g., from Text tab) into D3 visuals
  useEffect(() => {
    if (updateSelectionRef.current) {
      updateSelectionRef.current(selectedNodeId);
    }
  }, [selectedNodeId]);

  const handleFitAll = useCallback(() => {
    if (containerRef.current?._fitAll) containerRef.current._fitAll();
  }, []);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: TOKENS.colors.bg,
        overflow: 'hidden',
        perspective: '1200px',
      }}
    >
      <svg
        ref={svgRef}
        style={{
          width: '100%',
          height: '100%',
          transform: `rotateX(${tilt.x.toFixed(3)}deg) rotateY(${tilt.y.toFixed(3)}deg)`,
          transformOrigin: '50% 50%',
          willChange: 'transform',
        }}
      />
      {tooltip && <TooltipCard {...tooltip} />}
      <FlowchartControls categories={categories} />

      {/* Fit all + node count — bottom right */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span
          style={{
            fontFamily: TOKENS.fonts.mono,
            fontSize: 11,
            color: TOKENS.colors.textDim,
          }}
        >
          {clauses.length} clauses
        </span>
        <button
          onClick={handleFitAll}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            backgroundColor: TOKENS.colors.bgCard + 'E6',
            border: `1px solid ${TOKENS.colors.border}`,
            borderRadius: TOKENS.radius.sm,
            color: TOKENS.colors.textMuted,
            fontFamily: TOKENS.fonts.body,
            fontSize: 12,
            cursor: 'pointer',
            transition: 'border-color 0.15s, color 0.15s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = TOKENS.colors.accent;
            e.currentTarget.style.color = TOKENS.colors.accent;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = TOKENS.colors.border;
            e.currentTarget.style.color = TOKENS.colors.textMuted;
          }}
        >
          <Icon name="zoom-out" size={14} />
          Fit All
        </button>
      </div>
    </div>
  );
}
