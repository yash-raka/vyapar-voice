import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import AdminPanel from './pages/AdminPanel'
import BillingScreen from './pages/BillingScreen'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/"        element={<Navigate to="/login" replace />} />
        <Route path="/login"   element={<Login />} />
        <Route path="/admin"   element={
          <ProtectedRoute role="admin">
            <AdminPanel />
          </ProtectedRoute>
        } />
        <Route path="/billing" element={
          <ProtectedRoute role="billing">
            <BillingScreen />
          </ProtectedRoute>
        } />
        <Route path="*"        element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  )
}
