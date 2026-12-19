import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, ShoppingBag, CreditCard, PhoneCall } from 'lucide-react'
import logoImg from './assets/GardenBookingLogo.png'
import { API_BASE, THEME, isServiceItem, cleanItemName, resolveImgUrl, authHeaders, parseJsonSafe } from './api'
import {
  validatePersonName,
  validateEmail,
  validatePhone,
  validateAddress,
  mapServerErrors,
  fieldInputClass
} from './validation'

const MONTH_NAMES = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień']
const DAY_NAMES = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Ndz']

function toLocalDateStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export default function ItemPage({ currentUser, onAddToCart, cartCount = 0 }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const actionSectionRef = useRef(null)
  const checkoutFormRef = useRef(null)

  const [item, setItem] = useState(null)
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [showActionSection, setShowActionSection] = useState(false)
  const [showCheckoutForm, setShowCheckoutForm] = useState(false)
  const [cartNotice, setCartNotice] = useState(null)
  const [currentMonth, setCurrentMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))

  // Sprzęt: wybrane daty
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // Usługa: pola konsultacji
  const [gardenArea, setGardenArea] = useState('500')
  const [consultDate, setConsultDate] = useState('')
  const [consultTime, setConsultTime] = useState('10:00')
  const [serviceNotes, setServiceNotes] = useState('')

  // Dane klienta i płatność
  const [firstName, setFirstName] = useState(currentUser?.firstName || '')
  const [lastName, setLastName] = useState(currentUser?.lastName || '')
  const [guestEmail, setGuestEmail] = useState(currentUser?.email || '')
  const [guestPhone, setGuestPhone] = useState(currentUser?.phoneNumber || '')
  const [deliveryType, setDeliveryType] = useState('PICKUP')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('BLIK')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitStatus, setSubmitStatus] = useState({ loading: false, error: null, success: null })

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const loadItem = async () => {
    setLoading(true)
    try {
      const [itemRes, availRes] = await Promise.all([
        fetch(`${API_BASE}/api/items/${id}`),
        fetch(`${API_BASE}/api/reservations/item/${id}`)
      ])
      if (!itemRes.ok) throw new Error('Nie znaleziono wybranej oferty.')
      setItem(await itemRes.json())
      setReservations(availRes.ok ? await availRes.json() : [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setStartDate('')
    setEndDate('')
    setShowActionSection(false)
    setShowCheckoutForm(false)
    setCartNotice(null)
    setFieldErrors({})
    setSubmitStatus({ loading: false, error: null, success: null })
    setError(null)
    loadItem()
  }, [id])

  useEffect(() => {
    if (currentUser) {
      setFirstName(currentUser.firstName || '')
      setLastName(currentUser.lastName || '')
      setGuestEmail(currentUser.email || '')
      setGuestPhone(currentUser.phoneNumber || '')
    }
  }, [currentUser])

  const todayStr = toLocalDateStr(new Date())
  const isService = useMemo(() => isServiceItem(item), [item])
  const totalQuantity = item?.quantity ?? 1

  const getBusyCountForDay = (dateStr) => {
    const dayStart = new Date(`${dateStr}T00:00:00`)
    const dayEnd = new Date(`${dateStr}T23:59:59`)
    return reservations.filter((r) => new Date(r.startDate || r.startTime) <= dayEnd && new Date(r.endDate || r.endTime) >= dayStart).length
  }

  const calendarDays = useMemo(() => {
    const y = currentMonth.getFullYear()
    const m = currentMonth.getMonth()
    const startOffset = (new Date(y, m, 1).getDay() + 6) % 7
    const totalDays = new Date(y, m + 1, 0).getDate()
    const days = Array(startOffset).fill(null)

    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const freeCount = Math.max(0, totalQuantity - getBusyCountForDay(dateStr))
      days.push({ day: d, dateStr, freeCount, isPast: dateStr < todayStr, isFull: freeCount === 0 })
    }
    return days
  }, [currentMonth, reservations, totalQuantity, todayStr])

  const rangeConflict = useMemo(() => {
    if (!startDate) return false
    const effectiveEnd = endDate || startDate
    if (effectiveEnd < startDate || startDate < todayStr) return true
    const [sy, sm, sd] = startDate.split('-').map(Number)
    const [ey, em, ed] = effectiveEnd.split('-').map(Number)
    const cur = new Date(sy, sm - 1, sd)
    const end = new Date(ey, em - 1, ed)
    while (cur <= end) {
      if (getBusyCountForDay(toLocalDateStr(cur)) >= totalQuantity) return true
      cur.setDate(cur.getDate() + 1)
    }
    return false
  }, [startDate, endDate, reservations, totalQuantity, todayStr])

  const priceSummary = useMemo(() => {
    if (!item || !startDate) return null
    const effectiveEnd = endDate || startDate
    const start = new Date(`${startDate}T00:00:00`)
    const end = new Date(`${effectiveEnd}T00:00:00`)
    if (end < start) return null
    const daysCount = Math.max(1, Math.round((end - start) / 86400000) + 1)
    const baseCost = Number(item.price) * daysCount
    const deliveryCost = deliveryType === 'DELIVERY' ? 50 : 0
    return { effectiveEnd, daysCount, baseCost, deliveryCost, total: baseCost + deliveryCost }
  }, [item, startDate, endDate, deliveryType])

  const handleDayClick = (dayObj) => {
    if (!dayObj || dayObj.isFull || dayObj.isPast) return
    setCartNotice(null)
    if (!startDate || (startDate && endDate) || dayObj.dateStr < startDate) {
      setStartDate(dayObj.dateStr)
      setEndDate('')
      setShowCheckoutForm(false)
    } else {
      setEndDate(dayObj.dateStr)
    }
  }

  const submitReservation = async (payload, successMsg, refreshAfter = false) => {
    setSubmitStatus({ loading: true, error: null, success: null })
    try {
      const res = await fetch(`${API_BASE}/api/reservations`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload)
      })
      const data = await parseJsonSafe(res)
      if (!res.ok) {
        const srvErrors = mapServerErrors(data)
        if (Object.keys(srvErrors).length > 0) setFieldErrors(srvErrors)
        throw new Error(data.message || `Błąd serwera (${res.status})`)
      }
      setFieldErrors({})
      setSubmitStatus({ loading: false, error: null, success: successMsg(data) })
      if (refreshAfter) loadItem()
    } catch (err) {
      setSubmitStatus({ loading: false, error: err.message || 'Błąd połączenia z serwerem', success: null })
    }
  }

  const handleEquipmentSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    if (!startDate) errs.startDate = 'Wybierz termin'
    else if (rangeConflict) errs.startDate = 'Wybrany termin jest zajęty'

    const fnErr = validatePersonName(firstName, 'Imię')
    if (fnErr) errs.firstName = fnErr
    const lnErr = validatePersonName(lastName, 'Nazwisko')
    if (lnErr) errs.lastName = lnErr
    const phErr = validatePhone(guestPhone)
    if (phErr) errs.guestPhone = phErr
    const emErr = validateEmail(guestEmail)
    if (emErr) errs.guestEmail = emErr
    if (deliveryType === 'DELIVERY') {
      Object.assign(errs, validateAddress({ street, city, postalCode }))
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setSubmitStatus({ loading: false, error: 'Popraw zaznaczone pola', success: null })
      return
    }
    setFieldErrors({})

    submitReservation(
      {
        userId: currentUser?.userId || currentUser?.id || null,
        itemId: Number(id),
        startDate: `${startDate}T08:00:00`,
        endDate: `${endDate || startDate}T18:00:00`,
        guestName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        deliveryType,
        street: deliveryType === 'DELIVERY' ? street.trim() : '',
        city: deliveryType === 'DELIVERY' ? city.trim() : '',
        postalCode: deliveryType === 'DELIVERY' ? postalCode.trim() : '',
        paymentType: paymentMethod
      },
      (data) => `Rezerwacja nr #${data.reservationId || data.id} została przyjęta. Kwota: ${Number(data.totalPrice).toFixed(2)} zł.`,
      true
    )
  }

  const handleConsultationSubmit = (e) => {
    e.preventDefault()
    const errs = {}
    const fnErr = validatePersonName(firstName, 'Imię')
    if (fnErr) errs.firstName = fnErr
    const lnErr = validatePersonName(lastName, 'Nazwisko')
    if (lnErr) errs.lastName = lnErr
    const phErr = validatePhone(guestPhone)
    if (phErr) errs.guestPhone = phErr
    const emErr = validateEmail(guestEmail)
    if (emErr) errs.guestEmail = emErr

    const areaNum = Number(gardenArea)
    if (!gardenArea || Number.isNaN(areaNum) || areaNum < 20) {
      errs.gardenArea = 'Minimum 20 m²'
    } else if (areaNum > 1000000) {
      errs.gardenArea = 'Za duża powierzchnia'
    }

    if (!consultDate) {
      errs.consultDate = 'Wybierz datę'
    } else if (consultDate < todayStr) {
      errs.consultDate = 'Nieprawidłowa data'
    }

    Object.assign(errs, validateAddress({ street, city, postalCode }))
    if (serviceNotes.length > 1500) {
      errs.serviceNotes = 'Uwagi są za długie'
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setSubmitStatus({ loading: false, error: 'Popraw zaznaczone pola', success: null })
      return
    }
    setFieldErrors({})

    const [hh] = consultTime.split(':').map(Number)
    const endH = String(hh).padStart(2, '0')
    const notes = `KONSULTACJA TELEFONICZNA | Godzina: ${consultTime} | Powierzchnia ogrodu: ${gardenArea} m²${serviceNotes.trim() ? ` | Uwagi: ${serviceNotes.trim()}` : ''}`
    submitReservation(
      {
        userId: currentUser?.userId || currentUser?.id || null,
        itemId: Number(id),
        startDate: `${consultDate}T${consultTime}:00`,
        endDate: `${consultDate}T${endH}:30:00`,
        guestName: `${firstName.trim()} ${lastName.trim()}`.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone.trim(),
        deliveryType: 'DELIVERY',
        street: street.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        customerNotes: notes
      },
      () => `Konsultacja umówiona na ${consultDate} o godz. ${consultTime}. Oddzwonimy pod nr ${guestPhone.trim()}.`
    )
  }

  if (loading) return <div className="page-shell" style={{ justifyContent: 'center', alignItems: 'center', color: THEME.textMuted }}>Ładowanie oferty...</div>
  if (error || !item) {
    return (
      <div className="page-shell" style={{ padding: '40px', textAlign: 'center', alignItems: 'center' }}>
        <p style={{ color: '#b91c1c', fontWeight: 600 }}>{error || 'Nie znaleziono przedmiotu'}</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>Wróć do strony głównej</button>
      </div>
    )
  }

  const displayName = cleanItemName(item.name)

  return (
    <div className="page-shell">
      <nav className="navbar">
        <Link to="/" className="brand-link">
          <img src={logoImg} alt="GardenBooking" className="brand-logo" />
          <span className="brand-title">Garden<span className="brand-accent">Booking</span></span>
        </Link>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn-sm" onClick={() => navigate('/cart')}><ShoppingBag size={15} /> Koszyk ({cartCount})</button>
          <button type="button" className="btn btn-sm" title="Wróć" onClick={() => navigate('/')}><ArrowLeft size={15} /> <span className="hide-mobile">Wróć</span></button>
        </div>
      </nav>

      <main className="container" style={{ maxWidth: '1080px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="card grid-2" style={{ padding: '1.75rem', gap: '2rem', alignItems: 'start' }}>
          <div style={{ height: '330px', borderRadius: '4px', overflow: 'hidden', border: `1px solid ${THEME.borderDivider}`, backgroundColor: THEME.surface }}>
            <img src={resolveImgUrl(item.imageUrl, 'https://placehold.co/600x400/f8fafc/475569?text=GardenBooking')} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          <div>
            <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px 0' }}>{displayName}</h1>
            {!isService && item.brand && <div style={{ marginBottom: '4px' }}>Marka: <strong>{item.brand}</strong></div>}
            <div style={{ fontSize: '0.88rem', color: THEME.textMuted, marginBottom: '12px' }}>
              Kategoria: {item.category?.name || (isService ? 'Usługi ogrodnicze' : 'Sprzęt ogrodniczy')}
            </div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, marginBottom: '14px' }}>
              {isService ? `od ${Number(item.price).toFixed(2)} zł` : `${Number(item.price).toFixed(2)} zł`}{' '}
              <span style={{ fontSize: '0.88rem', fontWeight: 500, color: THEME.textMuted }}>
                {isService ? '(wycena po konsultacji)' : '/ doba'}
              </span>
            </div>
            <p style={{ fontSize: '0.92rem', lineHeight: 1.6, color: THEME.textMuted }}>{item.description}</p>
            {!isService && <div style={{ fontSize: '0.85rem', color: THEME.textMuted, marginBottom: '16px' }}>Dostępnych sztuk: <strong>{totalQuantity}</strong></div>}
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '11px 26px', fontSize: '0.95rem' }}
              onClick={() => { setShowActionSection(true); setTimeout(() => actionSectionRef.current?.scrollIntoView({ behavior: 'smooth' }), 50) }}
            >
              {isService ? 'Umów konsultację telefoniczną' : 'Zarezerwuj'}
            </button>
          </div>
        </div>

        {showActionSection && isService && (
          <div ref={actionSectionRef} className="card" style={{ padding: '1.75rem' }}>
            <h2 style={{ fontSize: '1.15rem', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <PhoneCall size={18} color={THEME.primary} /> Formularz konsultacji i wyceny usługi
            </h2>
            <p style={{ fontSize: '0.84rem', color: THEME.textMuted, margin: '0 0 1.25rem 0' }}>
              Podaj dane kontaktowe, adres ogrodu oraz preferowany termin rozmowy telefonicznej.
            </p>
            <form noValidate onSubmit={handleConsultationSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="grid-auto">
                <div>
                  <label className="field-label">Imię</label>
                  <input className={fieldInputClass('input', fieldErrors.firstName || fieldErrors.guestName)} value={firstName} onChange={(e) => { setFirstName(e.target.value); clearFieldError('firstName'); clearFieldError('guestName') }} />
                  {(fieldErrors.firstName || fieldErrors.guestName) && <span className="field-error">{fieldErrors.firstName || fieldErrors.guestName}</span>}
                </div>
                <div>
                  <label className="field-label">Nazwisko</label>
                  <input className={fieldInputClass('input', fieldErrors.lastName)} value={lastName} onChange={(e) => { setLastName(e.target.value); clearFieldError('lastName') }} />
                  {fieldErrors.lastName && <span className="field-error">{fieldErrors.lastName}</span>}
                </div>
                <div>
                  <label className="field-label">Telefon</label>
                  <input className={fieldInputClass('input', fieldErrors.guestPhone)} type="tel" placeholder="np. 600700800" value={guestPhone} onChange={(e) => { setGuestPhone(e.target.value); clearFieldError('guestPhone') }} />
                  {fieldErrors.guestPhone && <span className="field-error">{fieldErrors.guestPhone}</span>}
                </div>
                <div>
                  <label className="field-label">E-mail</label>
                  <input className={fieldInputClass('input', fieldErrors.guestEmail)} type="email" placeholder="jan@example.com" value={guestEmail} onChange={(e) => { setGuestEmail(e.target.value); clearFieldError('guestEmail') }} />
                  {fieldErrors.guestEmail && <span className="field-error">{fieldErrors.guestEmail}</span>}
                </div>
              </div>
              <div className="grid-auto">
                <div>
                  <label className="field-label">Powierzchnia ogrodu (m²)</label>
                  <input className={fieldInputClass('input', fieldErrors.gardenArea)} type="number" min="20" value={gardenArea} onChange={(e) => { setGardenArea(e.target.value); clearFieldError('gardenArea') }} />
                  {fieldErrors.gardenArea && <span className="field-error">{fieldErrors.gardenArea}</span>}
                </div>
                <div>
                  <label className="field-label">Preferowana data</label>
                  <input className={fieldInputClass('input', fieldErrors.consultDate || fieldErrors.startDate)} type="date" min={todayStr} value={consultDate} onChange={(e) => { setConsultDate(e.target.value); clearFieldError('consultDate'); clearFieldError('startDate') }} />
                  {(fieldErrors.consultDate || fieldErrors.startDate) && <span className="field-error">{fieldErrors.consultDate || fieldErrors.startDate}</span>}
                </div>
                <div>
                  <label className="field-label">Preferowana godzina</label>
                  <select className="select" value={consultTime} onChange={(e) => setConsultTime(e.target.value)}>
                    {['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid-auto">
                <div>
                  <input className={fieldInputClass('input', fieldErrors.street)} placeholder="Ulica i numer" value={street} onChange={(e) => { setStreet(e.target.value); clearFieldError('street') }} />
                  {fieldErrors.street && <span className="field-error">{fieldErrors.street}</span>}
                </div>
                <div>
                  <input className={fieldInputClass('input', fieldErrors.city)} placeholder="Miejscowość" value={city} onChange={(e) => { setCity(e.target.value); clearFieldError('city') }} />
                  {fieldErrors.city && <span className="field-error">{fieldErrors.city}</span>}
                </div>
                <div>
                  <input className={fieldInputClass('input', fieldErrors.postalCode)} placeholder="Kod pocztowy (00-000)" value={postalCode} onChange={(e) => { setPostalCode(e.target.value); clearFieldError('postalCode') }} />
                  {fieldErrors.postalCode && <span className="field-error">{fieldErrors.postalCode}</span>}
                </div>
              </div>
              <div>
                <label className="field-label">Dodatkowe uwagi (opcjonalnie)</label>
                <input className={fieldInputClass('input', fieldErrors.serviceNotes || fieldErrors.customerNotes)} placeholder="np. ukształtowanie terenu..." value={serviceNotes} onChange={(e) => { setServiceNotes(e.target.value); clearFieldError('serviceNotes'); clearFieldError('customerNotes') }} />
                {(fieldErrors.serviceNotes || fieldErrors.customerNotes) && <span className="field-error">{fieldErrors.serviceNotes || fieldErrors.customerNotes}</span>}
              </div>
              {submitStatus.error && <div className="alert alert-error">{submitStatus.error}</div>}
              {submitStatus.success && <div className="alert alert-success">{submitStatus.success}</div>}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 24px' }} disabled={submitStatus.loading}>
                  {submitStatus.loading ? 'Wysyłanie...' : 'Umów konsultację'}
                </button>
              </div>
            </form>
          </div>
        )}

        {showActionSection && !isService && (
          <div ref={actionSectionRef} className="card panel-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ fontSize: '1.15rem', margin: 0 }}>Wybierz termin wypożyczenia</h2>
                <p style={{ fontSize: '0.82rem', color: THEME.textMuted, margin: '3px 0 0 0' }}>Kliknij dzień początkowy oraz dzień końcowy na kalendarzu.</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <button type="button" className="btn btn-sm" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}><ChevronLeft size={16} /></button>
                <strong style={{ fontSize: '0.92rem', minWidth: '140px', textAlign: 'center' }}>{MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}</strong>
                <button type="button" className="btn btn-sm" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}><ChevronRight size={16} /></button>
              </div>
            </div>

            <div className="calendar-grid" style={{ textAlign: 'center', fontSize: '0.78rem', fontWeight: 700, color: THEME.textMuted, marginBottom: '6px' }}>
              {DAY_NAMES.map((d) => <div key={d}>{d}</div>)}
            </div>

            <div className="calendar-grid">
              {calendarDays.map((dayObj, idx) => {
                if (!dayObj) return <div key={`e-${idx}`} style={{ height: '52px' }} />
                const isSelected = startDate === dayObj.dateStr || endDate === dayObj.dateStr || (startDate && endDate && dayObj.dateStr > startDate && dayObj.dateStr < endDate)
                const disabled = dayObj.isFull || dayObj.isPast

                return (
                  <button
                    key={dayObj.dateStr}
                    type="button"
                    className="calendar-day"
                    disabled={disabled}
                    onClick={() => handleDayClick(dayObj)}
                    style={{
                      border: isSelected ? `2px solid ${THEME.textDark}` : `1px solid ${THEME.borderDefault}`,
                      backgroundColor: isSelected ? '#e2e8f0' : disabled ? THEME.surface : '#ffffff',
                      color: disabled ? '#94a3b8' : THEME.textDark,
                      cursor: disabled ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <span style={{ fontWeight: 700, textDecoration: dayObj.isFull ? 'line-through' : 'none' }}>{dayObj.day}</span>
                    <span style={{ fontSize: '0.62rem', color: disabled ? '#94a3b8' : THEME.textMuted, lineHeight: 1.1 }}>
                      {dayObj.isPast ? 'minął' : dayObj.isFull ? 'brak' : `${dayObj.freeCount} wol.`}
                    </span>
                  </button>
                )
              })}
            </div>

            <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: `1px solid ${THEME.borderDivider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                {priceSummary ? (
                  <>
                    <div style={{ fontSize: '0.88rem' }}>
                      Termin: <strong>{startDate}</strong> — <strong>{priceSummary.effectiveEnd}</strong> ({priceSummary.daysCount} {priceSummary.daysCount === 1 ? 'dzień' : 'dni'})
                    </div>
                    <strong style={{ fontSize: '1.2rem' }}>{priceSummary.baseCost.toFixed(2)} zł</strong>
                  </>
                ) : (
                  <span style={{ fontSize: '0.88rem', color: THEME.textMuted }}>Zaznacz termin w kalendarzu powyżej.</span>
                )}
                {rangeConflict && <div style={{ color: '#b91c1c', fontSize: '0.82rem', fontWeight: 600, marginTop: '4px' }}>Wybrany przedział zawiera niedostępne dni.</div>}
                {cartNotice && <div style={{ color: THEME.textMuted, fontSize: '0.82rem', marginTop: '4px' }}>{cartNotice}</div>}
              </div>

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button
                  type="button"
                  className="btn"
                  disabled={!startDate || rangeConflict}
                  onClick={() => {
                    if (onAddToCart && priceSummary) {
                      onAddToCart({ itemId: item.id, name: displayName, brand: item.brand, imageUrl: item.imageUrl, startDate, endDate: priceSummary.effectiveEnd, daysCount: priceSummary.daysCount, baseCost: priceSummary.baseCost })
                      setCartNotice('Dodano do koszyka.')
                    }
                  }}
                >
                  <ShoppingBag size={15} /> Dodaj do koszyka
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!startDate || rangeConflict}
                  onClick={() => { if (!endDate) setEndDate(startDate); setShowCheckoutForm(true); setTimeout(() => checkoutFormRef.current?.scrollIntoView({ behavior: 'smooth' }), 50) }}
                >
                  <CreditCard size={15} /> Kup
                </button>
              </div>
            </div>
          </div>
        )}

        {showCheckoutForm && !isService && (
          <div ref={checkoutFormRef} className="card" style={{ padding: '1.75rem' }}>
            <h2 style={{ fontSize: '1.15rem', margin: '0 0 4px 0' }}>Dane zamówienia, dostawa i płatność</h2>
            <p style={{ fontSize: '0.82rem', color: THEME.textMuted, margin: '0 0 1.25rem 0' }}>
              Termin: <strong>{startDate}</strong> — <strong>{endDate || startDate}</strong>
            </p>
            <form noValidate onSubmit={handleEquipmentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="grid-auto">
                <div>
                  <label className="field-label">Imię</label>
                  <input className={fieldInputClass('input', fieldErrors.firstName || fieldErrors.guestName)} value={firstName} onChange={(e) => { setFirstName(e.target.value); clearFieldError('firstName'); clearFieldError('guestName') }} />
                  {(fieldErrors.firstName || fieldErrors.guestName) && <span className="field-error">{fieldErrors.firstName || fieldErrors.guestName}</span>}
                </div>
                <div>
                  <label className="field-label">Nazwisko</label>
                  <input className={fieldInputClass('input', fieldErrors.lastName)} value={lastName} onChange={(e) => { setLastName(e.target.value); clearFieldError('lastName') }} />
                  {fieldErrors.lastName && <span className="field-error">{fieldErrors.lastName}</span>}
                </div>
                <div>
                  <label className="field-label">Telefon</label>
                  <input className={fieldInputClass('input', fieldErrors.guestPhone)} type="tel" placeholder="np. 600700800" value={guestPhone} onChange={(e) => { setGuestPhone(e.target.value); clearFieldError('guestPhone') }} />
                  {fieldErrors.guestPhone && <span className="field-error">{fieldErrors.guestPhone}</span>}
                </div>
                <div>
                  <label className="field-label">E-mail</label>
                  <input className={fieldInputClass('input', fieldErrors.guestEmail)} type="email" placeholder="jan@example.com" value={guestEmail} onChange={(e) => { setGuestEmail(e.target.value); clearFieldError('guestEmail') }} />
                  {fieldErrors.guestEmail && <span className="field-error">{fieldErrors.guestEmail}</span>}
                </div>
              </div>
              <div className="grid-2">
                <div>
                  <label className="field-label">Odbiór / dostawa</label>
                  <select className="select" value={deliveryType} onChange={(e) => { setDeliveryType(e.target.value); clearFieldError('street'); clearFieldError('city'); clearFieldError('postalCode') }}>
                    <option value="PICKUP">Odbiór osobisty (0 zł)</option>
                    <option value="DELIVERY">Dostawa pod wskazany adres (+50 zł)</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Płatność</label>
                  <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="BLIK">BLIK</option>
                    <option value="CARD">Karta płatnicza</option>
                    <option value="CASH">Gotówka przy odbiorze</option>
                  </select>
                </div>
              </div>
              {deliveryType === 'DELIVERY' && (
                <div className="box grid-auto">
                  <div>
                    <input className={fieldInputClass('input', fieldErrors.street)} placeholder="Ulica i nr domu" value={street} onChange={(e) => { setStreet(e.target.value); clearFieldError('street') }} />
                    {fieldErrors.street && <span className="field-error">{fieldErrors.street}</span>}
                  </div>
                  <div>
                    <input className={fieldInputClass('input', fieldErrors.city)} placeholder="Miejscowość" value={city} onChange={(e) => { setCity(e.target.value); clearFieldError('city') }} />
                    {fieldErrors.city && <span className="field-error">{fieldErrors.city}</span>}
                  </div>
                  <div>
                    <input className={fieldInputClass('input', fieldErrors.postalCode)} placeholder="Kod pocztowy (00-000)" value={postalCode} onChange={(e) => { setPostalCode(e.target.value); clearFieldError('postalCode') }} />
                    {fieldErrors.postalCode && <span className="field-error">{fieldErrors.postalCode}</span>}
                  </div>
                </div>
              )}
              {priceSummary && (
                <div className="box" style={{ fontSize: '0.88rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span>Wypożyczenie ({priceSummary.daysCount} {priceSummary.daysCount === 1 ? 'dzień' : 'dni'}):</span>
                    <strong>{priceSummary.baseCost.toFixed(2)} zł</strong>
                  </div>
                  {priceSummary.deliveryCost > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span>Dostawa:</span>
                      <strong>+{priceSummary.deliveryCost.toFixed(2)} zł</strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${THEME.borderDivider}`, paddingTop: '6px', marginTop: '4px', fontWeight: 800, fontSize: '1rem' }}>
                    <span>Do zapłaty:</span>
                    <span>{priceSummary.total.toFixed(2)} zł</span>
                  </div>
                </div>
              )}
              {submitStatus.error && <div className="alert alert-error">{submitStatus.error}</div>}
              {submitStatus.success && <div className="alert alert-success">{submitStatus.success}</div>}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ padding: '10px 24px' }} disabled={submitStatus.loading || rangeConflict}>
                  {submitStatus.loading ? 'Zapisywanie...' : 'Potwierdź i zamów'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
