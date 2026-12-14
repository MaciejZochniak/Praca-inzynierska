import { useState, useEffect, useMemo } from 'react'
import { RotateCcw, ChevronDown, ChevronUp } from 'lucide-react'
import {
  API_BASE,
  THEME,
  authHeaders,
  cleanItemName,
  isServiceReservation,
  isConsultationRecord,
  getStatusLabel,
  formatDateShort,
  formatDateTimeShort
} from '../api'

function getDeliveryText(r, isService) {
  if (isService) return 'Dojazd ekipy'
  return r.deliveryType === 'DELIVERY' ? 'Dostawa pod adres' : 'Odbiór osobisty'
}

function getPaymentText(r) {
  if (r.paymentType === 'BLIK') return 'BLIK'
  if (r.paymentType === 'CARD') return 'Karta płatnicza'
  if (r.paymentType === 'CASH') return 'Gotówka'
  return r.status === 'PENDING' ? 'Przy odbiorze' : 'Opłacone'
}

function ReservationsTable({ items, showPayment, showRebook, onRebook }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Typ</th>
            <th>Nazwa</th>
            <th>Data</th>
            <th>Koszt</th>
            <th>Dostawa</th>
            {showPayment && <th>Płatność</th>}
            <th>Status</th>
            {showRebook && <th style={{ textAlign: 'right' }}>Akcja</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((r) => {
            const isService = isServiceReservation(r)
            const isConsult = isConsultationRecord(r)
            const statusCfg = getStatusLabel(r.status, isService)
            const name = cleanItemName(r.itemName) || `Zamówienie #${r.id || r.reservationId}`

            return (
              <tr key={r.id || r.reservationId}>
                <td><span className="badge">{isConsult ? 'Konsultacja' : isService ? 'Usługa' : 'Sprzęt'}</span></td>
                <td style={{ fontWeight: 700 }}>{name}</td>
                <td style={{ color: THEME.textMuted, whiteSpace: 'nowrap' }}>
                  {isConsult ? formatDateTimeShort(r.startDate) : isService ? formatDateShort(r.startDate) : `${formatDateShort(r.startDate)} — ${formatDateShort(r.endDate)}`}
                </td>
                <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {isConsult ? 'Wycena po rozmowie' : `${r.totalPrice} zł`}
                </td>
                <td>{getDeliveryText(r, isService)}</td>
                {showPayment && <td>{isConsult ? '-' : getPaymentText(r)}</td>}
                <td>
                  <span className="badge" style={{ color: statusCfg.color }}>{statusCfg.label}</span>
                </td>
                {showRebook && (
                  <td style={{ textAlign: 'right' }}>
                    {r.itemId ? (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onRebook(r)}>
                        <RotateCcw size={12} /> Ponów
                      </button>
                    ) : '-'}
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function ReservationsTab({ currentUser, onRebook }) {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('ALL')
  const [openCurrent, setOpenCurrent] = useState(true)
  const [openHistory, setOpenHistory] = useState(false)

  useEffect(() => {
    const uid = currentUser?.userId || currentUser?.id
    if (!uid) return
    setLoading(true)
    fetch(`${API_BASE}/api/reservations/user/${uid}`, { headers: authHeaders() })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setReservations(Array.isArray(data) ? data : []))
      .catch(() => setReservations([]))
      .finally(() => setLoading(false))
  }, [currentUser])

  const filtered = useMemo(() => {
    if (category === 'ALL') return reservations
    return reservations.filter((r) => (category === 'SERVICE' ? isServiceReservation(r) : !isServiceReservation(r)))
  }, [reservations, category])

  const activeReservations = useMemo(() => {
    const now = new Date()
    return filtered.filter((r) => {
      const end = new Date(r.endDate || r.endTime)
      return (isNaN(end) || end >= now) && r.status !== 'CANCELLED' && r.status !== 'COMPLETED'
    })
  }, [filtered])

  const historyReservations = useMemo(() => {
    const now = new Date()
    return filtered.filter((r) => {
      const end = new Date(r.endDate || r.endTime)
      return (!isNaN(end) && end < now) || r.status === 'CANCELLED' || r.status === 'COMPLETED'
    })
  }, [filtered])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {[
          { id: 'ALL', label: 'Wszystkie' },
          { id: 'EQUIPMENT', label: 'Sprzęt' },
          { id: 'SERVICE', label: 'Usługi' }
        ].map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`btn btn-sm ${category === cat.id ? 'btn-primary' : ''}`}
            onClick={() => setCategory(cat.id)}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {loading && <p style={{ color: THEME.textMuted, fontSize: '0.85rem' }}>Ładowanie rezerwacji...</p>}

      {!loading && filtered.length === 0 && (
        <p style={{ color: THEME.textMuted, fontSize: '0.85rem' }}>Brak zamówień w wybranej kategorii.</p>
      )}

      {!loading && filtered.length > 0 && (
        <>
          <div className="section-card">
            <button type="button" className="section-header" onClick={() => setOpenCurrent(!openCurrent)}>
              <span>Bieżące i nadchodzące ({activeReservations.length})</span>
              {openCurrent ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {openCurrent && (
              activeReservations.length === 0
                ? <div style={{ padding: '1rem', fontSize: '0.84rem', color: THEME.textMuted }}>Brak bieżących rezerwacji.</div>
                : <ReservationsTable items={activeReservations} showPayment showRebook={false} onRebook={onRebook} />
            )}
          </div>

          <div className="section-card">
            <button type="button" className="section-header" onClick={() => setOpenHistory(!openHistory)}>
              <span>Zakończone ({historyReservations.length})</span>
              {openHistory ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {openHistory && (
              historyReservations.length === 0
                ? <div style={{ padding: '1rem', fontSize: '0.84rem', color: THEME.textMuted }}>Brak zakończonych zamówień.</div>
                : <ReservationsTable items={historyReservations} showPayment={false} showRebook onRebook={onRebook} />
            )}
          </div>
        </>
      )}
    </div>
  )
}
