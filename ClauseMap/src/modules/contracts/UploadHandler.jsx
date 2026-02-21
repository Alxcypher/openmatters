import React, { useState, useRef } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import Spinner from '../shared/Spinner';

export default function UploadHandler({ onUpload, isLoading, loadingStatus, compact }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer?.files;
    if (files && files.length > 0 && !isLoading) {
      onUpload(files[0]);
    }
  };

  const handleClick = () => {
    if (!isLoading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
    }
    // Reset so the same file can be re-selected
    e.target.value = '';
  };

  const borderColor = isDragOver ? TOKENS.colors.accent : TOKENS.colors.border;
  const bgColor = isDragOver ? TOKENS.colors.accentGlow : 'transparent';

  const styles = {
    zone: {
      border: `2px dashed ${borderColor}`,
      borderRadius: TOKENS.radius.lg,
      padding: compact ? '16px 24px' : '48px 24px',
      display: 'flex',
      flexDirection: compact ? 'row' : 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: compact ? '12px' : '12px',
      cursor: isLoading ? 'default' : 'pointer',
      background: bgColor,
      transition: 'border-color 0.2s, background 0.2s',
      textAlign: 'center',
    },
    icon: {
      color: TOKENS.colors.textDim,
    },
    primaryText: {
      color: TOKENS.colors.text,
      fontSize: compact ? '14px' : '16px',
      fontWeight: 500,
      fontFamily: TOKENS.fonts.body,
      margin: 0,
    },
    secondaryText: {
      color: TOKENS.colors.textMuted,
      fontSize: '13px',
      fontFamily: TOKENS.fonts.body,
      margin: 0,
    },
    supportText: {
      color: TOKENS.colors.textDim,
      fontSize: '12px',
      fontFamily: TOKENS.fonts.body,
      margin: 0,
    },
    loadingText: {
      color: TOKENS.colors.accent,
      fontSize: '14px',
      fontWeight: 500,
      fontFamily: TOKENS.fonts.body,
    },
  };

  return (
    <div
      style={styles.zone}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.pdf,.doc,.docx"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {isLoading ? (
        <>
          <Spinner size={compact ? 18 : 24} />
          <span style={styles.loadingText}>{loadingStatus}</span>
        </>
      ) : compact ? (
        <>
          <Icon name="upload" size={20} style={styles.icon} />
          <span style={styles.primaryText}>Upload another contract</span>
        </>
      ) : (
        <>
          <Icon name="upload" size={40} style={styles.icon} />
          <p style={styles.primaryText}>Drop a contract here</p>
          <p style={styles.secondaryText}>or click to browse</p>
          <p style={styles.supportText}>Supports .txt, .pdf, .doc, .docx</p>
        </>
      )}
    </div>
  );
}
