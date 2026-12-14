import { useState, useEffect, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Trash2, ShoppingCart, CreditCard } from 'lucide-react'
import logoImg from './assets/GardenBookingLogo.png'
import { API_BASE, THEME, resolveImgUrl, authHeaders, parseJsonSafe } from './api'

export default function CartPage({ currentUser, cartItems, onRemoveFromCart, onClearCart }) {
  const navigate = useNavigate()

  const [guestName, setGuestName] = useState(currentUser ? `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() : '')
  const [guestEmail, setGuestEmail] = useState(currentUser?.email || '')
  const [guestPhone, setGuestPhone] = useState(currentUser?.phoneNumber || '')
  const [deliveryType, setDeliveryType] = useState('PICKUP')
  const [street, setStreet] = useState('')
  const [city, setCity] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('BLIK')
  const [submitStatus, setSubmitStatus] = useState({ loading: false, error: null, success: null })

  useEffect(() => {
    if (currentUser) {
      setGuestName(`${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim())
      setGuestEmail(currentUser.email || '')
      setGuestPhone(currentUser.phoneNumber || '')
    }
  }, [currentUser])

  const itemsTotal = useMemo(() => cartItems.reduce((sum, entry) => sum + Number(entry.baseCost || 0), 0), [cartItems])
  const deliveryCost = cartItems.length > 0 && deliveryType === 'DELIVERY' ? 50 : 0
  const grandTotal = itemsTotal + deliveryCost

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault()
    if (cartItems.length === 0) return
    setSubmitStatus({ loading: true, error: null, success: null })

    try {
      const createdIds = []
      for (let i = 0; i < cartItems.length; i++) {
        const entry = cartItems[i]
        const res = await fetch(`${API_BASE}/api/reservations`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            userId: currentUser?.userId || currentUser?.id || null,
            itemId: Number(entry.itemId),
            startDate: `${entry.startDate}T08:00:00`,
            endDate: `${entry.endDate}T18:00:00`,
            guestName,
            guestEmail,
            guestPhone,
            deliveryType: i === 0 ? deliveryType : 'PICKUP',
            street: deliveryType === 'DELIVERY' ? street : '',
            city: deliveryType === 'DELIVERY' ? city : '',
            postalCode: deliveryType === 'DELIVERY' ? postalCode : '',
            paymentType: paymentMethod
          })
        })
        const data = await parseJsonSafe(res)
        if (!res.ok) throw new Error(data.message || `Błąd przy rezerwacji: ${entry.name}`)
        createdIds.push(data.reservationId || data.id)
        onRemoveFromCart(entry.cartEntryId)
      }
      onClearCart()
      setSubmitStatus({
        loading: false,
        error: null,
        success: `Zamówienie złożone (nr rezerwacji: ${createdIds.map((id) => `#${id}`).join(', ')}).`
      })
    } catch (err) {
      setSubmitStatus({ loading: false, error: err.message, success: null })
    }
  }

  return (
    <div className="page-shell">
      <nav className="navbar">
        <Link to="/" className="brand-link">
          <img src={logoImg} alt="GardenBooking" className="brand-logo" />
          <span className="brand-title">Garden<span className="brand-accent">Booking</span></span>
        </Link>
        <button type="button" className="btn btn-sm" onClick={() => navigate('/')}>
          <ArrowLeft size={16} /> Wróć
        </button>
      </nav>

      <main className="container" style={{ maxWidth: '1040px' }}>
        <div className="card" style={{ padding: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h1 style={{ fontSize: '1.35rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCart size={18} /> Koszyk rezerwacji ({cartItems.length})
            </h1>
            {cartItems.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={onClearCart}>Wyczyść koszyk</button>
            )}
          </div>

          {submitStatus.success && <div className="alert alert-success" style={{ marginBottom: '1rem' }}>{submitStatus.success}</div>}

          {cartItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: THEME.textMuted }}>
              <p style={{ margin: '0 0 1rem 0' }}>Twój koszyk jest obecnie pusty.</p>
              <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>Przejdź do katalogu sprzętu</button>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                {cartItems.map((entry) => (
                  <div key={entry.cartEntryId} className="box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <img
                        src={resolveImgUrl(entry.imageUrl, 'https://placehold.co/120x80/f8fafc/475569?text=Sprzet')}
                        alt={entry.name}
                        style={{ width: '72px', height: '54px', objectFit: 'cover', borderRadius: '4px', border: `1px solid ${THEME.borderDivider}` }}
                      />
                      <div>
                        <div style={{ fontWeight: 700 }}>{entry.brand ? `${entry.brand} – ${entry.name}` : entry.name}</div>
                        <div style={{ fontSize: '0.82rem', color: THEME.textMuted }}>
                          Termin: <strong>{entry.startDate}</strong> — <strong>{entry.endDate}</strong> ({entry.daysCount} {entry.daysCount === 1 ? 'dzień' : 'dni'})
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <strong style={{ fontSize: '1.05rem' }}>{Number(entry.baseCost).toFixed(2)} zł</strong>
                      <button type="button" className="btn btn-danger-soft btn-sm" title="Usuń" onClick={() => onRemoveFromCart(entry.cartEntryId)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: `1px solid ${THEME.borderDivider}`, paddingTop: '1.5rem' }}>
                <h2 style={{ fontSize: '1.1rem', margin: '0 0 1rem 0' }}>Dane zamówienia, dostawa i płatność</h2>
                <form onSubmit={handleCheckoutSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="grid-auto">
                    <div>
                      <label className="field-label">Imię i nazwisko</label>
                      <input className="input" required value={guestName} onChange={(e) => setGuestName(e.target.value)} />
                    </div>
                    <div>
                      <label className="field-label">Numer telefonu</label>
                      <input className="input" type="tel" required value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} />
                    </div>
                    <div>
                      <label className="field-label">Adres e-mail</label>
                      <input className="input" type="email" required value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} />
                    </div>
                  </div>

                  <div className="grid-2">
                    <div>
                      <label className="field-label">Sposób odbioru / dostawy</label>
                      <select className="select" value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)}>
                        <option value="PICKUP">Odbiór osobisty (0 zł)</option>
                        <option value="DELIVERY">Dostawa pod wskazany adres (+50 zł)</option>
                      </select>
                    </div>
                    <div>
                      <label className="field-label">Metoda płatności</label>
                      <select className="select" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                        <option value="BLIK">BLIK</option>
                        <option value="CARD">Karta płatnicza</option>
                        <option value="CASH">Gotówka przy odbiorze</option>
                      </select>
                    </div>
                  </div>

                  {deliveryType === 'DELIVERY' && (
                    <div className="box grid-auto">
                      <input className="input" required placeholder="Ulica i nr domu" value={street} onChange={(e) => setStreet(e.target.value)} />
                      <input className="input" required placeholder="Miejscowość" value={city} onChange={(e) => setCity(e.target.value)} />
                      <input className="input" required placeholder="Kod pocztowy (00-000)" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
                    </div>
                  )}

                  <div className="box" style={{ fontSize: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span>Suma pozycji w koszyku ({cartItems.length}):</span>
                      <strong>{itemsTotal.toFixed(2)} zł</strong>
                    </div>
                    {deliveryCost > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span>Koszt dostawy:</span>
                        <strong>+{deliveryCost.toFixed(2)} zł</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${THEME.borderDivider}`, paddingTop: '6px', marginTop: '4px', fontSize: '1.05rem', fontWeight: 800 }}>
                      <span>Łącznie do zapłaty:</span>
                      <span>{grandTotal.toFixed(2)} zł</span>
                    </div>
                  </div>

                  {submitStatus.error && <div className="alert alert-error">{submitStatus.error}</div>}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary" style={{ padding: '11px 24px' }} disabled={submitStatus.loading}>
                      <CreditCard size={18} /> {submitStatus.loading ? 'Przetwarzanie...' : 'Potwierdź i zamów wszystko'}
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
