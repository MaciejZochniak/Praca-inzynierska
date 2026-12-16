import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { User, Clock, ArrowLeft, Package, BarChart3 } from 'lucide-react'
import logoImage from './assets/GardenBookingLogo.png'
import ProfileTab from './components/ProfileTab'
import ReservationsTab from './components/ReservationsTab'
import StaffScheduleTab from './components/StaffScheduleTab'
import AdminOfferTab from './components/AdminOfferTab'
import AdminAnalyticsTab from './components/AdminAnalyticsTab'

export default function UserPage({ currentUser, onUserUpdate, onRebookItem }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const isAdmin = currentUser?.role === 'ADMIN'
  const isEmployee = currentUser?.role === 'EMPLOYEE'
  const isStaff = isAdmin || isEmployee

  useEffect(() => {
    if (!currentUser) navigate('/auth')
  }, [currentUser, navigate])

  const tabFromUrl = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(() => {
    if (isAdmin) return ['OFFER', 'ANALYTICS', 'SCHEDULE'].includes(tabFromUrl) ? tabFromUrl : 'SCHEDULE'
    return tabFromUrl === 'RESERVATIONS' ? 'RESERVATIONS' : 'PROFILE'
  })

  useEffect(() => {
    if (isAdmin) {
      if (['OFFER', 'ANALYTICS', 'SCHEDULE'].includes(tabFromUrl)) setActiveTab(tabFromUrl)
      else if (tabFromUrl === 'RESERVATIONS' || tabFromUrl === 'PROFILE') setActiveTab('SCHEDULE')
    } else if (tabFromUrl === 'RESERVATIONS' || tabFromUrl === 'PROFILE') {
      setActiveTab(tabFromUrl)
    }
  }, [tabFromUrl, isAdmin])

  const switchTab = (tab) => {
    setActiveTab(tab)
    setSearchParams({ tab })
  }

  if (!currentUser) return null

  return (
    <div className="page-shell">
      <nav className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/" className="brand-link">
            <img src={logoImage} alt="GardenBooking" className="brand-logo" />
            <span className="brand-title">Garden<span className="brand-accent">Booking</span></span>
          </Link>
          <span className="hide-mobile" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            / {isAdmin ? 'Panel administratora' : isEmployee ? 'Panel pracownika' : 'Panel klienta'}
          </span>
        </div>

        <Link to="/" className="btn btn-sm" title="Strona główna">
          <ArrowLeft size={16} /> <span className="hide-mobile">Strona główna</span>
        </Link>
      </nav>

      <main className="container">
        <div className="card">
          <div className="tabs-bar">
            {isAdmin ? (
              <>
                <button type="button" className={`tab-btn ${activeTab === 'SCHEDULE' ? 'active' : ''}`} onClick={() => switchTab('SCHEDULE')}>
                  <Clock size={18} /> Grafik
                </button>
                <button type="button" className={`tab-btn ${activeTab === 'OFFER' ? 'active' : ''}`} onClick={() => switchTab('OFFER')}>
                  <Package size={18} /> Oferta
                </button>
                <button type="button" className={`tab-btn ${activeTab === 'ANALYTICS' ? 'active' : ''}`} onClick={() => switchTab('ANALYTICS')}>
                  <BarChart3 size={18} /> Analiza
                </button>
              </>
            ) : (
              <>
                <button type="button" className={`tab-btn ${activeTab === 'PROFILE' ? 'active' : ''}`} onClick={() => switchTab('PROFILE')}>
                  <User size={16} /> Dane profilu
                </button>
                <button type="button" className={`tab-btn ${activeTab === 'RESERVATIONS' ? 'active' : ''}`} onClick={() => switchTab('RESERVATIONS')}>
                  <Clock size={16} /> {isEmployee ? 'Grafik zadań' : 'Rezerwacje i historia'}
                </button>
              </>
            )}
          </div>

          <div className="panel-body">
            {!isAdmin && activeTab === 'PROFILE' && (
              <ProfileTab currentUser={currentUser} isEmployee={isEmployee} onUserUpdate={onUserUpdate} />
            )}

            {!isStaff && activeTab === 'RESERVATIONS' && (
              <ReservationsTab
                currentUser={currentUser}
                onRebook={(res) => (onRebookItem ? onRebookItem({ id: res.itemId, name: res.itemName }) : navigate('/'))}
              />
            )}

            {isStaff && (activeTab === 'RESERVATIONS' || activeTab === 'SCHEDULE') && (
              <StaffScheduleTab currentUser={currentUser} isAdmin={isAdmin} />
            )}

            {isAdmin && activeTab === 'OFFER' && <AdminOfferTab />}
            {isAdmin && activeTab === 'ANALYTICS' && <AdminAnalyticsTab />}
          </div>
        </div>
      </main>
    </div>
  )
}
