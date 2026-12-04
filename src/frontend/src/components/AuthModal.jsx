import React, { useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function AuthModal({ onClose, onSuccess }) {
  const { login, register, authApi, offlineMode, showToast } = useApp();
  const [mode, setMode] = useState('login'); // login | register | forgot
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('participant@xyzevents.com');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [role, setRole] = useState('Participant');

  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const quickFill = (demoEmail) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        onSuccess?.(u);
        onClose();
      } else if (mode === 'register') {
        const u = await register({ fullName, email, password, organization, city, role });
        onSuccess?.(u);
        onClose();
      } else if (mode === 'forgot') {
        if (!resetSent) {
          if (offlineMode) {
            setResetToken('DEMO-RESET-TOKEN-2026');
            setResetSent(true);
            showToast('Reset token generated (Offline Preview).');
          } else {
            const res = await authApi.forgotPassword(email);
            setResetToken(res.resetToken || '');
            setResetSent(true);
            showToast('Password reset token generated.');
          }
        } else {
          if (!offlineMode) {
            await authApi.resetPassword({ email, token: resetToken, newPassword });
          }
          showToast('Password reset complete. You can sign in now.');
          setMode('login');
          setResetSent(false);
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="brand-mark indigo">
              <ShieldCheck size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>
                {mode === 'login'
                  ? 'Sign in to EventFlow'
                  : mode === 'register'
                  ? 'Create Your Account'
                  : 'Reset Password'}
              </h3>
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                XYZ Events Pvt. Ltd. — Role-Based Access
              </span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Quick 1-click Demo Role Selector */}
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: 10,
            marginBottom: 16
          }}
        >
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
            QUICK FILL CAPSTONE ROLES
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => quickFill('admin@xyzevents.com')}
            >
              Super Admin
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => quickFill('organiser@xyzevents.com')}
            >
              Event Organiser
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => quickFill('participant@xyzevents.com')}
            >
              Participant
            </button>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: '#fef2f2',
              color: '#b91c1c',
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: '0.84rem',
              marginBottom: 14
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          {mode === 'register' && (
            <>
              <div className="form-field full">
                <label>Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Verma"
                />
              </div>
              <div className="form-field">
                <label>Organization</label>
                <input
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="XYZ / Wipro"
                />
              </div>
              <div className="form-field">
                <label>Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="Participant">Participant</option>
                  <option value="EventOrganiser">Event Organiser</option>
                </select>
              </div>
            </>
          )}

          <div className="form-field full">
            <label>Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@xyzevents.com"
            />
          </div>

          {mode !== 'forgot' && (
            <div className="form-field full">
              <label>Password</label>
              <input
                type="password"
                required={!offlineMode}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  offlineMode && mode === 'login'
                    ? 'Optional in Offline Preview mode'
                    : 'Enter password'
                }
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="form-field full">
              <label>City</label>
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Bengaluru" />
            </div>
          )}

          {mode === 'forgot' && resetSent && (
            <>
              <div className="form-field full">
                <label>Reset Token</label>
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div className="form-field full">
                <label>New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 chars with upper, lower, digit"
                />
              </div>
            </>
          )}

          <div className="form-field full" style={{ marginTop: 4 }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                ? 'Create Account'
                : resetSent
                ? 'Confirm New Password'
                : 'Send Reset Token'}
            </button>
          </div>
        </form>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 16,
            fontSize: '0.82rem',
            color: '#64748b'
          }}
        >
          {mode === 'login' ? (
            <>
              <button
                type="button"
                className="nav-link"
                style={{ padding: 0 }}
                onClick={() => {
                  setMode('forgot');
                  setError('');
                }}
              >
                <KeyRound size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                Forgot Password?
              </button>
              <button
                type="button"
                className="nav-link"
                style={{ padding: 0, color: '#5b4fe9' }}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                New here? Register
              </button>
            </>
          ) : (
            <button
              type="button"
              className="nav-link"
              style={{ padding: 0, color: '#5b4fe9' }}
              onClick={() => {
                setMode('login');
                setResetSent(false);
                setError('');
              }}
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
