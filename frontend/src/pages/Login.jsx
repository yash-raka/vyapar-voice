import React, { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const [selectedRole, setSelectedRole] = useState(null)
  const [username,     setUsername]     = useState('')
  const [password,     setPassword]     = useState('')
  const [loading,      setLoading]      = useState(false)
  const [error,        setError]        = useState('')

  const handleRoleSelect = (role) => {
    setSelectedRole(role)
    setUsername(role === 'admin' ? 'admin' : 'billing')
    setPassword('')
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(username, password)
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      {/* Background orbs */}
      <div className="bg-orb orb-1" />
      <div className="bg-orb orb-2" />
      <div className="bg-orb orb-3" />

      <div className="login-container">
        {/* Logo / Title */}
        <div className="login-logo">
          <div className="logo-icon">🏪</div>
          <h1 className="logo-title">VoiceBill</h1>
          <p className="logo-sub">Wholesale Billing System</p>
        </div>

        {/* Role selection */}
        {!selectedRole ? (
          <div className="role-select">
            <p className="role-prompt">Select your role to continue</p>
            <div className="role-cards">
              <button
                id="role-admin-btn"
                className="role-card"
                onClick={() => handleRoleSelect('admin')}
              >
                <span className="role-card-icon">⚙️</span>
                <span className="role-card-title">Admin</span>
                <span className="role-card-desc">Manage items &amp; rates</span>
              </button>
              <button
                id="role-billing-btn"
                className="role-card role-card-billing"
                onClick={() => handleRoleSelect('billing')}
              >
                <span className="role-card-icon">🎙️</span>
                <span className="role-card-title">Billing</span>
                <span className="role-card-desc">Take orders &amp; print bills</span>
              </button>
            </div>
          </div>
        ) : (
          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-form-header">
              <button
                type="button"
                className="back-btn"
                onClick={() => { setSelectedRole(null); setError('') }}
              >← Back</button>
              <span className={`role-badge ${selectedRole}`}>
                {selectedRole === 'admin' ? '⚙️ Admin' : '🎙️ Billing'}
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="login-username">Username</label>
              <input
                id="login-username"
                type="text"
                className="form-input"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="Enter username"
                required
                autoComplete="username"
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-input"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                autoComplete="current-password"
              />
            </div>

            {error && <div className="form-error">{error}</div>}

            <button
              id="login-submit-btn"
              type="submit"
              className="btn btn-primary btn-full"
              disabled={loading}
            >
              {loading ? 'Logging in…' : `Login as ${selectedRole === 'admin' ? 'Admin' : 'Billing'}`}
            </button>

            <p className="login-hint">
              Default: <code>{selectedRole}</code> / <code>{selectedRole === 'admin' ? 'admin123' : 'bill123'}</code>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
