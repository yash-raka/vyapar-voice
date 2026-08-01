import React, { createContext, useContext, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import client from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vb_user')) } catch { return null }
  })
  const navigate = useNavigate()

  const login = useCallback(async (username, password) => {
    const res = await client.post('/auth/login', { username, password })
    const data = res.data
    localStorage.setItem('vb_token', data.token)
    localStorage.setItem('vb_user', JSON.stringify(data))
    setUser(data)
    if (data.role === 'admin')   navigate('/admin')
    if (data.role === 'billing') navigate('/billing')
    return data
  }, [navigate])

  const logout = useCallback(() => {
    localStorage.removeItem('vb_token')
    localStorage.removeItem('vb_user')
    setUser(null)
    navigate('/login')
  }, [navigate])

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
