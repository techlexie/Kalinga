import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Home from './pages/Home'
import { supabase } from './supabaseClient'

function Join({ user }) {
  localStorage.setItem('invite', useParams().token)
  return <Navigate to={user ? '/' : '/signup'} replace />
}

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (loading) return <p className="p-8 text-center">Loading…</p>

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={user ? <Dashboard user={user} /> : <Home user={null} />} />
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Auth key="login" mode="login" />} />
        <Route path="/signup" element={user ? <Navigate to="/" replace /> : <Auth key="signup" mode="signup" />} />
        <Route path="/join/:token" element={<Join user={user} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}