import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { RiDiscussFill, RiMailCheckLine, RiTimerLine } from 'react-icons/ri';

const VerifyOtpPage = () => {
  const location = useLocation();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState(location.state?.deliveryFailed
    ? 'Your account was created, but we could not send the code. Use Resend OTP to try again.'
    : '');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const { verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();

  // Retrieve email from router state
  const email = location.state?.email || '';

  const inputRefs = useRef([]);

  // If email is not passed in state, redirect to login
  useEffect(() => {
    if (!email) {
      navigate('/login');
    }
  }, [email, navigate]);

  // Countdown timer for Resend OTP button
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Handle single digit input change
  const handleChange = (index, value) => {
    if (isNaN(value)) return; // Allow only numbers

    const newOtp = [...otp];
    // Keep only the last character entered
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto-focus next input if value was entered
    if (value && index < 5) {
      inputRefs.current[index + 1].focus();
    }
  };

  // Handle keypress (like backspace to go to previous input)
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  // Handle paste events
  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pasteData)) {
      const pasteArray = pasteData.split('');
      setOtp(pasteArray);
      // Focus the last input field
      inputRefs.current[5].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter all 6 digits of the OTP.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setIsSubmitting(true);

    const result = await verifyOtp(email, fullOtp);
    setIsSubmitting(false);

    if (result && result.success) {
      setSuccessMsg('Email verified successfully! Redirecting...');
      setTimeout(() => {
        navigate('/');
      }, 1500);
    } else {
      setError(result?.message || 'Verification failed. Please try again.');
    }
  };

  const handleResend = async () => {
    if (countdown > 0) return;

    setError('');
    setSuccessMsg('');
    const result = await resendOtp(email);

    if (result && result.success) {
      setSuccessMsg(result.message);
      setCountdown(60);
    } else {
      setError(result?.message || 'Failed to resend OTP.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card glass-panel animate-scale-up">
        <div className="auth-header">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <RiMailCheckLine size={52} color="var(--brand)" />
          </div>
          <h1>Verify Your Email</h1>
          <p>We've sent a 6-digit OTP code to</p>
          <span style={{ fontWeight: '600', color: 'var(--text-normal)', fontSize: '14px' }}>
            {email}
          </span>
        </div>


        {error && (
          <div style={{
            backgroundColor: 'rgba(242, 63, 67, 0.1)',
            border: '1px solid var(--text-danger)',
            color: 'var(--text-danger)',
            padding: '12px',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '20px',
            fontSize: '14px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        {successMsg && (
          <div style={{
            backgroundColor: 'rgba(35, 165, 90, 0.1)',
            border: '1px solid rgb(35, 165, 90)',
            color: 'rgb(35, 165, 90)',
            padding: '12px',
            borderRadius: 'var(--border-radius-md)',
            marginBottom: '20px',
            fontSize: '14px',
            textAlign: 'center'
          }}>
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex-col gap-lg">
          <div
            className="flex gap-sm justify-center"
            onPaste={handlePaste}
            style={{ margin: '15px 0' }}
          >
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="otp-input"
                required
              />
            ))}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px' }}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Verifying...' : 'Verify Code'}
          </button>
        </form>

        <div style={{ marginTop: '25px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          {countdown > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
              <RiTimerLine /> Resend code in <strong style={{ color: 'var(--text-normal)' }}>{countdown}s</strong>
            </div>
          ) : (
            <button
              onClick={handleResend}
              style={{
                color: 'var(--brand)',
                fontWeight: '600',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: '0'
              }}
            >
              Resend OTP
            </button>
          )}
        </div>

        <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: 'var(--text-muted)' }}>
          Back to <Link to="/login" style={{ color: 'var(--text-link)' }}>Log In</Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyOtpPage;
