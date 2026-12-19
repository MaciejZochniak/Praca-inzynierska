import { useState, useEffect, useMemo } from 'react'
import { ChevronDown, ChevronUp, Plus, ExternalLink, Edit3, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { API_BASE, THEME, isServiceItem, cleanItemName, resolveImgUrl, authHeaders, parseJsonSafe } from '../api'
import { validateImageUrl, mapServerErrors, fieldInputClass } from '../validation'

export default function AdminOfferTab() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [openServices, setOpenServices] = useState(true)
  const [openEquipment, setOpenEquipment] = useState(true)

  const [formMode, setFormMode] = useState(null) // { mode: 'ADD' | 'EDIT', itemType: 'SERVICE' | 'EQUIPMENT' }
  const [formData, setFormData] = useState({
    id: null, categoryId: '', newCategoryName: '', name: '', brand: '', description: '', price: '', quantity: 1, imageUrl: '/images/kosiarka.jpg'
  })
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const loadCatalog = async () => {
    setLoading(true)
    try {
      const [itemsRes, catRes] = await Promise.all([
        fetch(`${API_BASE}/api/items`),
        fetch(`${API_BASE}/api/items/categories`)
      ])
      setItems(itemsRes.ok ? await itemsRes.json() : [])
      setCategories(catRes.ok ? await catRes.json() : [])
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCatalog()
  }, [])

  const serviceItems = useMemo(() => items.filter((i) => isServiceItem(i)), [items])
  const equipmentItems = useMemo(() => items.filter((i) => !isServiceItem(i)), [items])

  const getCategoriesForType = (itemType) =>
    categories.filter((c) => {
      const isSrv = (c.description || '').toLowerCase().includes('usług') || (c.id >= 10 && c.id < 50)
      return itemType === 'SERVICE' ? isSrv : !isSrv
    })

  const openAdd = (itemType) => {
    const cats = getCategoriesForType(itemType)
    setError(null)
    setFieldErrors({})
    setFormData({
      id: null,
      categoryId: cats[0]?.id || 'NEW',
      newCategoryName: '',
      name: '',
      brand: '',
      description: '',
      price: '',
      quantity: itemType === 'SERVICE' ? 2 : 1,
      imageUrl: '/images/kosiarka.jpg'
    })
    setFormMode({ mode: 'ADD', itemType })
  }

  const openEdit = (item) => {
    const srv = isServiceItem(item)
    setError(null)
    setFieldErrors({})
    setFormData({
      id: item.id,
      categoryId: item.category?.id || (srv ? 10 : 1),
      newCategoryName: '',
      name: cleanItemName(item.name),
      brand: item.brand || '',
      description: item.description || '',
      price: item.price || '',
      quantity: item.quantity ?? 1,
      imageUrl: item.imageUrl || '/images/kosiarka.jpg'
    })
    setFormMode({ mode: 'EDIT', itemType: srv ? 'SERVICE' : 'EQUIPMENT' })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!formMode) return
    setError(null)

    const isEdit = formMode.mode === 'EDIT' && formData.id
    const isNewCat = String(formData.categoryId) === 'NEW'
    const errs = {}

    const nameTrim = (formData.name || '').trim()
    if (!nameTrim) errs.name = 'Wpisz nazwę'
    else if (nameTrim.length < 2) errs.name = 'Nazwa jest za krótka'
    else if (nameTrim.length > 140) errs.name = 'Nazwa jest za długa'

    if (formMode.itemType === 'EQUIPMENT') {
      const brandTrim = (formData.brand || '').trim()
      if (!brandTrim) errs.brand = 'Wpisz markę'
      else if (brandTrim.length > 100) errs.brand = 'Nazwa marki jest za długa'
    }

    if (isNewCat) {
      const catTrim = (formData.newCategoryName || '').trim()
      if (!catTrim) errs.newCategoryName = 'Wpisz kategorię'
      else if (catTrim.length > 100) errs.newCategoryName = 'Nazwa kategorii jest za długa'
    }

    const priceNum = Number(formData.price)
    if (formData.price === '' || Number.isNaN(priceNum) || priceNum <= 0) {
      errs.price = 'Cena musi być większa od 0'
    } else if (priceNum > 99999999.99) {
      errs.price = 'Cena jest za wysoka'
    }

    if (formMode.itemType === 'EQUIPMENT') {
      const qtyNum = Number(formData.quantity)
      if (!Number.isInteger(qtyNum) || qtyNum < 1) {
        errs.quantity = 'Min 1 szt'
      }
    }

    const descTrim = (formData.description || '').trim()
    if (!descTrim) errs.description = 'Wpisz opis'
    else if (descTrim.length > 3000) errs.description = 'Opis jest za długi'

    const imgErr = validateImageUrl(formData.imageUrl)
    if (imgErr) errs.imageUrl = imgErr

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs)
      setError('Popraw zaznaczone pola')
      return
    }
    setFieldErrors({})
    setSaving(true)

    try {
      const res = await fetch(isEdit ? `${API_BASE}/api/items/${formData.id}` : `${API_BASE}/api/items`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          itemType: formMode.itemType,
          categoryId: isNewCat ? null : Number(formData.categoryId),
          newCategoryName: isNewCat ? formData.newCategoryName.trim() : null,
          name: nameTrim,
          brand: formMode.itemType === 'EQUIPMENT' ? formData.brand.trim() : null,
          description: descTrim,
          price: priceNum,
          quantity: Number(formData.quantity) || 1,
          imageUrl: (formData.imageUrl || '').trim()
        })
      })
      if (!res.ok) {
        const data = await parseJsonSafe(res)
        const srvErrors = mapServerErrors(data)
        if (Object.keys(srvErrors).length > 0) setFieldErrors(srvErrors)
        setError(data.message || `Błąd zapisu (${res.status})`)
        return
      }
      setFormMode(null)
      loadCatalog()
    } catch {
      setError('Błąd połączenia z serwerem')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    setError(null)
    try {
      const res = await fetch(`${API_BASE}/api/items/${confirmDelete.id}`, {
        method: 'DELETE',
        headers: authHeaders()
      })
      if (!res.ok) {
        const data = await parseJsonSafe(res)
        setError(data.message || 'Nie udało się usunąć oferty')
        return
      }
      setConfirmDelete(null)
      loadCatalog()
    } catch {
      setError('Błąd połączenia z serwerem')
    }
  }

  if (loading) return <p style={{ color: THEME.textMuted, fontSize: '0.85rem' }}>Ładowanie katalogu ofert...</p>

  const renderActions = (item) => (
    <div style={{ display: 'inline-flex', gap: '6px' }}>
      <button type="button" className="btn btn-sm" title="Podgląd" onClick={() => navigate(`/item/${item.id}`)}>
        <ExternalLink size={16} />
      </button>
      <button type="button" className="btn btn-sm" title="Edytuj" onClick={() => openEdit(item)}>
        <Edit3 size={16} />
      </button>
      <button type="button" className="btn btn-danger-soft btn-sm" title="Usuń" onClick={() => { setError(null); setConfirmDelete(item) }}>
        <Trash2 size={16} />
      </button>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div className="section-card">
        <div className="section-header" style={{ cursor: 'default' }}>
          <button type="button" onClick={() => setOpenServices(!openServices)} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.95rem', cursor: 'pointer' }}>
            {openServices ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            <span>Tabela usług ogrodniczych ({serviceItems.length})</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openAdd('SERVICE')}>
            <Plus size={15} /> Dodaj nową usługę
          </button>
        </div>

        {openServices && (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Zdjęcie</th>
                  <th>Nazwa usługi</th>
                  <th>Kategoria</th>
                  <th>Cena bazowa</th>
                  <th style={{ textAlign: 'right' }}>Akcje</th>
                </tr>
              </thead>
              <tbody>
                {serviceItems.map((item) => (
                  <tr key={item.id}>
                    <td style={{ color: THEME.textMuted }}>#{item.id}</td>
                    <td><img src={resolveImgUrl(item.imageUrl)} alt={item.name} style={{ width: '52px', height: '38px', objectFit: 'cover', borderRadius: '4px', border: `1px solid ${THEME.borderDivider}` }} /></td>
                    <td style={{ fontWeight: 700 }}>{cleanItemName(item.name)}</td>
                    <td style={{ color: THEME.textMuted }}>{item.category?.name}</td>
                    <td style={{ fontWeight: 700 }}>od {Number(item.price).toFixed(2)} zł</td>
                    <td style={{ textAlign: 'right' }}>{renderActions(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="section-card">
        <div className="section-header" style={{ cursor: 'default' }}>
          <button type="button" onClick={() => setOpenEquipment(!openEquipment)} style={{ background: 'none', border: 'none', padding: 0, display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '0.95rem', cursor: 'pointer' }}>
            {openEquipment ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            <span>Tabela sprzętu ogrodniczego ({equipmentItems.length})</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openAdd('EQUIPMENT')}>
            <Plus size={15} /> Dodaj nowy sprzęt
          </button>
        </div>

        {openEquipment && (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Zdjęcie</th>
                  <th>Marka</th>
                  <th>Nazwa sprzętu</th>
                  <th>Kategoria</th>
                  <th>Szt.</th>
                  <th>Cena / doba</th>
                  <th style={{ textAlign: 'right' }}>Akcje</th>
                </tr>
              </thead>
              <tbody>
                {equipmentItems.map((item) => (
                  <tr key={item.id}>
                    <td style={{ color: THEME.textMuted }}>#{item.id}</td>
                    <td><img src={resolveImgUrl(item.imageUrl)} alt={item.name} style={{ width: '52px', height: '38px', objectFit: 'cover', borderRadius: '4px', border: `1px solid ${THEME.borderDivider}` }} /></td>
                    <td style={{ fontWeight: 600 }}>{item.brand || '-'}</td>
                    <td style={{ fontWeight: 700 }}>{item.name}</td>
                    <td style={{ color: THEME.textMuted }}>{item.category?.name}</td>
                    <td>{item.quantity ?? 1} szt.</td>
                    <td style={{ fontWeight: 700 }}>{Number(item.price).toFixed(2)} zł</td>
                    <td style={{ textAlign: 'right' }}>{renderActions(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formMode && (
        <div className="modal-backdrop" onClick={() => setFormMode(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                {formMode.mode === 'ADD'
                  ? (formMode.itemType === 'SERVICE' ? 'Dodaj nową usługę' : 'Dodaj nowy sprzęt')
                  : (formMode.itemType === 'SERVICE' ? 'Edytuj usługę' : 'Edytuj sprzęt')}
              </h3>
              <button type="button" className="btn btn-sm" onClick={() => setFormMode(null)}>Zamknij</button>
            </div>

            <form noValidate onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="grid-2">
                <div>
                  <label className="field-label">Nazwa {formMode.itemType === 'SERVICE' ? 'usługi' : 'sprzętu'}</label>
                  <input className={fieldInputClass('input', fieldErrors.name)} value={formData.name} onChange={(e) => { setFormData({ ...formData, name: e.target.value }); clearFieldError('name') }} />
                  {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
                </div>
                {formMode.itemType === 'EQUIPMENT' && (
                  <div>
                    <label className="field-label">Marka / Producent</label>
                    <input className={fieldInputClass('input', fieldErrors.brand)} value={formData.brand} onChange={(e) => { setFormData({ ...formData, brand: e.target.value }); clearFieldError('brand') }} />
                    {fieldErrors.brand && <span className="field-error">{fieldErrors.brand}</span>}
                  </div>
                )}
                <div>
                  <label className="field-label">Kategoria</label>
                  <select className="select" value={formData.categoryId} onChange={(e) => { setFormData({ ...formData, categoryId: e.target.value }); clearFieldError('newCategoryName') }}>
                    {getCategoriesForType(formMode.itemType).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    <option value="NEW">+ Dodaj nową kategorię...</option>
                  </select>
                </div>
                {String(formData.categoryId) === 'NEW' && (
                  <div>
                    <label className="field-label">Nazwa nowej kategorii</label>
                    <input className={fieldInputClass('input', fieldErrors.newCategoryName)} value={formData.newCategoryName} onChange={(e) => { setFormData({ ...formData, newCategoryName: e.target.value }); clearFieldError('newCategoryName') }} />
                    {fieldErrors.newCategoryName && <span className="field-error">{fieldErrors.newCategoryName}</span>}
                  </div>
                )}
                <div>
                  <label className="field-label">{formMode.itemType === 'SERVICE' ? 'Cena bazowa (zł)' : 'Cena za dobę (zł)'}</label>
                  <input className={fieldInputClass('input', fieldErrors.price)} type="number" min="0.01" step="0.01" value={formData.price} onChange={(e) => { setFormData({ ...formData, price: e.target.value }); clearFieldError('price') }} />
                  {fieldErrors.price && <span className="field-error">{fieldErrors.price}</span>}
                </div>
                {formMode.itemType === 'EQUIPMENT' && (
                  <div>
                    <label className="field-label">Liczba sztuk</label>
                    <input className={fieldInputClass('input', fieldErrors.quantity)} type="number" min="1" value={formData.quantity} onChange={(e) => { setFormData({ ...formData, quantity: e.target.value }); clearFieldError('quantity') }} />
                    {fieldErrors.quantity && <span className="field-error">{fieldErrors.quantity}</span>}
                  </div>
                )}
              </div>

              <div>
                <label className="field-label">Opis oferty</label>
                <textarea className={fieldInputClass('textarea', fieldErrors.description)} rows={3} value={formData.description} onChange={(e) => { setFormData({ ...formData, description: e.target.value }); clearFieldError('description') }} />
                {fieldErrors.description && <span className="field-error">{fieldErrors.description}</span>}
              </div>

              <div>
                <label className="field-label">Ścieżka lub adres URL zdjęcia</label>
                <input className={fieldInputClass('input', fieldErrors.imageUrl)} placeholder="/images/kosiarka.jpg" value={formData.imageUrl} onChange={(e) => { setFormData({ ...formData, imageUrl: e.target.value }); clearFieldError('imageUrl') }} />
                {fieldErrors.imageUrl && <span className="field-error">{fieldErrors.imageUrl}</span>}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" className="btn" onClick={() => setFormMode(null)}>Anuluj</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Zapisywanie...' : 'Zapisz ofertę'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <h4 style={{ margin: '0 0 0.6rem 0' }}>Potwierdzenie usunięcia oferty</h4>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: THEME.textMuted }}>
              Czy na pewno trwale usunąć ofertę <strong>„{cleanItemName(confirmDelete.name)}”</strong> z katalogu?
            </p>
            {error && <div className="alert alert-error" style={{ marginBottom: '0.85rem' }}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => { setConfirmDelete(null); setError(null) }}>Anuluj</button>
              <button type="button" className="btn btn-danger" onClick={handleDelete}>Tak, usuń ofertę</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
