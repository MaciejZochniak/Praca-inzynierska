import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import logoImage from './assets/GardenBookingLogo.png'
import { API_BASE, parseJsonSafe } from './api'

export default function AuthPage({ onLoginSuccess }) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const initialMode = searchParams.get('mode') === 'REGISTER' ? 'REGISTER' : 'LOGIN'
  const [authMode, setAuthMode] = useState(initialMode)
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phoneNumber: '' })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const mode = searchParams.get('mode')
    if (mode === 'REGISTER' || mode === 'LOGIN') {
      setAuthMode(mode)
      setError(null)
    }
  }, [searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const endpoint = authMode === 'LOGIN' ? '/api/auth/login' : '/api/auth/register'
    const payload = authMode === 'LOGIN' ? { email: form.email, password: form.password } : form

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await parseJsonSafe(res)
      if (!res.ok) throw new Error(data.message || 'Błąd autoryzacji')

      onLoginSuccess(data)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell">
      <nav className="navbar">
        <Link to="/" className="brand-link">
          <img src={logoImage} alt="GardenBooking" className="brand-logo" />
          <span className="brand-title">Garden<span className="brand-accent">Booking</span></span>
        </Link>
        <Link to="/" className="btn btn-sm" title="Strona główna">
          <ArrowLeft size={15} /> <span className="hide-mobile">Strona główna</span>
        </Link>
      </nav>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
        <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '1.75rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '1.25rem' }}>
            <button type="button" className={`btn ${authMode === 'LOGIN' ? 'btn-primary' : ''}`} onClick={() => { setAuthMode('LOGIN'); setError(null) }}>
              Logowanie
            </button>
            <button type="button" className={`btn ${authMode === 'REGISTER' ? 'btn-primary' : ''}`} onClick={() => { setAuthMode('REGISTER'); setError(null) }}>
              Rejestracja
            </button>
          </div>

          <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem' }}>
            {authMode === 'LOGIN' ? 'Zaloguj się na konto' : 'Utwórz nowe konto'}
          </h2>

          {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {authMode === 'REGISTER' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="field-label">Imię</label>
                    <input className="input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                  </div>
                  <div>
                    <label className="field-label">Nazwisko</label>
                    <input className="input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="field-label">Telefon</label>
                  <input className="input" type="tel" required value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
                </div>
              </>
            )}

            <div>
              <label className="field-label">E-mail</label>
              <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>

            <div>
              <label className="field-label">Hasło</label>
              <input className="input" type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>

            <button type="submit" className="btn btn-primary" style={{ padding: '10px', marginTop: '0.25rem' }} disabled={loading}>
              {loading ? 'Przetwarzanie...' : authMode === 'LOGIN' ? 'Zaloguj się' : 'Zarejestruj konto'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
