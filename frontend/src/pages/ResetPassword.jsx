import { useEffect, useState } from 'react'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { supabase } from '../config/supabase'
import '../styles/auth.css'

export default function ResetPassword() {
  const [recoveryStatus, setRecoveryStatus] = useState('checking')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cleanupWarning, setCleanupWarning] = useState('')
  const [completed, setCompleted] = useState(false)

  useEffect(() => {
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (active && event === 'PASSWORD_RECOVERY' && session) {
        setRecoveryStatus('ready')
      }
    })

    supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return

        const isRecoveryRedirect =
          new URLSearchParams(window.location.search).get('flow') === 'recovery'

        setRecoveryStatus(
          !sessionError && isRecoveryRedirect && data.session ? 'ready' : 'invalid'
        )
      })
      .catch(() => {
        if (active) setRecoveryStatus('invalid')
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setCleanupWarning('')

    if (password.length < 8) {
      setError('Password harus terdiri dari minimal 8 karakter.')
      return
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi password tidak cocok.')
      return
    }

    setLoading(true)
    let updateError
    try {
      ({ error: updateError } = await supabase.auth.updateUser({ password }))
    } catch {
      setError('Tidak dapat menghubungi layanan autentikasi. Periksa koneksi lalu coba lagi.')
      setLoading(false)
      return
    }

    if (updateError) {
      setError('Password gagal diperbarui. Tautan mungkin kedaluwarsa atau password tidak memenuhi kebijakan.')
      setLoading(false)
      return
    }

    setPassword('')
    setConfirmPassword('')
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' })
      if (signOutError) {
        setCleanupWarning('Password berhasil diperbarui, tetapi sesi pemulihan belum dapat ditutup. Tutup tab ini setelah melanjutkan.')
      }
    } catch {
      setCleanupWarning('Password berhasil diperbarui, tetapi sesi pemulihan belum dapat ditutup. Tutup tab ini setelah melanjutkan.')
    }

    setCompleted(true)
    setLoading(false)
  }

  return (
    <AuthLayout logoTile>
      {completed ? (
        <>
          <h1 className="auth-title">Password berhasil diperbarui</h1>
          <p className="auth-subtitle">
            Gunakan password baru untuk masuk kembali sebagai admin.
          </p>
          {cleanupWarning && <div className="alert alert-info" role="status">{cleanupWarning}</div>}
          <Link to="/admin/login" className="btn-primary reset-link">Kembali ke Login Admin</Link>
        </>
      ) : recoveryStatus === 'checking' ? (
        <>
          <h1 className="auth-title">Memeriksa tautan</h1>
          <p className="auth-subtitle" role="status">Mohon tunggu, tautan reset sedang diverifikasi.</p>
        </>
      ) : recoveryStatus === 'invalid' ? (
        <>
          <h1 className="auth-title">Tautan tidak valid</h1>
          <p className="auth-subtitle">
            Tautan reset tidak valid, kedaluwarsa, atau sudah digunakan. Minta tautan baru dari halaman login admin.
          </p>
          <Link to="/admin/login" className="btn-primary reset-link">Kembali ke Login Admin</Link>
        </>
      ) : (
        <>
          <h1 className="auth-title">Buat Password Baru</h1>
          <p className="auth-subtitle">Masukkan password baru untuk akun admin Anda.</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <label className="field-label" htmlFor="new-password">Password baru</label>
            <div className="field">
              <Lock size={16} />
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                minLength={8}
                required
                disabled={loading}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <label className="field-label" htmlFor="confirm-password">Konfirmasi password baru</label>
            <div className="field">
              <Lock size={16} />
              <input
                id="confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Ulangi password baru"
                autoComplete="new-password"
                required
                disabled={loading}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowConfirmPassword((value) => !value)}
                aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {error && <div className="alert alert-error" role="alert">{error}</div>}

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <span className="spinner" /> : 'Simpan Password Baru'}
            </button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}
