
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LoginPage({ onLoginSuccess }) {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    const trimmedId = loginId.trim();

    if (!trimmedId || !password) {
      setErrorMessage('Please enter both Login ID and Password.');
      return;
    }

    setLoading(true);
    setErrorMessage('');

    try {
      // 1. Authenticate user
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          loginId: trimmedId,
          password
        })
      });

      const authData = await loginResponse.json();

      if (!loginResponse.ok) {
        throw new Error(
          authData.message || authData.error || 'Invalid Login ID or Password.'
        );
      }

      if (!authData.token) {
        throw new Error('Authentication token was not received.');
      }

      // 2. Retrieve actual database user profile
      const profileResponse = await fetch('/api/auth/me', {
        method: 'GET',
        headers: {
          Authorization: `${authData.type || 'Bearer'} ${authData.token}`
        }
      });

      const profile = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          profile.message || 'Unable to retrieve user profile.'
        );
      }

      // 3. Verify role
      const role = String(profile.role || authData.role || '')
        .toLowerCase();

      if (role !== 'customer' && role !== 'admin') {
        throw new Error('Your account does not have an authorized role.');
      }

      // 4. Store actual database user information
      const user = {
        id: profile.id,
        username: profile.loginId,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        role,
        token: authData.token,
        tokenType: authData.type || 'Bearer'
      };

      if (onLoginSuccess) {
        onLoginSuccess(user);
      }

      // 5. Navigate according to role
      navigate(role === 'admin' ? '/admin' : '/customer');

    } catch (error) {
      setErrorMessage(
        error.message || 'Unable to connect to the authentication server.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (id) => {
    setLoginId(id);
    setPassword('');
    setErrorMessage('');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon-badge">🛡️</div>
          <h2>Aegis Assurance Portal</h2>
          <p>Enter your authorized credentials to continue</p>
        </div>

        {errorMessage && (
          <div className="error-banner" style={{ marginBottom: '20px' }}>
            <span>⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="login-form">
          <div className="form-group">
            <label htmlFor="login-id-input">Login ID</label>
            <input
              id="login-id-input"
              type="text"
              className="input-field"
              placeholder="Enter your Login ID"
              value={loginId}
              onChange={(e) => {
                setLoginId(e.target.value);
                setErrorMessage('');
              }}
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password-input">Password</label>
            <input
              id="password-input"
              type="password"
              className="input-field"
              placeholder="Enter your Password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrorMessage('');
              }}
              required
            />
          </div>

          <button
            id="submit-login-btn"
            type="submit"
            className="btn btn-primary"
            style={{ padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Signing In...' : 'Sign In to Portal →'}
          </button>
        </form>

        <div className="test-credentials-box">
          <h4>Demo Test Credentials (Click to fill)</h4>
          <div className="cred-pills">
            <div
              className="cred-pill"
              onClick={() => handleQuickFill('123')}
            >
              <span>Customer Demo</span>
              <code>123</code>
            </div>

            <div
              className="cred-pill"
              onClick={() => handleQuickFill('2400030001')}
            >
              <span>Employee / Admin Demo</span>
              <code>2400030001</code>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: '24px' }}>
          <button
            onClick={() => navigate('/')}
            className="btn btn-secondary btn-sm"
            type="button"
          >
            ← Return to Home Page
          </button>
        </div>
      </div>
    </div>
  );
}
