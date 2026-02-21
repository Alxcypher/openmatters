import React, { useRef, useEffect, useCallback } from 'react';
import * as d3 from 'd3';
import { TOKENS } from '../../tokens';

function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max) + '...' : str;
}

function worstSeverity(conflicts) {
  if (!conflicts || conflicts.length === 0) return 'none';
  if (conflicts.some(c => c.severity === 'conflict')) return 'conflict';
  if (conflicts.some(c => c.severity === 'warning')) return 'warning';
  return 'info';
}

function severityColor(severity) {
  switch (severity) {
    case 'conflict': return '#F87171';
    case 'warning': return '#FBBF24';
    default: return '#34D399';
  }
}

export default function ConnectionMap({ connections, contracts, onSelectConnection }) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const simulationRef = useRef(null);

  const buildGraph = useCallback(() => {
    if (!containerRef.current || !contracts || contracts.length === 0) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Clear previous SVG contents
    d3.select(svgRef.current).selectAll('*').remove();

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    // Root group for zoom/pan
    const g = svg.append('g');

    // Zoom behavior
    const zoom = d3.zoom()
      .scaleExtent([0.3, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });
    svg.call(zoom);

    // Build nodes from contracts
    const nodes = contracts.map((contract, i) => ({
      id: contract.id,
      title: contract.title,
      clauseCount: contract.parsed?.clauses?.length || 0,
      x: width / 2 + (i - contracts.length / 2) * 200,
      y: height / 2,
    }));

    // Build links from connections
    const links = (connections || []).map(conn => {
      const worst = worstSeverity(conn.conflicts);
      const conflictCount = conn.conflicts ? conn.conflicts.length : 0;
      return {
        source: conn.contractA.id,
        target: conn.contractB.id,
        connection: conn,
        severity: worst,
        color: severityColor(worst),
        conflictCount,
        label: conflictCount > 0 ? `${conflictCount} conflict${conflictCount !== 1 ? 's' : ''}` : 'No conflicts',
      };
    });

    // Force simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id).distance(250))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2));

    simulationRef.current = simulation;

    // Draw edges
    const linkGroup = g.append('g').attr('class', 'links');

    const linkLines = linkGroup.selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', d => d.color)
      .attr('stroke-width', 3)
      .attr('cursor', 'pointer')
      .on('click', (_event, d) => {
        if (onSelectConnection) onSelectConnection(d.connection);
      });

    // Edge labels (badges at midpoint)
    const linkLabels = linkGroup.selectAll('g.link-label')
      .data(links)
      .join('g')
      .attr('class', 'link-label')
      .attr('cursor', 'pointer')
      .on('click', (_event, d) => {
        if (onSelectConnection) onSelectConnection(d.connection);
      });

    linkLabels.append('rect')
      .attr('rx', 10)
      .attr('ry', 10)
      .attr('fill', TOKENS.colors.bgElevated)
      .attr('stroke', d => d.color)
      .attr('stroke-width', 1);

    linkLabels.append('text')
      .text(d => d.label)
      .attr('fill', d => d.color)
      .attr('font-size', '11px')
      .attr('font-family', TOKENS.fonts.body)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central');

    // Measure label widths and size the rects
    linkLabels.each(function () {
      const group = d3.select(this);
      const textEl = group.select('text').node();
      const bbox = textEl.getBBox();
      group.select('rect')
        .attr('x', -(bbox.width / 2 + 8))
        .attr('y', -(bbox.height / 2 + 4))
        .attr('width', bbox.width + 16)
        .attr('height', bbox.height + 8);
    });

    // Draw nodes
    const nodeGroup = g.append('g').attr('class', 'nodes');

    const nodeGs = nodeGroup.selectAll('g.node')
      .data(nodes)
      .join('g')
      .attr('class', 'node')
      .attr('cursor', 'grab');

    // Circle
    nodeGs.append('circle')
      .attr('r', 50)
      .attr('fill', TOKENS.colors.bgElevated)
      .attr('stroke', TOKENS.colors.accent)
      .attr('stroke-width', 2);

    // Title text (truncated)
    nodeGs.append('text')
      .text(d => truncate(d.title, 20))
      .attr('fill', TOKENS.colors.text)
      .attr('font-size', '12px')
      .attr('font-family', TOKENS.fonts.body)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('dy', '-6');

    // Clause count text
    nodeGs.append('text')
      .text(d => `${d.clauseCount} clauses`)
      .attr('fill', TOKENS.colors.textMuted)
      .attr('font-size', '10px')
      .attr('font-family', TOKENS.fonts.body)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('dy', '10');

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

    nodeGs.call(drag);

    // Tick updates
    simulation.on('tick', () => {
      linkLines
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      linkLabels
        .attr('transform', d => {
          const mx = (d.source.x + d.target.x) / 2;
          const my = (d.source.y + d.target.y) / 2;
          return `translate(${mx},${my})`;
        });

      nodeGs
        .attr('transform', d => `translate(${d.x},${d.y})`);
    });
  }, [connections, contracts, onSelectConnection]);

  useEffect(() => {
    buildGraph();
    return () => {
      if (simulationRef.current) {
        simulationRef.current.stop();
      }
    };
  }, [buildGraph]);

  // Rebuild on resize
  useEffect(() => {
    const handleResize = () => buildGraph();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [buildGraph]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        height: '400px',
        background: TOKENS.colors.bgCard,
        border: `1px solid ${TOKENS.colors.border}`,
        borderRadius: TOKENS.radius.md,
        overflow: 'hidden',
      }}
    >
      <svg ref={svgRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
}
