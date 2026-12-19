import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import logoImage from './assets/GardenBookingLogo.png'
import { API_BASE, parseJsonSafe } from './api'
import {
  validatePersonName,
  validateEmail,
  validatePhone,
  validatePassword,
  mapServerErrors,
  fieldInputClass
} from './validation'

export default function AuthPage({ onLoginSuccess }) {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const initialMode = searchParams.get('mode') === 'REGISTER' ? 'REGISTER' : 'LOGIN'
  const [authMode, setAuthMode] = useState(initialMode)
  const [form, setForm] = useState({ email: '', password: '', firstName: '', lastName: '', phoneNumber: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  useEffect(() => {
    const mode = searchParams.get('mode')
    if (mode === 'REGISTER' || mode === 'LOGIN') {
      setAuthMode(mode)
      setError(null)
      setFieldErrors({})
    }
  }, [searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    const errs = {}
    if (authMode === 'REGISTER') {
      const fnErr = validatePersonName(form.firstName, 'Imię')
      if (fnErr) errs.firstName = fnErr
      const lnErr = validatePersonName(form.lastName, 'Nazwisko')
      if (lnErr) errs.lastName = lnErr
      const phErr = validatePhone(form.phoneNumber)
      if (phErr) errs.phoneNumber = phErr
      const emErr = validateEmail(form.email, { maxLength: 100 })
      if (emErr) errs.email = emErr
      const pwErr = validatePassword(form.password)
      if (pwErr) errs.password = pwErr
    } else {
      const emErr = validateEmail(form.email, { maxLength: 100 })
      if (emErr) errs.email = emErr
      if (!form.password) errs.password = 'Wpisz hasło'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setError('Popraw zaznaczone pola')
      return
    }
    setFieldErrors({})
    setLoading(true)

    const endpoint = authMode === 'LOGIN' ? '/api/auth/login' : '/api/auth/register'
    const payload = authMode === 'LOGIN'
      ? { email: form.email.trim(), password: form.password }
      : {
          ...form,
          email: form.email.trim(),
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          phoneNumber: form.phoneNumber.trim()
        }

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const data = await parseJsonSafe(res)
      if (!res.ok) {
        const srvErrors = mapServerErrors(data)
        if (Object.keys(srvErrors).length > 0) setFieldErrors(srvErrors)
        throw new Error(data.message || `Błąd logowania (${res.status})`)
      }

      onLoginSuccess(data)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Błąd połączenia z serwerem')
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
            <button type="button" className={`btn ${authMode === 'LOGIN' ? 'btn-primary' : ''}`} onClick={() => { setAuthMode('LOGIN'); setError(null); setFieldErrors({}) }}>
              Logowanie
            </button>
            <button type="button" className={`btn ${authMode === 'REGISTER' ? 'btn-primary' : ''}`} onClick={() => { setAuthMode('REGISTER'); setError(null); setFieldErrors({}) }}>
              Rejestracja
            </button>
          </div>

          <h2 style={{ margin: '0 0 1rem 0', fontSize: '1.25rem' }}>
            {authMode === 'LOGIN' ? 'Zaloguj się na konto' : 'Utwórz nowe konto'}
          </h2>

          {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}

          <form noValidate onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {authMode === 'REGISTER' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label className="field-label">Imię</label>
                    <input className={fieldInputClass('input', fieldErrors.firstName)} value={form.firstName} onChange={(e) => { setForm({ ...form, firstName: e.target.value }); clearFieldError('firstName') }} />
                    {fieldErrors.firstName && <span className="field-error">{fieldErrors.firstName}</span>}
                  </div>
                  <div>
                    <label className="field-label">Nazwisko</label>
                    <input className={fieldInputClass('input', fieldErrors.lastName)} value={form.lastName} onChange={(e) => { setForm({ ...form, lastName: e.target.value }); clearFieldError('lastName') }} />
                    {fieldErrors.lastName && <span className="field-error">{fieldErrors.lastName}</span>}
                  </div>
                </div>
                <div>
                  <label className="field-label">Telefon</label>
                  <input className={fieldInputClass('input', fieldErrors.phoneNumber)} type="tel" placeholder="np. 600700800" value={form.phoneNumber} onChange={(e) => { setForm({ ...form, phoneNumber: e.target.value }); clearFieldError('phoneNumber') }} />
                  {fieldErrors.phoneNumber && <span className="field-error">{fieldErrors.phoneNumber}</span>}
                </div>
              </>
            )}

            <div>
              <label className="field-label">E-mail</label>
              <input className={fieldInputClass('input', fieldErrors.email)} type="email" placeholder="jan@example.com" value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); clearFieldError('email') }} />
              {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
            </div>

            <div>
              <label className="field-label">Hasło</label>
              <input className={fieldInputClass('input', fieldErrors.password)} type="password" value={form.password} onChange={(e) => { setForm({ ...form, password: e.target.value }); clearFieldError('password') }} />
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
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
