import { useState, useEffect } from 'react'
import { Edit3, Plus, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react'
import { API_BASE, THEME, authHeaders, parseJsonSafe } from '../api'

export default function ProfileTab({ currentUser, isEmployee, onUserUpdate }) {
  const [editingField, setEditingField] = useState(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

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
    setLoading(true)
    setMsg(null)

    if (isChangingPassword && (!formData.currentPassword || !formData.password)) {
      setMsg({ type: 'error', text: 'Wpisz obecne oraz nowe hasło.' })
      setLoading(false)
      return
    }

    const uid = currentUser?.userId || currentUser?.id
    try {
      const res = await fetch(`${API_BASE}/api/auth/profile/${uid}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(formData)
      })
      const data = await parseJsonSafe(res)
      if (!res.ok) {
        setMsg({ type: 'error', text: data.message || 'Błąd zapisu.' })
        return
      }
      setMsg({ type: 'success', text: 'Zaktualizowano pomyślnie.' })
      setEditingField(null)
      setIsChangingPassword(false)
      setFormData((prev) => ({ ...prev, currentPassword: '', password: '' }))
      if (onUserUpdate) onUserUpdate(data)
    } catch {
      setMsg({ type: 'error', text: 'Błąd połączenia z serwerem.' })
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
            <input className="input" placeholder="Imię" value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} />
            <input className="input" placeholder="Nazwisko" value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} />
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
            <input className="input" type="tel" placeholder="np. 600700800" value={formData.phoneNumber} onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })} />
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
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div>
              <label className="field-label">Obecne hasło</label>
              <input className="input" type="password" required value={formData.currentPassword} onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })} />
            </div>
            <div>
              <label className="field-label">Nowe hasło</label>
              <input className="input" type="password" required value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>Zapisz nowe hasło</button>
              <button type="button" className="btn" onClick={() => { setIsChangingPassword(false); setFormData((p) => ({ ...p, currentPassword: '', password: '' })) }}>
                Anuluj
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
