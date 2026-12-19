import { useState, useEffect, useMemo } from 'react'
import { ChevronDown, ChevronUp, Calendar } from 'lucide-react'
import {
  API_BASE,
  THEME,
  authHeaders,
  parseJsonSafe,
  cleanItemName,
  isServiceReservation,
  isConsultationRecord,
  getStatusLabel,
  formatDateShort,
  formatDateTimeShort
} from '../api'
import { mapServerErrors, fieldInputClass } from '../validation'

function mapReservationsToTasks(list) {
  const rows = []
  for (const r of list) {
    const isService = isServiceReservation(r)
    const isConsult = isConsultationRecord(r)

    if (isConsult) {
      rows.push({
        ...r, rowKey: `${r.id}-CONSULT`, taskKind: 'CONSULTATION', taskLabel: 'Konsultacja telefoniczna',
        rawDate: r.startDate, displayDate: formatDateTimeShort(r.startDate),
        isServiceType: true, isDone: r.status === 'COMPLETED', isCancelled: r.status === 'CANCELLED'
      })
    } else if (isService) {
      rows.push({
        ...r, rowKey: `${r.id}-SERVICE`, taskKind: 'SERVICE', taskLabel: 'Usługa do realizacji',
        rawDate: r.startDate, displayDate: formatDateShort(r.startDate),
        isServiceType: true, isDone: r.status === 'COMPLETED', isCancelled: r.status === 'CANCELLED'
      })
    } else {
      rows.push({
        ...r, rowKey: `${r.id}-OUT`, taskKind: 'HANDOVER_OUT', taskLabel: 'Wydanie sprzętu',
        rawDate: r.startDate, displayDate: formatDateShort(r.startDate),
        isServiceType: false, isDone: r.status === 'CONFIRMED' || r.status === 'COMPLETED', isCancelled: r.status === 'CANCELLED'
      })
      rows.push({
        ...r, rowKey: `${r.id}-IN`, taskKind: 'HANDOVER_IN', taskLabel: 'Odbiór sprzętu',
        rawDate: r.endDate, displayDate: formatDateShort(r.endDate),
        isServiceType: false, isDone: r.status === 'COMPLETED', isCancelled: r.status === 'CANCELLED'
      })
    }
  }
  return rows
}

export default function StaffScheduleTab({ currentUser, isAdmin }) {
  const [reservations, setReservations] = useState([])
  const [staffNames, setStaffNames] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState(null)

  const [taskFilter, setTaskFilter] = useState('ALL')
  const [employeeFilter, setEmployeeFilter] = useState('ALL')
  const [openCurrent, setOpenCurrent] = useState(true)
  const [openHistory, setOpenHistory] = useState(false)

  // Filtry historii (admin podaje zakres dat przed pobraniem)
  const [histSearch, setHistSearch] = useState('')
  const [histType, setHistType] = useState('ALL')
  const [histCategory, setHistCategory] = useState('ALL')
  const [histDateFrom, setHistDateFrom] = useState('')
  const [histDateTo, setHistDateTo] = useState('')
  const [histSortBy, setHistSortBy] = useState('DATE_DESC')
  const [appliedRange, setAppliedRange] = useState(null)
  const [adminHistory, setAdminHistory] = useState([])
  const [histLoading, setHistLoading] = useState(false)
  const [histError, setHistError] = useState(null)

  // Modale
  const [activeConsultation, setActiveConsultation] = useState(null)
  const [consultForm, setConsultForm] = useState({ agreedPrice: '', estimatedDuration: '1 dzień (ok. 6 godz.)', details: '' })
  const [consultErrors, setConsultErrors] = useState({})
  const [consultSaving, setConsultSaving] = useState(false)
  const [confirmAction, setConfirmAction] = useState(null)

  const loadSchedule = () => {
    const uid = currentUser?.userId || currentUser?.id
    if (!uid) return
    setLoading(true)

    if (isAdmin) {
      Promise.all([
        fetch(`${API_BASE}/api/reservations/admin/current`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : [])),
        fetch(`${API_BASE}/api/reservations/employees`, { headers: authHeaders() }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
      ])
        .then(([curr, emps]) => {
          setReservations(Array.isArray(curr) ? curr : [])
          if (Array.isArray(emps)) setStaffNames(emps)
        })
        .catch(() => setReservations([]))
        .finally(() => setLoading(false))

      if (appliedRange?.from && appliedRange?.to) {
        fetchAdminHistory(appliedRange.from, appliedRange.to)
      }
      return
    }

    fetch(`${API_BASE}/api/reservations/schedule/${uid}`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setReservations(Array.isArray(data) ? data : []))
      .catch(() => setReservations([]))
      .finally(() => setLoading(false))
  }

  const fetchAdminHistory = async (fromDate, toDate) => {
    if (!fromDate || !toDate) return setHistError('Wybierz obie daty')
    if (fromDate > toDate) return setHistError('Nieprawidłowy zakres dat')
    setHistLoading(true)
    setHistError(null)
    try {
      const res = await fetch(
        `${API_BASE}/api/reservations/admin/history?from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}`,
        { headers: authHeaders() }
      )
      if (!res.ok) {
        const errData = await parseJsonSafe(res)
        throw new Error(errData.message || `Błąd pobierania historii (${res.status})`)
      }
      const data = await res.json()
      setAdminHistory(Array.isArray(data) ? data : [])
      setAppliedRange({ from: fromDate, to: toDate })
    } catch (err) {
      setAdminHistory([])
      setHistError(err.message || 'Nie udało się pobrać historii zleceń dla wybranego zakresu dat.')
    } finally {
      setHistLoading(false)
    }
  }

  useEffect(() => {
    loadSchedule()
  }, [currentUser, isAdmin])

  const handleStatusUpdate = async (reservationId, nextStatus) => {
    setActionError(null)
    try {
      const res = await fetch(`${API_BASE}/api/reservations/${reservationId}/status?status=${nextStatus}`, {
        method: 'PATCH',
        headers: authHeaders()
      })
      if (!res.ok) {
        const data = await parseJsonSafe(res)
        setActionError(data.message || 'Nie udało się zaktualizować statusu.')
        return false
      }
      loadSchedule()
      return true
    } catch {
      setActionError('Błąd połączenia przy aktualizacji statusu.')
      return false
    }
  }

  const handleConfirmConsultation = async (e) => {
    e.preventDefault()
    if (!activeConsultation) return
    setActionError(null)

    const errs = {}
    const priceNum = Number(consultForm.agreedPrice)
    if (consultForm.agreedPrice === '' || Number.isNaN(priceNum) || priceNum <= 0) {
      errs.agreedPrice = 'Kwota musi być większa od 0'
    } else if (priceNum > 99999999.99) {
      errs.agreedPrice = 'Kwota jest za wysoka'
    }
    const durTrim = (consultForm.estimatedDuration || '').trim()
    if (!durTrim) errs.estimatedDuration = 'Wpisz czas realizacji'
    else if (durTrim.length > 100) errs.estimatedDuration = 'Czas realizacji jest za długi'
    const detTrim = (consultForm.details || '').trim()
    if (!detTrim) errs.details = 'Wpisz szczegóły'
    else if (detTrim.length > 2000) errs.details = 'Opis jest za długi'

    if (Object.keys(errs).length > 0) {
      setConsultErrors(errs)
      setActionError('Popraw zaznaczone pola')
      return
    }
    setConsultErrors({})
    setConsultSaving(true)

    const cid = activeConsultation.id || activeConsultation.reservationId
    try {
      const res = await fetch(`${API_BASE}/api/reservations/${cid}/confirm-consultation`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          agreedPrice: priceNum,
          estimatedDuration: durTrim,
          details: detTrim
        })
      })
      if (!res.ok) {
        const data = await parseJsonSafe(res)
        const srvErrors = mapServerErrors(data)
        if (Object.keys(srvErrors).length > 0) setConsultErrors(srvErrors)
        setActionError(data.message || `Błąd zapisu (${res.status})`)
        return
      }
      setActiveConsultation(null)
      setConsultErrors({})
      setConsultForm({ agreedPrice: '', estimatedDuration: '1 dzień (ok. 6 godz.)', details: '' })
      loadSchedule()
    } catch {
      setActionError('Błąd połączenia z serwerem')
    } finally {
      setConsultSaving(false)
    }
  }

  const allCurrentTasks = useMemo(() => mapReservationsToTasks(reservations), [reservations])
  const historyTasks = useMemo(() => {
    const source = isAdmin ? (appliedRange ? mapReservationsToTasks(adminHistory) : []) : allCurrentTasks
    return source
  }, [isAdmin, appliedRange, adminHistory, allCurrentTasks])

  const availableStaff = useMemo(() => {
    const set = new Set(staffNames)
    for (const r of [...allCurrentTasks, ...historyTasks]) {
      if (r.assignedEmployeeName && r.assignedEmployeeName !== 'Nieprzypisany') {
        set.add(r.assignedEmployeeName)
      }
    }
    return Array.from(set)
  }, [staffNames, allCurrentTasks, historyTasks])

  const availableCategories = useMemo(() => {
    return Array.from(new Set(
      historyTasks
        .filter((r) => histType === 'ALL' || (histType === 'SERVICE' ? r.isServiceType : !r.isServiceType))
        .map((r) => r.categoryName)
        .filter(Boolean)
    ))
  }, [historyTasks, histType])

  const currentTasks = useMemo(() => {
    return allCurrentTasks.filter((t) => {
      if (t.isDone || t.isCancelled) return false
      if (taskFilter !== 'ALL' && t.taskKind !== taskFilter) return false
      if (isAdmin && employeeFilter !== 'ALL' && t.assignedEmployeeName !== employeeFilter) return false
      return true
    })
  }, [allCurrentTasks, taskFilter, isAdmin, employeeFilter])

  const doneTasks = useMemo(() => {
    if (isAdmin && !appliedRange) return []
    const from = isAdmin ? appliedRange.from : histDateFrom
    const to = isAdmin ? appliedRange.to : histDateTo
    const q = histSearch.trim().toLowerCase()

    const filtered = historyTasks.filter((t) => {
      if (!t.isDone && !t.isCancelled) return false
      if (taskFilter !== 'ALL' && t.taskKind !== taskFilter) return false
      if (isAdmin && employeeFilter !== 'ALL' && t.assignedEmployeeName !== employeeFilter) return false
      if (histType === 'EQUIPMENT' && t.isServiceType) return false
      if (histType === 'SERVICE' && !t.isServiceType) return false
      if (histCategory !== 'ALL' && t.categoryName !== histCategory) return false

      const dateOnly = t.rawDate ? String(t.rawDate).slice(0, 10) : ''
      if (from && (!dateOnly || dateOnly < from)) return false
      if (to && (!dateOnly || dateOnly > to)) return false

      if (q) {
        const hay = `${cleanItemName(t.itemName)} ${t.clientName || ''} ${t.assignedEmployeeName || ''} ${t.categoryName || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...filtered].sort((a, b) => {
      if (histSortBy === 'NAME_ASC') return cleanItemName(a.itemName).localeCompare(cleanItemName(b.itemName), 'pl')
      const ta = a.rawDate ? new Date(a.rawDate).getTime() : 0
      const tb = b.rawDate ? new Date(b.rawDate).getTime() : 0
      return histSortBy === 'DATE_ASC' ? ta - tb : tb - ta
    })
  }, [historyTasks, isAdmin, appliedRange, histDateFrom, histDateTo, histSearch, taskFilter, employeeFilter, histType, histCategory, histSortBy])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: 'Wszystkie typy' },
            { id: 'CONSULTATION', label: 'Konsultacje' },
            { id: 'SERVICE', label: 'Usługi' },
            { id: 'HANDOVER_OUT', label: 'Wydania sprzętu' },
            { id: 'HANDOVER_IN', label: 'Odbiory sprzętu' }
          ].map((cat) => (
            <button key={cat.id} type="button" className={`btn btn-sm ${taskFilter === cat.id ? 'btn-primary' : ''}`} onClick={() => setTaskFilter(cat.id)}>
              {cat.label}
            </button>
          ))}
        </div>

        {isAdmin && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="field-label" style={{ margin: 0 }}>Pracownik:</span>
            <select className="select" style={{ width: 'auto' }} value={employeeFilter} onChange={(e) => setEmployeeFilter(e.target.value)}>
              <option value="ALL">Wszyscy pracownicy</option>
              {availableStaff.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </div>
        )}
      </div>

      {loading && <p style={{ color: THEME.textMuted, fontSize: '0.85rem' }}>Ładowanie grafiku...</p>}

      {!loading && (
        <>
          <div className="section-card">
            <button type="button" className="section-header" onClick={() => setOpenCurrent(!openCurrent)}>
              <span>Bieżący grafik zadań do wykonania ({currentTasks.length})</span>
              {openCurrent ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {openCurrent && (
              currentTasks.length === 0 ? (
                <div style={{ padding: '1rem', fontSize: '0.84rem', color: THEME.textMuted }}>Brak bieżących zadań w grafiku.</div>
              ) : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Typ zadania</th>
                        <th>Nazwa</th>
                        <th>Data / Godzina</th>
                        {isAdmin && <th>Pracownik</th>}
                        <th>Klient i adres</th>
                        <th>Szczegóły / Kwota</th>
                        <th style={{ textAlign: 'right' }}>Akcja</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentTasks.map((task) => {
                        const name = cleanItemName(task.itemName)
                        const resId = task.id || task.reservationId
                        return (
                          <tr key={task.rowKey}>
                            <td><span className="badge">{task.taskLabel}</span></td>
                            <td style={{ fontWeight: 700 }}>{name}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>{task.displayDate}</td>
                            {isAdmin && <td style={{ fontWeight: 600 }}>{task.assignedEmployeeName || 'Nieprzypisany'}</td>}
                            <td>
                              <div><strong>{task.clientName}</strong> (tel. {task.clientPhone || '-'})</div>
                              <div style={{ color: THEME.textMuted, fontSize: '0.78rem' }}>{task.deliveryAddress}</div>
                            </td>
                            <td>
                              {task.taskKind === 'CONSULTATION' ? (
                                <span style={{ color: THEME.textMuted }}>{task.customerNotes || 'Konsultacja wstępna'}</span>
                              ) : (
                                <>
                                  <strong>{task.totalPrice} zł</strong>
                                  {task.customerNotes && <div style={{ color: THEME.textMuted, fontSize: '0.76rem' }}>{task.customerNotes}</div>}
                                </>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'inline-flex', gap: '6px' }}>
                                {task.taskKind === 'CONSULTATION' ? (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => {
                                      setActionError(null)
                                      setConsultErrors({})
                                      setActiveConsultation(task)
                                      setConsultForm({ agreedPrice: task.totalPrice || '', estimatedDuration: '1 dzień (ok. 6 godz.)', details: '' })
                                    }}
                                  >
                                    Wprowadź szczegóły
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => {
                                      setActionError(null)
                                      setConfirmAction({
                                        resId,
                                        nextStatus: task.taskKind === 'HANDOVER_OUT' ? 'CONFIRMED' : 'COMPLETED',
                                        title: 'Potwierdzenie wykonania zadania',
                                        message: `Oznaczyć zadanie „${task.taskLabel}: ${name}” jako wykonane?`
                                      })
                                    }}
                                  >
                                    Zakończone
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="btn btn-sm"
                                  onClick={() => {
                                    setActionError(null)
                                    setConfirmAction({
                                      resId,
                                      nextStatus: 'CANCELLED',
                                      title: 'Potwierdzenie anulowania',
                                      message: `Czy na pewno anulować „${name}” dla klienta ${task.clientName}?`
                                    })
                                  }}
                                >
                                  Anuluj
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>

          <div className="section-card">
            <button type="button" className="section-header" onClick={() => setOpenHistory(!openHistory)}>
              <span>Historia zadań zakończonych i anulowanych ({isAdmin && !appliedRange ? 'wybierz zakres dat' : doneTasks.length})</span>
              {openHistory ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {openHistory && (
              <div>
                <form
                  className="filter-bar"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (isAdmin) fetchAdminHistory(histDateFrom, histDateTo)
                  }}
                >
                  <div>
                    <label className="field-label">Wyszukaj</label>
                    <input className="input" placeholder="Nazwa, klient, pracownik..." value={histSearch} onChange={(e) => setHistSearch(e.target.value)} />
                  </div>
                  <div>
                    <label className="field-label">Typ oferty</label>
                    <select className="select" value={histType} onChange={(e) => { setHistType(e.target.value); setHistCategory('ALL') }}>
                      <option value="ALL">Sprzęt i usługi</option>
                      <option value="EQUIPMENT">Tylko sprzęt</option>
                      <option value="SERVICE">Tylko usługi</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Kategoria</label>
                    <select className="select" value={histCategory} onChange={(e) => setHistCategory(e.target.value)}>
                      <option value="ALL">Wszystkie</option>
                      {availableCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Data od {isAdmin && '*'}</label>
                    <input className="input" type="date" required={isAdmin} value={histDateFrom} onChange={(e) => { setHistDateFrom(e.target.value); setHistError(null) }} />
                  </div>
                  <div>
                    <label className="field-label">Data do {isAdmin && '*'}</label>
                    <input className="input" type="date" required={isAdmin} value={histDateTo} onChange={(e) => { setHistDateTo(e.target.value); setHistError(null) }} />
                  </div>
                  <div>
                    <label className="field-label">Sortowanie</label>
                    <select className="select" value={histSortBy} onChange={(e) => setHistSortBy(e.target.value)}>
                      <option value="DATE_DESC">Od najnowszych</option>
                      <option value="DATE_ASC">Od najstarszych</option>
                      <option value="NAME_ASC">Alfabetycznie (A - Z)</option>
                    </select>
                  </div>
                  {isAdmin && (
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button type="submit" className="btn btn-primary" disabled={histLoading}>
                        {histLoading ? 'Pobieranie...' : 'Pokaż historię'}
                      </button>
                      {(appliedRange || histDateFrom || histDateTo) && (
                        <button type="button" className="btn" onClick={() => { setHistDateFrom(''); setHistDateTo(''); setAppliedRange(null); setAdminHistory([]); setHistError(null) }}>
                          Wyczyść
                        </button>
                      )}
                    </div>
                  )}
                </form>

                {histError && <div className="alert alert-error" style={{ borderRadius: 0 }}>{histError}</div>}

                {isAdmin && !appliedRange ? (
                  <div style={{ padding: '1rem', fontSize: '0.84rem', color: THEME.textMuted, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Calendar size={16} color={THEME.primary} />
                    <span>Podaj <strong>Data od</strong> i <strong>Data do</strong> oraz kliknij <strong>Pokaż historię</strong>.</span>
                  </div>
                ) : histLoading ? (
                  <div style={{ padding: '1rem', fontSize: '0.84rem', color: THEME.textMuted }}>Ładowanie historii...</div>
                ) : doneTasks.length === 0 ? (
                  <div style={{ padding: '1rem', fontSize: '0.84rem', color: THEME.textMuted }}>Brak zadań spełniających kryteria.</div>
                ) : (
                  <div className="table-scroll">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Typ zadania</th>
                          <th>Kategoria</th>
                          <th>Nazwa</th>
                          <th>Data</th>
                          {isAdmin && <th>Pracownik</th>}
                          <th>Klient</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {doneTasks.map((t) => {
                          const st = getStatusLabel(t.status, t.isServiceType)
                          return (
                            <tr key={t.rowKey}>
                              <td>{t.taskLabel}</td>
                              <td style={{ color: THEME.textMuted }}>{t.categoryName}</td>
                              <td style={{ fontWeight: 700 }}>{cleanItemName(t.itemName)}</td>
                              <td style={{ color: THEME.textMuted, whiteSpace: 'nowrap' }}>{t.displayDate}</td>
                              {isAdmin && <td style={{ fontWeight: 600 }}>{t.assignedEmployeeName || 'Nieprzypisany'}</td>}
                              <td>{t.clientName}</td>
                              <td><span className="badge" style={{ color: st.color }}>{t.isCancelled ? 'Anulowane' : 'Zakończone'}</span></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {activeConsultation && (
        <div className="modal-backdrop" onClick={() => setActiveConsultation(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h4 style={{ margin: 0 }}>Ustalenia po konsultacji: {cleanItemName(activeConsultation.itemName)}</h4>
              <button type="button" className="btn btn-sm" onClick={() => setActiveConsultation(null)}>Zamknij</button>
            </div>
            <p style={{ fontSize: '0.82rem', color: THEME.textMuted, marginTop: 0 }}>
              Klient: <strong>{activeConsultation.clientName}</strong> (tel. {activeConsultation.clientPhone}) | {activeConsultation.customerNotes}
            </p>
            <form noValidate onSubmit={handleConfirmConsultation} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {actionError && <div className="alert alert-error">{actionError}</div>}
              <div className="grid-2">
                <div>
                  <label className="field-label">Ustalona kwota (zł)</label>
                  <input className={fieldInputClass('input', consultErrors.agreedPrice)} type="number" min="0.01" step="0.01" value={consultForm.agreedPrice} onChange={(e) => { setConsultForm({ ...consultForm, agreedPrice: e.target.value }); setConsultErrors((p) => ({ ...p, agreedPrice: undefined })) }} />
                  {consultErrors.agreedPrice && <span className="field-error">{consultErrors.agreedPrice}</span>}
                </div>
                <div>
                  <label className="field-label">Przybliżony czas realizacji</label>
                  <input className={fieldInputClass('input', consultErrors.estimatedDuration)} value={consultForm.estimatedDuration} onChange={(e) => { setConsultForm({ ...consultForm, estimatedDuration: e.target.value }); setConsultErrors((p) => ({ ...p, estimatedDuration: undefined })) }} />
                  {consultErrors.estimatedDuration && <span className="field-error">{consultErrors.estimatedDuration}</span>}
                </div>
              </div>
              <div>
                <label className="field-label">Szczegóły ustalone z klientem</label>
                <input className={fieldInputClass('input', consultErrors.details)} value={consultForm.details} onChange={(e) => { setConsultForm({ ...consultForm, details: e.target.value }); setConsultErrors((p) => ({ ...p, details: undefined })) }} />
                {consultErrors.details && <span className="field-error">{consultErrors.details}</span>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn" onClick={() => setActiveConsultation(null)}>Anuluj</button>
                <button type="submit" className="btn btn-primary" disabled={consultSaving}>
                  {consultSaving ? 'Zapisywanie...' : 'Zatwierdź szczegóły'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="modal-backdrop" onClick={() => setConfirmAction(null)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <h4 style={{ margin: '0 0 0.6rem 0' }}>{confirmAction.title}</h4>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: THEME.textMuted }}>{confirmAction.message}</p>
            {actionError && <div className="alert alert-error" style={{ marginBottom: '0.85rem' }}>{actionError}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => { setConfirmAction(null); setActionError(null) }}>Anuluj</button>
              <button
                type="button"
                className={`btn ${confirmAction.nextStatus === 'CANCELLED' ? 'btn-danger' : 'btn-primary'}`}
                onClick={async () => {
                  const ok = await handleStatusUpdate(confirmAction.resId, confirmAction.nextStatus)
                  if (ok) setConfirmAction(null)
                }}
              >
                {confirmAction.nextStatus === 'CANCELLED' ? 'Tak, anuluj' : 'Tak, zakończ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
