import { useEffect, useState, useMemo, useRef } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { Phone, ShoppingCart, CalendarCheck, User, LogOut, LogIn, UserPlus, ChevronDown } from 'lucide-react'
import logoImage from './assets/GardenBookingLogo.png'
import AuthPage from './AuthPage'
import UserPage from './UserPage'
import ItemPage from './ItemPage'
import CartPage from './CartPage'
import { API_BASE, THEME, isServiceItem, cleanItemName, resolveImgUrl } from './api'

function getCartKeyForUser(user) {
  const id = user?.userId || user?.id || user?.email
  return id ? `garden_cart_user_${id}` : 'garden_cart_guest'
}

function loadCart(user) {
  try {
    const raw = localStorage.getItem(getCartKeyForUser(user))
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function GlobalFooter() {
  return (
    <footer style={{ backgroundColor: THEME.surface, padding: '2rem 1.5rem 1.5rem', marginTop: 'auto', width: '100%' }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto 1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
        <div>
          <strong style={{ display: 'block', marginBottom: '0.4rem' }}>GardenBooking</strong>
          <span style={{ color: THEME.textMuted, fontSize: '0.84rem' }}>Wypożyczalnia sprzętu i rezerwacja usług ogrodniczych.</span>
        </div>
        <div>
          <strong style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem' }}>Kontakt</strong>
          <div style={{ fontSize: '0.84rem', color: THEME.textMuted, lineHeight: 1.6 }}>ul. Ogrodowa 15, 00-001 Warszawa</div>
          <div style={{ fontSize: '0.84rem', color: THEME.textMuted, lineHeight: 1.6 }}>Tel.: +48 123 456 789 | kontakt@gardenbooking.pl</div>
        </div>
        <div>
          <strong style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem' }}>Godziny otwarcia</strong>
          <div style={{ fontSize: '0.84rem', color: THEME.textMuted, lineHeight: 1.6 }}>Pon. - Pt.: 08:00 - 18:00</div>
          <div style={{ fontSize: '0.84rem', color: THEME.textMuted, lineHeight: 1.6 }}>Sob.: 08:00 - 14:00</div>
        </div>
        <div>
          <strong style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.9rem' }}>Informacje i RODO</strong>
          <div style={{ fontSize: '0.84rem', color: THEME.textMuted, lineHeight: 1.6 }}>Regulamin • Polityka prywatności • Cennik transportu</div>
        </div>
      </div>
      <div style={{ maxWidth: '1240px', margin: '0 auto', paddingTop: '1rem', borderTop: `1px solid ${THEME.borderDivider}`, textAlign: 'center', fontSize: '0.76rem', color: THEME.textMuted }}>
        © {new Date().getFullYear()} GardenBooking. Wszelkie prawa zastrzeżone.
      </div>
    </footer>
  )
}

function HomeCatalog({ currentUser, handleLogout, cartCount }) {
  const navigate = useNavigate()
  const catalogRef = useRef(null)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [mainType, setMainType] = useState('ALL')
  const [selectedCategory, setSelectedCategory] = useState('WSZYSTKIE')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('DEFAULT')

  useEffect(() => {
    const controller = new AbortController()
    fetch(`${API_BASE}/api/items`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Błąd HTTP: ${res.status}`)
        return res.json()
      })
      .then((data) => { setItems(Array.isArray(data) ? data : []); setLoading(false) })
      .catch((err) => { if (err.name !== 'AbortError') { setError(err.message); setLoading(false) } })
    return () => controller.abort()
  }, [])

  const scrollToCatalog = (typeFilter) => {
    setMainType(typeFilter)
    setSelectedCategory('WSZYSTKIE')
    catalogRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const availableCategories = useMemo(() => {
    const relevant = items.filter((i) => mainType === 'ALL' || (mainType === 'SERVICE' ? isServiceItem(i) : !isServiceItem(i)))
    return ['WSZYSTKIE', ...new Set(relevant.map((i) => i.category?.name).filter(Boolean))]
  }, [items, mainType])

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase()
    const filtered = items.filter((item) => {
      const srv = isServiceItem(item)
      if (mainType === 'EQUIPMENT' && srv) return false
      if (mainType === 'SERVICE' && !srv) return false
      if (selectedCategory !== 'WSZYSTKIE' && item.category?.name !== selectedCategory) return false
      return `${item.name || ''} ${item.brand || ''} ${item.description || ''}`.toLowerCase().includes(q)
    })

    return [...filtered].sort((a, b) => {
      if (sortBy === 'PRICE_ASC') return Number(a.price) - Number(b.price)
      if (sortBy === 'PRICE_DESC') return Number(b.price) - Number(a.price)
      if (sortBy === 'NAME_ASC') return (a.name || '').localeCompare(b.name || '', 'pl')
      if (sortBy === 'NAME_DESC') return (b.name || '').localeCompare(a.name || '', 'pl')
      return 0
    })
  }, [items, mainType, selectedCategory, searchQuery, sortBy])

  const iconBtn = { position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '38px', height: '38px', borderRadius: '4px', border: 'none', backgroundColor: THEME.white, color: THEME.textDark, cursor: 'pointer', padding: 0 }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: THEME.white }}>
      <nav className="navbar" style={{ position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 100 }}>
        <div className="brand-link" style={{ cursor: 'pointer' }} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <img src={logoImage} alt="Logo" className="brand-logo" />
          <span className="brand-title hide-mobile">Garden<span className="brand-accent">Booking</span></span>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button type="button" title="Kontakt" style={iconBtn} onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })}>
            <Phone size={18} />
          </button>

          <button type="button" title="Koszyk" style={iconBtn} onClick={() => navigate('/cart')}>
            <ShoppingCart size={18} />
            {cartCount > 0 && (
              <span style={{ position: 'absolute', top: '-4px', right: '-4px', minWidth: '18px', height: '18px', padding: '0 4px', backgroundColor: THEME.primary, color: THEME.white, fontSize: '0.68rem', fontWeight: 800, borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {cartCount}
              </span>
            )}
          </button>

          {currentUser ? (
            <>
              <button
                type="button"
                title={currentUser.role === 'ADMIN' ? 'Panel administratora' : currentUser.role === 'EMPLOYEE' ? 'Grafik zadań' : 'Rezerwacje'}
                style={iconBtn}
                onClick={() => navigate(currentUser.role === 'ADMIN' ? '/user?tab=SCHEDULE' : '/user?tab=RESERVATIONS')}
              >
                <CalendarCheck size={18} />
              </button>
              <button
                type="button"
                title={`Profil (${currentUser.firstName || currentUser.email})`}
                style={iconBtn}
                onClick={() => navigate(currentUser.role === 'ADMIN' ? '/user?tab=OFFER' : '/user?tab=PROFILE')}
              >
                <User size={18} />
              </button>
              <button type="button" title="Wyloguj się" style={iconBtn} onClick={handleLogout}>
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <button type="button" title="Zaloguj się" style={iconBtn} onClick={() => navigate('/auth?mode=LOGIN')}>
                <LogIn size={18} />
              </button>
              <button type="button" title="Zarejestruj się" style={{ ...iconBtn, backgroundColor: THEME.primary, color: THEME.white }} onClick={() => navigate('/auth?mode=REGISTER')}>
                <UserPlus size={18} />
              </button>
            </>
          )}
        </div>
      </nav>

      <section style={{ minHeight: '100vh', paddingTop: '65px', width: '100%', backgroundColor: THEME.primary, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center' }}>
        <div />
        <div style={{ maxWidth: '920px', width: '100%', padding: '1rem 1.5rem', textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: THEME.white, margin: '0 0 0.5rem 0' }}>Wybierz czego potrzebujesz</h1>
          <p style={{ fontSize: '0.95rem', color: '#e2e8f0', margin: '0 0 2rem 0' }}>
            Wypożycz maszynę do samodzielnej pracy lub zamów usługę ogrodniczą.
          </p>

          <div className="grid-2">
            <div className="card" style={{ padding: '2rem 1.5rem', cursor: 'pointer', textAlign: 'center' }} onClick={() => scrollToCatalog('EQUIPMENT')}>
              <h2 style={{ fontSize: '1.35rem', margin: '0 0 0.4rem 0' }}>Wypożycz sprzęt</h2>
              <span style={{ fontSize: '0.88rem', color: THEME.textMuted }}>Kosiarki, aeratory, glebogryzarki i inne maszyny</span>
            </div>
            <div className="card" style={{ padding: '2rem 1.5rem', cursor: 'pointer', textAlign: 'center' }} onClick={() => scrollToCatalog('SERVICE')}>
              <h2 style={{ fontSize: '1.35rem', margin: '0 0 0.4rem 0' }}>Zamów usługę</h2>
              <span style={{ fontSize: '0.88rem', color: THEME.textMuted }}>Koszenie, wertykulacja oraz kompleksowe prace ogrodowe</span>
            </div>
          </div>
        </div>

        <div onClick={() => scrollToCatalog('ALL')} style={{ paddingBottom: '1.5rem', cursor: 'pointer', color: THEME.white, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Przewiń w dół, aby zobaczyć pełną ofertę</span>
          <ChevronDown size={20} />
        </div>
      </section>

      <main ref={catalogRef} style={{ maxWidth: '1240px', width: '100%', margin: '0 auto', padding: '4.5rem 1.5rem 3rem', flex: 1 }}>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `Cała oferta (${items.length})` },
            { id: 'EQUIPMENT', label: `Sprzęt (${items.filter((i) => !isServiceItem(i)).length})` },
            { id: 'SERVICE', label: `Usługi (${items.filter((i) => isServiceItem(i)).length})` }
          ].map((tab) => (
            <button key={tab.id} type="button" className={`btn ${mainType === tab.id ? 'btn-primary' : ''}`} onClick={() => { setMainType(tab.id); setSelectedCategory('WSZYSTKIE') }}>
              {tab.label}
            </button>
          ))}
        </div>

        <div className="box grid-auto" style={{ marginBottom: '1.5rem', alignItems: 'end' }}>
          <div>
            <label className="field-label">Szukaj</label>
            <input className="input" placeholder="Nazwa, marka lub opis..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <div>
            <label className="field-label">Kategoria</label>
            <select className="select" value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)}>
              {availableCategories.map((cat) => <option key={cat} value={cat}>{cat === 'WSZYSTKIE' ? 'Wszystkie kategorie' : cat}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label">Sortowanie</label>
            <select className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="DEFAULT">Domyślne</option>
              <option value="PRICE_ASC">Cena: od najniższej</option>
              <option value="PRICE_DESC">Cena: od najwyższej</option>
              <option value="NAME_ASC">Nazwa: A - Z</option>
              <option value="NAME_DESC">Nazwa: Z - A</option>
            </select>
          </div>
        </div>

        {loading && <p style={{ textAlign: 'center', padding: '2rem', color: THEME.textMuted }}>Ładowanie katalogu...</p>}
        {error && <div className="alert alert-error">Błąd pobierania: {error}</div>}

        {!loading && !error && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.25rem' }}>
            {filteredItems.map((item) => {
              const service = isServiceItem(item)
              return (
                <div key={item.id} className="catalog-card" onClick={() => navigate(`/item/${item.id}`)}>
                  <div>
                    <div style={{ position: 'relative', height: '180px', backgroundColor: '#f1f5f9', borderBottom: `1px solid ${THEME.borderDivider}` }}>
                      <img
                        src={resolveImgUrl(item.imageUrl, 'https://placehold.co/400x260/f1f5f9/475569?text=GardenBooking')}
                        alt={item.name || 'Oferta'}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span className="badge" style={{ position: 'absolute', top: '8px', left: '8px', backgroundColor: THEME.white }}>
                        {service ? 'Usługa' : 'Sprzęt'}
                      </span>
                      {!service && item.brand && (
                        <span className="badge" style={{ position: 'absolute', top: '8px', right: '8px', backgroundColor: THEME.white }}>
                          {item.brand}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: '1rem' }}>
                      <div style={{ fontSize: '0.75rem', color: THEME.textMuted, marginBottom: '4px' }}>{item.category?.name}</div>
                      <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '1rem' }}>{cleanItemName(item.name)}</h3>
                      <p style={{ color: THEME.textMuted, fontSize: '0.84rem', lineHeight: 1.45, margin: 0 }}>{item.description}</p>
                    </div>
                  </div>
                  <div style={{ padding: '0.85rem 1rem', backgroundColor: THEME.surface, borderTop: `1px solid ${THEME.borderDivider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: THEME.textMuted, display: 'block' }}>{service ? 'Cena bazowa od:' : 'Cena za dobę:'}</span>
                      <strong style={{ fontSize: '1.15rem' }}>{Number(item.price).toFixed(2)} zł</strong>
                    </div>
                    <span className="btn btn-primary btn-sm">{service ? 'Umów konsultację' : 'Sprawdź dostępność'}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default function App() {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('garden_user')) || null } catch { return null }
  })
  const [cartItems, setCartItems] = useState(() => loadCart(currentUser))

  const updateCart = (updater) => {
    const next = typeof updater === 'function' ? updater(cartItems) : updater
    localStorage.setItem(getCartKeyForUser(currentUser), JSON.stringify(next))
    setCartItems(next)
  }

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData)
    localStorage.setItem('garden_user', JSON.stringify(userData))
    setCartItems(loadCart(userData))
  }

  const handleLogout = () => {
    setCurrentUser(null)
    localStorage.removeItem('garden_user')
    setCartItems(loadCart(null))
    navigate('/')
  }

  return (
    <div className="page-shell">
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Routes>
          <Route path="/" element={<HomeCatalog currentUser={currentUser} handleLogout={handleLogout} cartCount={cartItems.length} />} />
          <Route path="/item/:id" element={<ItemPage currentUser={currentUser} onAddToCart={(e) => updateCart((p) => [...p, { ...e, cartEntryId: `${Date.now()}-${Math.random()}` }])} cartCount={cartItems.length} />} />
          <Route path="/cart" element={<CartPage currentUser={currentUser} cartItems={cartItems} onRemoveFromCart={(id) => updateCart((p) => p.filter((x) => x.cartEntryId !== id))} onClearCart={() => updateCart([])} />} />
          <Route path="/auth" element={<AuthPage onLoginSuccess={handleLoginSuccess} />} />
          <Route path="/user" element={<UserPage currentUser={currentUser} onUserUpdate={handleLoginSuccess} onRebookItem={(i) => i?.id && navigate(`/item/${i.id}`)} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <GlobalFooter />
    </div>
  )
}
