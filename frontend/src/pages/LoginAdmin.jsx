import { useEffect, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import { supabase } from '../config/supabase'
import { useAuth } from '../context/AuthContext'
import { getErrorInfo, loginAdmin } from '../services/authService'
import { Link } from 'react-router-dom'
import '../styles/auth.css'

function formatCountdown(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0')
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function LoginAdmin() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [lockUntil, setLockUntil] = useState(0)
  const [now, setNow] = useState(0)
  const [remainingAttempts, setRemainingAttempts] = useState(null)

  const lockSeconds = Math.max(0, Math.ceil((lockUntil - now) / 1000))
  const locked = lockSeconds > 0

  // Hitung mundur berdasarkan waktu aktual agar tetap akurat setelah tab tidak aktif.
  useEffect(() => {
    if (!lockUntil) return
    const id = window.setInterval(() => {
      const currentTime = Date.now()
      setNow(currentTime)
      if (currentTime >= lockUntil) {
        setLockUntil(0)
        setRemainingAttempts(null)
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [lockUntil])

  async function handleSubmit(e) {
    e.preventDefault()
    if (locked) return

    if (!email.trim() || !password) {
      setError('Email dan password wajib diisi.')
      return
    }

    setLoading(true)
    setError('')
    setInfo('')
    try {
      const data = await loginAdmin(email.trim(), password)
      login(data, remember)
    } catch (err) {
      const e2 = getErrorInfo(err)
      if (e2.status === 429 && e2.retryAfter) {
        const currentTime = Date.now()
        setNow(currentTime)
        setLockUntil(currentTime + e2.retryAfter * 1000)
      }
      if (typeof e2.remainingAttempts === 'number') {
        setRemainingAttempts(e2.remainingAttempts)
      }
      setError(e2.message)
      setLoading(false)
    }
  }

  async function handleForgotPassword() {
    if (sendingReset || loading) return

    setError('')
    setInfo('')
    if (!email.trim()) {
      setError('Isi email terlebih dahulu, lalu klik "Lupa Password?".')
      return
    }

    setSendingReset(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/reset-password?flow=recovery` }
      )

      if (resetError) {
        setError('Gagal mengirim email reset password. Coba lagi nanti.')
      } else {
        setInfo('Jika email terdaftar, tautan reset password telah dikirim.')
      }
    } catch {
      setError('Gagal mengirim email reset password. Coba lagi nanti.')
    } finally {
      setSendingReset(false)
    }
  }

  return (
    <AuthLayout logoTile>
      <h1 className="auth-title">Login Admin</h1>
      <p className="auth-subtitle">Masuk menggunakan email dan password terdaftar.</p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="field-label" htmlFor="email">Email</label>
        <div className="field">
          <Mail size={16} />
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setRemainingAttempts(null)
              setError('')
              setInfo('')
            }}
            placeholder="nama@email.com"
            autoComplete="username"
            disabled={loading || sendingReset}
          />
        </div>

        <div className="field-label">
          <label htmlFor="password">Password</label>
        </div>
        <div className="field">
          <Lock size={16} />
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={loading || sendingReset}
          />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <div className="field-label">
          <span />
          <button
            type="button"
            className="link-btn"
            onClick={handleForgotPassword}
            disabled={loading || sendingReset}
          >
            {sendingReset ? 'Mengirim tautan...' : 'Lupa Password?'}
          </button>
        </div>

        <label className="check-row">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={loading || sendingReset}
          />
          Ingat saya di perangkat ini
        </label>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {info && <div className="alert alert-info" role="status">{info}</div>}
        {remainingAttempts !== null && !locked && (
          <div className="alert alert-info" role="status" aria-live="polite">
            Sisa percobaan: {remainingAttempts}
          </div>
        )}

        <button type="submit" className="btn-primary" disabled={loading || locked || sendingReset}>
          {loading ? (
            <span className="spinner" />
          ) : locked ? (
            `Coba lagi dalam ${formatCountdown(lockSeconds)}`
          ) : (
            <>Login ke Dashboard <ArrowRight size={16} /></>
          )}
        </button>
      </form>
      <Link to="/login" className="switch-link">Masuk dengan Token (Siswa/Tentor)</Link>
    </AuthLayout>
  )
}