import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../api';
import { signInWithGooglePopup } from '../utils/firebase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch user profile on mount if token exists
  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/profile');
        if (res.data.success) {
          setUser(res.data.user);
        }
      } catch (err) {
        console.error('Failed to load profile:', err.message);
        // Clean credentials on failure
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Normal login
  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password }, { timeout: 30000 });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        return { success: true };
      }
    } catch (err) {
      if (err.response?.status === 403 && err.response?.data?.requiresVerification) {
        return {
          success: false,
          requiresVerification: true,
          email: err.response.data.email,
          deliveryFailed: err.response.data.otpSent === false,
          message: err.response.data.message
        };
      }
      return {
        success: false,
        message: err.response?.data?.message || 'Login failed. Please check your credentials.',
      };
    }
  };

  // Normal registration
  const register = async (name, username, email, password) => {
    try {
      const res = await api.post('/auth/register', { name, username, email, password }, { timeout: 30000 });
      if (res.data.success) {
        return {
          success: true,
          requiresVerification: true,
          email: res.data.email || email,
          deliveryFailed: res.data.otpSent === false,
          message: res.data.message
        };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT'
          ? 'Registration took too long. Try logging in first in case your account was created.'
          : 'Could not reach the registration service. Please try again.'),
      };
    }
  };

  // Verify OTP
  const verifyOtp = async (email, otp) => {
    try {
      const res = await api.post('/auth/verify-otp', { email, otp });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        return { success: true };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Invalid or expired OTP.',
      };
    }
  };

  // Resend OTP
  const resendOtp = async (email) => {
    try {
      const res = await api.post('/auth/resend-otp', { email }, { timeout: 30000 });
      if (res.data.success) {
        return {
          success: true,
          message: res.data.message
        };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Failed to resend OTP.',
      };
    }
  };

  // Google Login API using Firebase
  const googleSignIn = async () => {
    try {
      const result = await signInWithGooglePopup();
      const idToken = await result.user.getIdToken();
      const res = await api.post('/auth/google', { idToken });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        return { success: true };
      }
    } catch (err) {
      console.error('Firebase Google Auth Error:', err);
      return {
        success: false,
        message: err.response?.data?.message || err.message || 'Google Sign-In failed.',
      };
    }
  };

  // Update profile
  const updateProfile = async (formData) => {
    try {
      const res = await api.put('/auth/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (res.data.success) {
        setUser(res.data.user);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        return { success: true };
      }
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Profile update failed.',
      };
    }
  };

  // Logout
  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.error('Logout request error:', err.message);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        verifyOtp,
        resendOtp,
        googleSignIn,
        updateProfile,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
