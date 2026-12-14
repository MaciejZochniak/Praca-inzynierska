import { useState, useEffect, useMemo } from 'react'
import { TrendingUp, AlertTriangle, Info, Calendar } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { API_BASE, THEME, authHeaders, cleanItemName } from '../api'

const MONTH_NAMES = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru']

function getPredictionRange(val) {
  const v = Number(val || 0)
  if (v === 0) return '0–1'
  return `${Math.max(0, v - 1)}–${v + (v >= 8 ? 2 : 1)}`
}

function DemandChart({ title, data, unitLabel, lineColor }) {
  return (
    <div className="card" style={{ padding: '12px 12px 8px 4px' }}>
      <div style={{ fontSize: '0.85rem', fontWeight: 800, paddingLeft: '10px', marginBottom: '6px' }}>{title}</div>
      <div style={{ width: '100%', height: '240px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 16, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: THEME.textDark, fontWeight: 600 }} axisLine={{ stroke: THEME.borderDefault }} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: THEME.textMuted }} axisLine={false} tickLine={false} allowDecimals={false} />
            <Tooltip isAnimationActive={false} formatter={(value, name) => [`${value} ${unitLabel}`, name]} />
            <Legend wrapperStyle={{ fontSize: '0.76rem', paddingTop: '6px' }} />
            <Line type="linear" dataKey="historia" name="Średnia z lat ubiegłych" stroke="#94a3b8" strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} connectNulls />
            <Line type="linear" dataKey="prognoza" name="Prognoza (12 mies.)" stroke={lineColor} strokeWidth={3.5} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function UtilizationTable({ title, rows }) {
  return (
    <div className="card">
      <div style={{ padding: '10px 12px', backgroundColor: THEME.surface, borderBottom: `1px solid ${THEME.borderDivider}`, fontSize: '0.85rem', fontWeight: 800 }}>
        {title} ({rows.length})
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nazwa</th>
              <th>Śr. godziny / mies.</th>
              <th style={{ textAlign: 'right' }}>Śr. utylizacja roczna</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.itemId}>
                <td>
                  <div style={{ fontWeight: 700 }}>{s.itemName}</div>
                  <div style={{ fontSize: '0.72rem', color: THEME.textMuted }}>{s.categoryName}</div>
                </td>
                <td style={{ color: THEME.textMuted, whiteSpace: 'nowrap' }}>{s.avgMonthlyHours.toFixed(1).replace('.', ',')} godz.</td>
                <td style={{ textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap' }}>{s.avgUtil.toFixed(1).replace('.', ',')}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AdminAnalyticsTab() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedMonth, setSelectedMonth] = useState('')
  const [typeFilter, setTypeFilter] = useState('ALL')
  const [showInfo, setShowInfo] = useState(false)

  useEffect(() => {
    setLoading(true)
    fetch(`${API_BASE}/api/analytics`, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false))
  }, [])

  const currentYm = useMemo(() => new Date().toISOString().slice(0, 7), [])
  const historyRows = useMemo(() => rows.filter((r) => !(r.forecast === true || r.totalRentalHours === null)), [rows])
  const forecastRows = useMemo(() => {
    const all = rows.filter((r) => r.forecast === true || r.totalRentalHours === null)
    const future = all.filter((r) => r.month > currentYm)
    return future.length > 0 ? future : all
  }, [rows, currentYm])

  const futureMonths = useMemo(() => [...new Set(forecastRows.map((r) => r.month))].sort(), [forecastRows])
  const activeMonth = futureMonths.includes(selectedMonth) ? selectedMonth : (futureMonths[0] || '')
  const monthIdx = futureMonths.indexOf(activeMonth)

  const chartData = useMemo(() => {
    const buildSeries = (isSrv) => {
      const months = MONTH_NAMES.map((label) => ({ label, histSum: 0, prognoza: null }))
      const years = new Set()
      for (const r of rows) {
        if (Boolean(r.service) !== isSrv || !r.month || r.month.length < 7) continue
        const m = Number(r.month.slice(5, 7)) - 1
        if (m < 0 || m > 11) continue
        const isF = r.forecast === true || r.totalRentalHours === null
        if (isF && r.month <= currentYm) continue
        const val = Number(r.forecastedDemand || 0)
        if (isF) {
          months[m].prognoza = (months[m].prognoza || 0) + val
        } else if (val > 0) {
          months[m].histSum += val
          years.add(r.month.slice(0, 4))
        }
      }
      const nYears = Math.max(1, years.size)
      return months.map((x) => ({ label: x.label, historia: x.histSum > 0 ? Math.round(x.histSum / nYears) : null, prognoza: x.prognoza }))
    }
    return { eq: buildSeries(false), srv: buildSeries(true) }
  }, [rows, currentYm])

  const historicalStats = useMemo(() => {
    const byItem = {}
    for (const r of historyRows) {
      if (!byItem[r.itemId]) {
        byItem[r.itemId] = { itemId: r.itemId, itemName: cleanItemName(r.itemName), categoryName: r.categoryName, service: Boolean(r.service), utilSum: 0, hoursSum: 0, count: 0 }
      }
      byItem[r.itemId].utilSum += Number(r.utilizationRate || 0)
      byItem[r.itemId].hoursSum += Number(r.totalRentalHours || 0)
      byItem[r.itemId].count += 1
    }
    const list = Object.values(byItem).map((x) => ({ ...x, avgUtil: x.utilSum / x.count, avgMonthlyHours: x.hoursSum / x.count }))
    return {
      equipment: list.filter((i) => !i.service).sort((a, b) => b.avgUtil - a.avgUtil),
      service: list.filter((i) => i.service).sort((a, b) => b.avgUtil - a.avgUtil)
    }
  }, [historyRows])

  const monthRows = useMemo(() => {
    return forecastRows
      .filter((r) => r.month === activeMonth)
      .map((r) => {
        const units = r.stockQuantity || 1
        const capacity = units * (r.service ? 6 : 8)
        const demand = Number(r.forecastedDemand || 0)
        const loadPct = Math.round((demand / capacity) * 100)
        return { ...r, units, capacity, loadPct, isHighLoad: loadPct >= 75, rangeLabel: getPredictionRange(demand) }
      })
  }, [forecastRows, activeMonth])

  const filteredTableRows = useMemo(() => {
    return monthRows
      .filter((r) => typeFilter === 'ALL' || (typeFilter === 'SERVICE' ? r.service : !r.service))
      .sort((a, b) => b.loadPct - a.loadPct || (b.forecastedDemand || 0) - (a.forecastedDemand || 0))
  }, [monthRows, typeFilter])

  const kpi = useMemo(() => {
    const eqDemand = monthRows.filter((r) => !r.service).reduce((s, r) => s + Number(r.forecastedDemand || 0), 0)
    const srvDemand = monthRows.filter((r) => r.service).reduce((s, r) => s + Number(r.forecastedDemand || 0), 0)
    const total = eqDemand + srvDemand
    const comparisons = []
    if (activeMonth.length === 7) {
      const y = Number(activeMonth.slice(0, 4))
      const mm = activeMonth.slice(5, 7)
      for (const offset of [1, 2, 3]) {
        const past = historyRows.filter((r) => r.month === `${y - offset}-${mm}`)
        const pastTotal = past.reduce((s, r) => s + Number(r.forecastedDemand || 0), 0)
        if (pastTotal > 0) {
          const pct = Math.round(((total - pastTotal) / pastTotal) * 100)
          comparisons.push({ label: `${mm}/${y - offset}`, pastTotal, diffText: `${pct >= 0 ? '+' : ''}${pct}%` })
        }
      }
    }
    return { total, eqDemand, srvDemand, highLoadCount: monthRows.filter((r) => r.isHighLoad).length, comparisons }
  }, [monthRows, historyRows, activeMonth])

  if (loading) return <p style={{ color: THEME.textMuted, fontSize: '0.85rem' }}>Ładowanie danych analitycznych i prognoz...</p>
  if (rows.length === 0) return <p style={{ color: THEME.textMuted, fontSize: '0.85rem' }}>Brak danych analitycznych do wyświetlenia.</p>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.9rem' }}>
          <h3 style={{ margin: 0, fontSize: '1.05rem' }}>Sezonowość i prognoza popytu</h3>
          <button type="button" className="btn btn-sm" onClick={() => setShowInfo(!showInfo)}>
            <Info size={14} /> Jak liczona jest prognoza?
          </button>
        </div>

        {showInfo && (
          <div className="card" style={{ padding: '10px 12px', marginBottom: '1rem', fontSize: '0.8rem', lineHeight: 1.5 }}>
            Prognoza na kolejne 12 miesięcy wyznaczana jest modelem <strong>Regresji Poissona (PoissonRegressor)</strong> na podstawie historii ukończonych zamówień, profilu sezonowości pozycji, trendu rocznego oraz liczby sztuk/ekip.
          </div>
        )}

        <div className="grid-2">
          <DemandChart title="Wypożyczenia sprzętu (liczba rezerwacji)" data={chartData.eq} unitLabel="rez." lineColor={THEME.primary} />
          <DemandChart title="Usługi ogrodnicze (liczba zleceń)" data={chartData.srv} unitLabel="zleceń" lineColor={THEME.serviceLine} />
        </div>
      </div>

      <div className="box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.9rem' }}>
          <Calendar size={18} color={THEME.primary} /> Analizowany okres prognozy:
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button type="button" className="btn btn-sm" disabled={monthIdx <= 0} onClick={() => setSelectedMonth(futureMonths[monthIdx - 1])}>← Poprzedni</button>
          <select className="select" style={{ width: 'auto', border: `2px solid ${THEME.primary}`, fontWeight: 800 }} value={activeMonth} onChange={(e) => setSelectedMonth(e.target.value)}>
            {futureMonths.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <button type="button" className="btn btn-sm" disabled={monthIdx === -1 || monthIdx >= futureMonths.length - 1} onClick={() => setSelectedMonth(futureMonths[monthIdx + 1])}>Następny →</button>
        </div>
      </div>

      <div className="grid-2">
        <div className="box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: THEME.textMuted }}>
            <TrendingUp size={15} /> Prognoza popytu ({activeMonth})
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '4px' }}>
            {kpi.total} rez. <span style={{ fontSize: '0.8rem', fontWeight: 600, color: THEME.textMuted }}>(przedział {getPredictionRange(kpi.total)})</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: THEME.textMuted, marginTop: '4px' }}>
            Sprzęt: <strong>{kpi.eqDemand}</strong> • Usługi: <strong>{kpi.srvDemand}</strong>
          </div>
          {kpi.comparisons.length > 0 && (
            <div style={{ fontSize: '0.74rem', marginTop: '6px', paddingTop: '6px', borderTop: `1px solid ${THEME.borderDivider}` }}>
              Porównanie: {kpi.comparisons.map((c, i) => (
                <span key={c.label}>{i > 0 && ' • '}vs {c.label}: <strong>{c.diffText}</strong> ({c.pastTotal} rez.)</span>
              ))}
            </div>
          )}
        </div>

        <div className="box">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: THEME.textMuted }}>
            <AlertTriangle size={15} /> Sygnał obłożenia ({activeMonth})
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '4px' }}>
            {kpi.highLoadCount > 0 ? `${kpi.highLoadCount} ${kpi.highLoadCount === 1 ? 'pozycja' : kpi.highLoadCount < 5 ? 'pozycje' : 'pozycji'}` : 'Brak przeciążeń'}
          </div>
          <div style={{ fontSize: '0.76rem', color: THEME.textMuted, marginTop: '4px' }}>
            {kpi.highLoadCount > 0 ? 'Pozycje z obłożeniem ≥ 75% zostały oznaczone na czerwono' : 'Wszystkie zasoby mieszczą się w bezpiecznej pojemności'}
          </div>
        </div>
      </div>

      <div className="section-card">
        <div className="section-header" style={{ cursor: 'default' }}>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: `Wszystkie (${monthRows.length})` },
              { id: 'EQUIPMENT', label: `Sprzęt (${monthRows.filter((r) => !r.service).length})` },
              { id: 'SERVICE', label: `Usługi (${monthRows.filter((r) => r.service).length})` }
            ].map((b) => (
              <button key={b.id} type="button" className={`btn btn-sm ${typeFilter === b.id ? 'btn-primary' : ''}`} onClick={() => setTypeFilter(b.id)}>
                {b.label}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pozycja z oferty</th>
                <th>Zasoby</th>
                <th>Prognoza (przedział)</th>
                <th>Prognozowane obciążenie</th>
              </tr>
            </thead>
            <tbody>
              {filteredTableRows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{cleanItemName(row.itemName)}</div>
                    <div style={{ fontSize: '0.74rem', color: THEME.textMuted }}>{row.categoryName}</div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>{row.units}</strong> {row.service ? 'ekipy' : 'szt.'}
                    <div style={{ fontSize: '0.72rem', color: THEME.textMuted }}>pojemność: {row.capacity} zam./mies.</div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <strong>{row.forecastedDemand} zam.</strong>
                    <div style={{ fontSize: '0.73rem', color: THEME.textMuted }}>przedział: {row.rangeLabel} zam.</div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 800, color: row.isHighLoad ? '#b91c1c' : THEME.textDark }}>
                      {row.loadPct}% {row.isHighLoad && <AlertTriangle size={15} color="#b91c1c" />}
                    </span>
                    <span style={{ fontSize: '0.76rem', color: THEME.textMuted, marginLeft: '6px' }}>({row.forecastedDemand}/{row.capacity})</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="box">
        <h3 style={{ margin: '0 0 0.9rem 0', fontSize: '1.05rem' }}>Statystyki historyczne: średnia utylizacja roczna</h3>
        <div className="grid-2">
          <UtilizationTable title="Sprzęt ogrodniczy" rows={historicalStats.equipment} />
          <UtilizationTable title="Usługi ogrodnicze" rows={historicalStats.service} />
        </div>
      </div>
    </div>
  )
}
