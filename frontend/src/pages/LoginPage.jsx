import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', {
        replace: true,
      });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = isRegisterMode ? '/auth/register' : '/auth/login';
      const payload = isRegisterMode
        ? { name, email, password, phone }
        : { email, password };

      const response = await apiClient.post(endpoint, payload);
      const { user, token: authToken } = response.data;
      login(user, authToken);

      navigate(user.role === 'doctor' ? '/doctor' : '/my-appointments', {
        replace: true,
      });
    } catch (err) {
      const serverMessage =
        err.response?.data?.message ||
        'Authentication failed. Please check your details.';
      setError(serverMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="card auth-card">
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h1>{isRegisterMode ? 'Create Patient Account' : 'MediSlot Login'}</h1>
            <p className="subtitle">
              {isRegisterMode
                ? 'Register to book and track clinic appointments'
                : 'Sign in with your patient or doctor account'}
            </p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-grid">
          {isRegisterMode && (
            <div className="field">
              <label htmlFor="name">Full Name</label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Diya Joshi"
                required
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          {isRegisterMode && (
            <div className="field">
              <label htmlFor="phone">Phone (10 digits)</label>
              <input
                id="phone"
                type="tel"
                pattern="\d{10}"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                required
              />
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : isRegisterMode
              ? 'Register & Continue'
              : 'Sign In'}
          </button>
        </form>

        <div className="auth-toggle">
          {isRegisterMode ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setError('');
                  setIsRegisterMode(false);
                }}
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New patient at MediSlot?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setError('');
                  setIsRegisterMode(true);
                }}
              >
                Register here
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
