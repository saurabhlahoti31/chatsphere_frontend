import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { RiDiscussFill } from 'react-icons/ri';

const ResetPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [step, setStep] = useState(1); // 1 = request reset token, 2 = enter token and new password
  const [generatedToken, setGeneratedToken] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const navigate = useNavigate();

  const handleRequestToken = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please provide your email');
      return;
    }
    setError('');
    setMessage('');
    setIsSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.success) {
        setGeneratedToken(res.data.resetToken);
        setToken(res.data.resetToken); // Autofill token for convenience
        setMessage(res.data.message);
        setStep(2);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset request failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!token || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setMessage('');
    setIsSubmitting(true);
    try {
      const res = await api.post(`/auth/reset-password/${token}`, { password });
      if (res.data.success) {
        setMessage(res.data.message);
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass-panel animate-scale-up">
        <div className="auth-header">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <RiDiscussFill size={52} color="var(--brand)" />
          </div>
          <h1>Reset Password</h1>
          <p>Recover access to your ChatSphere account</p>
        </div>

        {error && (
          <div style={{
            backgroundColor: 'rgba(242, 63, 67, 0.1)',
            border: '1px solid var(--text-danger)',
            color: 'var(--text-danger)',
            padding: '12px',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '20px',
            fontSize: '14px'
          }}>
            {error}
          </div>
        )}

        {message && (
          <div style={{
            backgroundColor: 'rgba(35, 165, 90, 0.1)',
            border: '1px solid var(--text-positive)',
            color: 'var(--text-positive)',
            padding: '12px',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '20px',
            fontSize: '14px'
          }}>
            {message}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequestToken} className="flex-col gap-md">
            <div className="flex-col gap-sm">
              <label style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Email Address
              </label>
              <input
                type="email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={isSubmitting}>
              {isSubmitting ? 'Requesting...' : 'Request Reset Link'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="flex-col gap-md">
            {generatedToken && (
              <div style={{
                background: 'var(--bg-tertiary)',
                padding: '12px',
                borderRadius: 'var(--border-radius-md)',
                fontSize: '12px',
                border: '1px dashed var(--border-color)',
                wordBreak: 'break-all'
              }}>
                <strong>Debug Token (Copy this):</strong>
                <div style={{ userSelect: 'all', marginTop: '4px', color: 'var(--brand)', fontWeight: 'bold' }}>{generatedToken}</div>
              </div>
            )}

            <div className="flex-col gap-sm">
              <label style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Reset Token
              </label>
              <input
                type="text"
                className="input-field"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token here"
                required
              />
            </div>

            <div className="flex-col gap-sm">
              <label style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                New Password
              </label>
              <input
                type="password"
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <div className="flex-col gap-sm">
              <label style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                Confirm New Password
              </label>
              <input
                type="password"
                className="input-field"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={isSubmitting}>
              {isSubmitting ? 'Resetting...' : 'Change Password'}
            </button>
          </form>
        )}

        <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          Remember your password? <Link to="/login" style={{ color: 'var(--text-link)' }}>Log In</Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
