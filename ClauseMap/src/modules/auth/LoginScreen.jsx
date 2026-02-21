import React, { useState } from 'react';
import { TOKENS } from '../../tokens';
import Icon from '../shared/Icon';
import Spinner from '../shared/Spinner';

export default function LoginScreen({ onAuth }) {
  const [activeTab, setActiveTab] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Expect auth methods passed via props or context — we receive them from onAuth
  // The parent wiring will provide login/register/loginWithGoogle
  // For standalone usage, onAuth should be an object with { login, register, loginWithGoogle }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (activeTab === 'signin') {
        await onAuth.login(email, password);
      } else {
        await onAuth.register(email, password);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsGoogleLoading(true);

    try {
      await onAuth.loginWithGoogle();
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const styles = {
    wrapper: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: TOKENS.colors.bg,
      fontFamily: TOKENS.fonts.body,
      padding: '24px',
    },
    logoArea: {
      marginBottom: '12px',
      textAlign: 'center',
    },
    logoRe: {
      color: '#5A6577',
      fontFamily: TOKENS.fonts.mono,
      fontSize: '14px',
    },
    logoParse: {
      fontFamily: TOKENS.fonts.display,
      fontStyle: 'italic',
      fontSize: '32px',
      color: TOKENS.colors.text,
    },
    tagline: {
      textAlign: 'center',
      marginBottom: '8px',
      color: TOKENS.colors.textMuted,
      fontFamily: TOKENS.fonts.body,
      fontSize: '15px',
    },
    taglineSub: {
      textAlign: 'center',
      marginBottom: '32px',
      color: TOKENS.colors.textDim,
      fontFamily: TOKENS.fonts.body,
      fontSize: '13px',
    },
    card: {
      width: '100%',
      maxWidth: '420px',
      background: TOKENS.colors.bgCard,
      border: `1px solid ${TOKENS.colors.border}`,
      borderRadius: TOKENS.radius.lg,
      boxShadow: TOKENS.shadow.lg,
      padding: '32px',
    },
    tabRow: {
      display: 'flex',
      marginBottom: '24px',
      borderBottom: `1px solid ${TOKENS.colors.border}`,
    },
    tab: (isActive) => ({
      flex: 1,
      padding: '12px 0',
      textAlign: 'center',
      fontSize: '14px',
      fontWeight: 600,
      fontFamily: TOKENS.fonts.body,
      color: isActive ? TOKENS.colors.text : TOKENS.colors.textDim,
      borderBottom: isActive ? '2px solid #4A9EFF' : '2px solid transparent',
      background: 'none',
      border: 'none',
      borderBottomStyle: 'solid',
      borderBottomWidth: '2px',
      borderBottomColor: isActive ? '#4A9EFF' : 'transparent',
      cursor: 'pointer',
      transition: 'color 0.2s, border-color 0.2s',
    }),
    inputWrapper: {
      position: 'relative',
      marginBottom: '16px',
    },
    inputIcon: {
      position: 'absolute',
      left: '12px',
      top: '50%',
      transform: 'translateY(-50%)',
      color: TOKENS.colors.textDim,
      pointerEvents: 'none',
    },
    input: (isFocused) => ({
      width: '100%',
      padding: '12px 12px 12px 40px',
      background: '#12161C',
      border: `1px solid ${isFocused ? '#4A9EFF' : '#2A3140'}`,
      borderRadius: TOKENS.radius.md,
      color: TOKENS.colors.text,
      fontSize: '14px',
      fontFamily: TOKENS.fonts.body,
      outline: 'none',
      boxSizing: 'border-box',
      boxShadow: isFocused ? '0 0 0 3px rgba(74, 158, 255, 0.15)' : 'none',
      transition: 'border-color 0.2s, box-shadow 0.2s',
    }),
    submitButton: {
      width: '100%',
      padding: '12px',
      background: '#4A9EFF',
      color: '#FFFFFF',
      border: 'none',
      borderRadius: TOKENS.radius.md,
      fontSize: '14px',
      fontWeight: 600,
      fontFamily: TOKENS.fonts.body,
      cursor: isLoading ? 'not-allowed' : 'pointer',
      opacity: isLoading ? 0.8 : 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      transition: 'background 0.2s, opacity 0.2s',
    },
    dividerRow: {
      display: 'flex',
      alignItems: 'center',
      margin: '20px 0',
      gap: '12px',
    },
    dividerLine: {
      flex: 1,
      height: '1px',
      background: TOKENS.colors.border,
    },
    dividerText: {
      color: TOKENS.colors.textDim,
      fontSize: '12px',
      fontFamily: TOKENS.fonts.body,
    },
    googleButton: {
      width: '100%',
      padding: '12px',
      background: 'transparent',
      border: `1px solid #2A3140`,
      borderRadius: TOKENS.radius.md,
      color: TOKENS.colors.text,
      fontSize: '14px',
      fontWeight: 500,
      fontFamily: TOKENS.fonts.body,
      cursor: isGoogleLoading ? 'not-allowed' : 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '10px',
      transition: 'border-color 0.2s',
    },
    errorText: {
      color: TOKENS.colors.danger,
      fontSize: '13px',
      fontFamily: TOKENS.fonts.body,
      textAlign: 'center',
      marginBottom: '16px',
    },
    footer: {
      maxWidth: '420px',
      marginTop: '24px',
      color: TOKENS.colors.textDim,
      fontSize: '12px',
      fontFamily: TOKENS.fonts.body,
      textAlign: 'center',
      lineHeight: 1.5,
    },
  };

  return (
    <div style={styles.wrapper}>
      {/* Logo */}
      <div style={styles.logoArea}>
        <span style={styles.logoRe}>re:</span>
        <span style={styles.logoParse}>Parse</span>
      </div>

      {/* Tagline */}
      <div style={styles.tagline}>Navigate contracts with clarity.</div>
      <div style={styles.taglineSub}>Demystify, don't advise.</div>

      {/* Auth Card */}
      <div style={styles.card}>
        {/* Tabs */}
        <div style={styles.tabRow}>
          <button
            type="button"
            style={styles.tab(activeTab === 'signin')}
            onClick={() => { setActiveTab('signin'); setError(''); }}
          >
            Sign In
          </button>
          <button
            type="button"
            style={styles.tab(activeTab === 'register')}
            onClick={() => { setActiveTab('register'); setError(''); }}
          >
            Register
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={styles.inputWrapper}>
            <div style={styles.inputIcon}>
              <Icon name="mail" size={16} />
            </div>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
              style={styles.input(emailFocused)}
              disabled={isLoading}
            />
          </div>

          {/* Password */}
          <div style={styles.inputWrapper}>
            <div style={styles.inputIcon}>
              <Icon name="key" size={16} />
            </div>
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              style={styles.input(passwordFocused)}
              disabled={isLoading}
            />
          </div>

          {/* Error */}
          {error && <div style={styles.errorText}>{error}</div>}

          {/* Submit */}
          <button
            type="submit"
            style={styles.submitButton}
            disabled={isLoading}
            onMouseEnter={(e) => { if (!isLoading) e.currentTarget.style.background = '#3A8AE5'; }}
            onMouseLeave={(e) => { if (!isLoading) e.currentTarget.style.background = '#4A9EFF'; }}
          >
            {isLoading ? (
              <>
                <Spinner size={16} color="#FFFFFF" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <Icon name="lock" size={16} style={{ color: '#FFFFFF' }} />
                <span>{activeTab === 'signin' ? 'Sign In' : 'Create Account'}</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div style={styles.dividerRow}>
          <div style={styles.dividerLine} />
          <span style={styles.dividerText}>or</span>
          <div style={styles.dividerLine} />
        </div>

        {/* Google Button */}
        <button
          type="button"
          style={styles.googleButton}
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading}
          onMouseEnter={(e) => { if (!isGoogleLoading) e.currentTarget.style.borderColor = '#3D4A5C'; }}
          onMouseLeave={(e) => { if (!isGoogleLoading) e.currentTarget.style.borderColor = '#2A3140'; }}
        >
          {isGoogleLoading ? (
            <>
              <Spinner size={16} />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <Icon name="google" size={18} />
              <span>Continue with Google</span>
            </>
          )}
        </button>
      </div>

      {/* Footer Disclaimer */}
      <div style={styles.footer}>
        This tool demystifies contracts. It does not provide legal advice.
        Always consult a qualified legal professional.
      </div>
    </div>
  );
}
