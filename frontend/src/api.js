export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export const THEME = {
  primary: '#556B2F',
  accent: '#8FA31E',
  serviceLine: '#D97706',
  textDark: '#1e293b',
  textMuted: '#64748b',
  white: '#ffffff',
  surface: '#f8fafc',
  borderDefault: '#cbd5e1',
  borderDivider: '#e2e8f0'
}

export function isServiceItem(item) {
  if (!item) return false
  const name = (item.name || '').toLowerCase()
  const catDesc = (item.category?.description || '').toLowerCase()
  const catId = item.category?.id || 0
  return name.startsWith('usługa') || catDesc.includes('usług') || (catId >= 10 && catId < 50)
}

export function cleanItemName(name) {
  return (name || '').replace(/^Usługa:\s*/i, '')
}

export function resolveImgUrl(url, fallback = 'https://placehold.co/400x300/f8fafc/475569?text=GardenBooking') {
  if (!url) return fallback
  if (url.startsWith('http') || url.startsWith('data:')) return url
  return `${API_BASE}${url}`
}

export function authHeaders(extra = {}) {
  try {
    const saved = localStorage.getItem('garden_user')
    const user = saved ? JSON.parse(saved) : null
    if (user?.token) {
      return { Authorization: `Bearer ${user.token}`, ...extra }
    }
  } catch {
    // brak sesji
  }
  return { ...extra }
}

export async function parseJsonSafe(res) {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { message: text }
  }
}

export function isServiceReservation(res) {
  const name = (res.itemName || '').toLowerCase()
  return (
    name.includes('usługa') ||
    name.includes('koszenie') ||
    name.includes('aeracja') ||
    name.includes('wertykulacja') ||
    name.includes('cięcie') ||
    name.includes('wycinka') ||
    name.includes('zakładanie') ||
    name.includes('karczowanie')
  )
}

export function isConsultationRecord(res) {
  return isServiceReservation(res) && (res.customerNotes || '').toUpperCase().startsWith('KONSULTACJA')
}

export function getStatusLabel(status, isService) {
  if (status === 'COMPLETED') return { label: isService ? 'Ukończone' : 'Zakończone', color: '#15803d' }
  if (status === 'CANCELLED') return { label: 'Anulowane', color: '#b91c1c' }
  if (status === 'CONFIRMED' || status === 'IN_PROGRESS') return { label: 'W trakcie', color: '#334155' }
  return { label: 'Oczekujące', color: '#475569' }
}

export function formatDateShort(val) {
  if (!val) return '-'
  return new Date(val).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTimeShort(val) {
  if (!val) return '-'
  return new Date(val).toLocaleString('pl-PL', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}
