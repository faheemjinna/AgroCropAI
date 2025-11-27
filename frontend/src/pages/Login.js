import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FiMail, FiLock, FiUser, FiSun, FiMoon } from 'react-icons/fi';
import '../App.css';

const Login = () => {
  const [formData, setFormData] = useState({
    emailOrUsername: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const { login } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Clear error when user starts typing
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
  };

  const validate = () => {
    const newErrors = {};
    
    if (!formData.emailOrUsername) {
      newErrors.emailOrUsername = 'Email or username is required';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) {
      return;
    }

    const result = await login(formData.emailOrUsername, formData.password);
    if (result.success) {
      navigate('/dashboard');
    }
  };

  return (
    <div 
      style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '20px',
        position: 'relative',
        zIndex: 1,
        background: 'var(--earth-gradient)'
      }}
    >
      {/* Theme Toggle Button */}
      <button
        onClick={toggleTheme}
        style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 1000,
          background: 'var(--bg-secondary)',
          border: '2px solid var(--border-color)',
          borderRadius: '10px',
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          cursor: 'pointer',
          color: 'var(--text-primary)',
          fontSize: '14px',
          fontWeight: '600',
          boxShadow: '0 4px 12px var(--shadow)',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = 'var(--green-gradient-light)';
          e.currentTarget.style.borderColor = 'var(--primary-green)';
          e.currentTarget.style.transform = 'translateY(-2px)';
          e.currentTarget.style.boxShadow = '0 6px 20px var(--shadow-green)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = 'var(--bg-secondary)';
          e.currentTarget.style.borderColor = 'var(--border-color)';
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = '0 4px 12px var(--shadow)';
        }}
        aria-label="Toggle theme"
      >
        {isDarkMode ? <FiSun size={18} /> : <FiMoon size={18} />}
        <span>{isDarkMode ? 'Light' : 'Dark'}</span>
      </button>

      <div 
        className="card" 
        style={{ maxWidth: '450px', width: '100%' }}
      >
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div 
            style={{
              width: '72px',
              height: '72px',
              margin: '0 auto 20px',
              background: 'var(--bg-secondary)',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 16px var(--shadow-green)',
              padding: '8px',
              border: '1px solid var(--border-color)'
            }}
          >
            <img src="/img_logo_min.png" alt="AgroCropAI Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <h1 
            style={{ 
              marginBottom: '10px',
              background: 'var(--green-gradient)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              fontSize: '32px',
              fontWeight: '700',
              letterSpacing: '-0.5px'
            }}
          >
            AgroCropAI
          </h1>
          <p 
            style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '5px' }}
          >
            Smart Farming Solutions
          </p>
        </div>
        <h2 
          style={{ 
            textAlign: 'center', 
            marginBottom: '35px', 
            color: 'var(--text-primary)',
            fontSize: '24px',
            fontWeight: '600'
          }}
        >
          Welcome Back
        </h2>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="emailOrUsername">
              <FiUser size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Email or Username
            </label>
            <input
              type="text"
              id="emailOrUsername"
              name="emailOrUsername"
              value={formData.emailOrUsername}
              onChange={handleChange}
              placeholder="Enter your email or username"
              autoComplete="username"
            />
            {errors.emailOrUsername && <div className="error">{errors.emailOrUsername}</div>}
          </div>

          <div className="form-group">
            <label htmlFor="password">
              <FiLock size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Enter your password"
            />
            {errors.password && <div className="error">{errors.password}</div>}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block"
          >
            Login
          </button>
        </form>

        <p 
          style={{ textAlign: 'center', marginTop: '20px', color: 'var(--text-secondary)' }}
        >
          Don't have an account?{' '}
          <Link to="/signup" className="link">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
