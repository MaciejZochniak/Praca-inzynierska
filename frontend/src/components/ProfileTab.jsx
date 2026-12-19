import { useState, useEffect } from 'react'
import { Edit3, Plus, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react'
import { API_BASE, THEME, authHeaders, parseJsonSafe } from '../api'
import {
  validatePersonName,
  validatePhone,
  validatePassword,
  mapServerErrors,
  fieldInputClass
} from '../validation'

export default function ProfileTab({ currentUser, isEmployee, onUserUpdate }) {
  const [editingField, setEditingField] = useState(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const [formData, setFormData] = useState({
    firstName: currentUser?.firstName || '',
    lastName: currentUser?.lastName || '',
    phoneNumber: currentUser?.phoneNumber || '',
    currentPassword: '',
    password: ''
  })

  useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        firstName: currentUser.firstName || '',
        lastName: currentUser.lastName || '',
        phoneNumber: currentUser.phoneNumber || ''
      }))
    }
  }, [currentUser])

  const handleSave = async (e) => {
    if (e) e.preventDefault()
    setMsg(null)

    const errs = {}
    if (editingField === 'NAME') {
      const fnErr = validatePersonName(formData.firstName, 'Imię')
      if (fnErr) errs.firstName = fnErr
      const lnErr = validatePersonName(formData.lastName, 'Nazwisko')
      if (lnErr) errs.lastName = lnErr
    }
    if (editingField === 'PHONE') {
      const phErr = validatePhone(formData.phoneNumber)
      if (phErr) errs.phoneNumber = phErr
    }
    if (isChangingPassword) {
      if (!formData.currentPassword) errs.currentPassword = 'Wpisz obecne hasło'
      const pwErr = validatePassword(formData.password)
      if (pwErr) errs.password = pwErr
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setMsg({ type: 'error', text: Object.values(errs).join(', ') })
      return
    }
    setFieldErrors({})
    setLoading(true)

    const uid = currentUser?.userId || currentUser?.id
    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      phoneNumber: formData.phoneNumber.trim(),
      currentPassword: formData.currentPassword,
      password: formData.password
    }
    try {
      const res = await fetch(`${API_BASE}/api/auth/profile/${uid}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      })
      const data = await parseJsonSafe(res)
      if (!res.ok) {
        const srvErrors = mapServerErrors(data)
        if (Object.keys(srvErrors).length > 0) setFieldErrors(srvErrors)
        setMsg({ type: 'error', text: data.message || `Błąd zapisu (${res.status})` })
        return
      }
      setMsg({ type: 'success', text: 'Zaktualizowano pomyślnie.' })
      setEditingField(null)
      setIsChangingPassword(false)
      setFieldErrors({})
      setFormData((prev) => ({ ...prev, currentPassword: '', password: '' }))
      if (onUserUpdate) onUserUpdate(data)
    } catch {
      setMsg({ type: 'error', text: 'Błąd połączenia z serwerem' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
      <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
        Twoje dane osobowe ({isEmployee ? 'Pracownik' : 'Klient'})
      </h3>

      {msg && (
        <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {msg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {msg.text}
        </div>
      )}

      <div className="box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="field-label">Imię i nazwisko</span>
            {editingField !== 'NAME' && (
              <strong>{`${formData.firstName} ${formData.lastName}`.trim() || 'Brak danych'}</strong>
            )}
          </div>
          {editingField !== 'NAME' ? (
            <button type="button" className="btn btn-sm" onClick={() => { setEditingField('NAME'); setMsg(null) }}>
              <Edit3 size={15} /> Edytuj
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={loading}>
                {loading ? 'Zapis...' : 'Zapisz'}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setEditingField(null)}>Anuluj</button>
            </div>
          )}
        </div>
        {editingField === 'NAME' && (
          <div className="grid-2" style={{ marginTop: '0.75rem' }}>
            <div>
              <input className={fieldInputClass('input', fieldErrors.firstName)} placeholder="Imię" value={formData.firstName} onChange={(e) => { setFormData({ ...formData, firstName: e.target.value }); clearFieldError('firstName') }} />
              {fieldErrors.firstName && <span className="field-error">{fieldErrors.firstName}</span>}
            </div>
            <div>
              <input className={fieldInputClass('input', fieldErrors.lastName)} placeholder="Nazwisko" value={formData.lastName} onChange={(e) => { setFormData({ ...formData, lastName: e.target.value }); clearFieldError('lastName') }} />
              {fieldErrors.lastName && <span className="field-error">{fieldErrors.lastName}</span>}
            </div>
          </div>
        )}
      </div>

      <div className="box">
        <span className="field-label">Adres e-mail</span>
        <strong>{currentUser.email}</strong>
      </div>

      <div className="box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="field-label">Numer telefonu</span>
            {editingField !== 'PHONE' && (
              <strong style={{ color: formData.phoneNumber ? THEME.textDark : THEME.textMuted }}>
                {formData.phoneNumber || 'Brak numeru telefonu'}
              </strong>
            )}
          </div>
          {editingField !== 'PHONE' ? (
            <button type="button" className="btn btn-sm" onClick={() => { setEditingField('PHONE'); setMsg(null) }}>
              {formData.phoneNumber ? <><Edit3 size={15} /> Edytuj</> : <><Plus size={15} /> Dodaj</>}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '6px' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={loading}>
                {loading ? 'Zapis...' : 'Zapisz'}
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setEditingField(null)}>Anuluj</button>
            </div>
          )}
        </div>
        {editingField === 'PHONE' && (
          <div style={{ marginTop: '0.75rem' }}>
            <input className={fieldInputClass('input', fieldErrors.phoneNumber)} type="tel" placeholder="np. 600700800" value={formData.phoneNumber} onChange={(e) => { setFormData({ ...formData, phoneNumber: e.target.value }); clearFieldError('phoneNumber') }} />
            {fieldErrors.phoneNumber && <span className="field-error">{fieldErrors.phoneNumber}</span>}
          </div>
        )}
      </div>

      <div className="box">
        {!isChangingPassword ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.9rem' }}>
              <KeyRound size={17} color={THEME.textMuted} /> Chcesz zmienić hasło?
            </span>
            <button type="button" className="btn btn-sm" onClick={() => { setIsChangingPassword(true); setMsg(null) }}>
              Zmień hasło
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label className="field-label">Obecne hasło</label>
              <input className={fieldInputClass('input', fieldErrors.currentPassword)} type="password" value={formData.currentPassword} onChange={(e) => { setFormData({ ...formData, currentPassword: e.target.value }); clearFieldError('currentPassword') }} />
              {fieldErrors.currentPassword && <span className="field-error">{fieldErrors.currentPassword}</span>}
            </div>
            <div>
              <label className="field-label">Nowe hasło</label>
              <input className={fieldInputClass('input', fieldErrors.password)} type="password" value={formData.password} onChange={(e) => { setFormData({ ...formData, password: e.target.value }); clearFieldError('password') }} />
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>Zapisz nowe hasło</button>
              <button type="button" className="btn" onClick={() => { setIsChangingPassword(false); setFieldErrors({}); setFormData((p) => ({ ...p, currentPassword: '', password: '' })) }}>
                Anuluj
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
