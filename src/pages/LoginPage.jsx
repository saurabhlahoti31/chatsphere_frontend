import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { RiDiscussFill, RiEyeLine, RiEyeOffLine, RiSunLine, RiMoonLine, RiHome4Line, RiGoogleFill } from 'react-icons/ri';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, googleSignIn } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleGoogleClick = async () => {
    setError('');
    setIsSubmitting(true);
    const result = await googleSignIn();
    setIsSubmitting(false);
    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    setError('');
    setIsSubmitting(true);
    const result = await login(email, password);
    setIsSubmitting(false);
    if (result.success) {
      navigate('/');
    } else if (result.requiresVerification) {
      navigate('/verify-otp', { state: { email: result.email, deliveryFailed: result.deliveryFailed } });
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="auth-container" style={{ position: 'relative' }}>
      <Link
        to="/"
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          color: 'var(--text-normal)',
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 4px 10px var(--shadow-color)',
          zIndex: 100,
          transition: 'all 0.2s ease',
          textDecoration: 'none'
        }}
        title="Go to Home"
      >
        <RiHome4Line size={20} />
      </Link>
      <button
        type="button"
        onClick={toggleTheme}
        style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          color: 'var(--text-normal)',
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 4px 10px var(--shadow-color)',
          zIndex: 100,
          transition: 'all 0.2s ease'
        }}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      >
        {theme === 'dark' ? <RiSunLine size={20} /> : <RiMoonLine size={20} />}
      </button>
      <div className="auth-card glass-panel animate-scale-up">
        <div className="auth-header">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <RiDiscussFill size={52} color="var(--brand)" />
          </div>
          <h1>Welcome Back</h1>
          <p>We're so excited to see you again!</p>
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

        <form onSubmit={handleSubmit} className="flex-col gap-md">
          <div className="flex-col gap-sm">
            <label style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Email Address <span style={{ color: 'var(--text-danger)' }}>*</span>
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative' }}>
            <label style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Password <span style={{ color: 'var(--text-danger)' }}>*</span>
            </label>
            <div style={{ position: 'relative', width: '100%' }}>
              <input
                type={showPassword ? "text" : "password"}
                className="input-field"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{ width: '100%', paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {showPassword ? <RiEyeOffLine size={20} /> : <RiEyeLine size={20} />}
              </button>
            </div>
            <Link to="/reset-password" style={{ fontSize: '12px', color: 'var(--text-link)', alignSelf: 'flex-start' }}>
              Forgot your password?
            </Link>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={isSubmitting}>
            {isSubmitting ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        {import.meta.env.VITE_FIREBASE_API_KEY && (
          <>
            <div className="auth-divider">or</div>

            <button
              type="button"
              onClick={handleGoogleClick}
              className="google-btn animate-fade-in"
              disabled={isSubmitting}
              style={{ width: '100%' }}
            >
              <RiGoogleFill size={20} />
              Continue with Google
            </button>
          </>
        )}



        <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          Need an account? <Link to="/register" style={{ color: 'var(--text-link)' }}>Register</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;

