import React from 'react';
import { TOKENS } from '../../tokens';

// Inject keyframes once
let injected = false;
function injectKeyframes() {
  if (injected) return;
  const style = document.createElement('style');
  style.textContent = `@keyframes reparse-spin { to { transform: rotate(360deg); } }`;
  document.head.appendChild(style);
  injected = true;
}

export default function Spinner({ size = 24, color = TOKENS.colors.accent }) {
  injectKeyframes();
  return (
    <div style={{
      width: size, height: size,
      border: `2px solid ${color}33`,
      borderTopColor: color,
      borderRadius: '50%',
      animation: 'reparse-spin 0.8s linear infinite'
    }} />
  );
}
