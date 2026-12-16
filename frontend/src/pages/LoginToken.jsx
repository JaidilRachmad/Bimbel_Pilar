import { useEffect, useState } from 'react'
import { ArrowRight, KeyRound, Lock } from 'lucide-react'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { getErrorInfo, loginWithToken } from '../services/authService'
import { Link } from 'react-router-dom'
import '../styles/auth.css'

function formatCountdown(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0')
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function LoginToken() {
  const { login } = useAuth()
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [lockUntil, setLockUntil] = useState(0)
  const [now, setNow] = useState(0)
  const [remainingAttempts, setRemainingAttempts] = useState(null)

  const lockSeconds = Math.max(0, Math.ceil((lockUntil - now) / 1000))
  const locked = lockSeconds > 0

  useEffect(() => {
    if (!lockUntil) return
    const id = window.setInterval(() => {
      const currentTime = performance.now()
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

    const value = token.trim()
    if (!value) {
      setError('Token akses wajib diisi.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await loginWithToken(value)
      login(data, true) // GuestRoute otomatis mengarahkan ke dashboard sesuai role
    } catch (err) {
      const errorInfo = getErrorInfo(err)
      if (errorInfo.status === 429 && errorInfo.retryAfter) {
        const currentTime = performance.now()
        setNow(currentTime)
        setLockUntil(currentTime + errorInfo.retryAfter * 1000)
      }
      if (typeof errorInfo.remainingAttempts === 'number') {
        setRemainingAttempts(errorInfo.remainingAttempts)
      }
      setError(errorInfo.message)
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <h1 className="auth-title">Masuk dengan Token</h1>
      <p className="auth-subtitle">
        Gunakan token akses yang diberikan oleh admin untuk mengakses portal pembelajaran.
      </p>

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <label className="field-label" htmlFor="token">Token Akses</label>
        <div className="field">
          <KeyRound size={16} />
          <input
            id="token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Masukkan token akses"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            disabled={loading}
          />
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {remainingAttempts !== null && (
          <div className="alert alert-info" role="status" aria-live="polite">
            Sisa percobaan: {remainingAttempts}
          </div>
        )}

        <button type="submit" className="btn-primary" disabled={loading || locked}>
          {loading ? (
            <span className="spinner" />
          ) : locked ? (
            `Coba lagi dalam ${formatCountdown(lockSeconds)}`
          ) : (
            <>Masuk ke Platform <ArrowRight size={16} /></>
          )}
        </button>
      </form>

      <p className="secure-note"><Lock size={12} /> SISTEM PEMBELAJARAN TERENKRIPSI</p>
      <Link to="/admin/login" className="switch-link">Masuk sebagai Admin</Link>
    </AuthLayout>
  )
}