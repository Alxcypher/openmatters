import { useState, useCallback } from 'react';

export function useFlowchart() {
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  const selectNode = useCallback((id) => setSelectedNodeId(id), []);
  const resetView = useCallback(() => {
    setSelectedNodeId(null);
    setZoomLevel(1);
  }, []);

  return { selectedNodeId, selectNode, zoomLevel, setZoomLevel, resetView };
}
