import { useState, useEffect, useMemo } from 'react'
import { ChevronDown, ChevronUp, Plus, ExternalLink, Edit3, Trash2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { API_BASE, THEME, isServiceItem, cleanItemName, resolveImgUrl, authHeaders, parseJsonSafe } from '../api'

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
    setSaving(true)
    setError(null)

    const isEdit = formMode.mode === 'EDIT' && formData.id
    const isNewCat = String(formData.categoryId) === 'NEW'

    try {
      const res = await fetch(isEdit ? `${API_BASE}/api/items/${formData.id}` : `${API_BASE}/api/items`, {
        method: isEdit ? 'PUT' : 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          itemType: formMode.itemType,
          categoryId: isNewCat ? null : Number(formData.categoryId),
          newCategoryName: isNewCat ? formData.newCategoryName : null,
          name: formData.name,
          brand: formMode.itemType === 'EQUIPMENT' ? formData.brand : null,
          description: formData.description,
          price: Number(formData.price),
          quantity: Number(formData.quantity) || 1,
          imageUrl: formData.imageUrl
        })
      })
      if (!res.ok) {
        const data = await parseJsonSafe(res)
        setError(data.message || 'Nie udało się zapisać oferty.')
        return
      }
      setFormMode(null)
      loadCatalog()
    } catch {
      setError('Błąd połączenia z serwerem.')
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
        setError(data.message || 'Nie udało się usunąć oferty.')
        return
      }
      setConfirmDelete(null)
      loadCatalog()
    } catch {
      setError('Błąd połączenia z serwerem.')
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

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {error && <div className="alert alert-error">{error}</div>}
              <div className="grid-2">
                <div>
                  <label className="field-label">Nazwa {formMode.itemType === 'SERVICE' ? 'usługi' : 'sprzętu'}</label>
                  <input className="input" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                </div>
                {formMode.itemType === 'EQUIPMENT' && (
                  <div>
                    <label className="field-label">Marka / Producent</label>
                    <input className="input" required value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
                  </div>
                )}
                <div>
                  <label className="field-label">Kategoria</label>
                  <select className="select" value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}>
                    {getCategoriesForType(formMode.itemType).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    <option value="NEW">+ Dodaj nową kategorię...</option>
                  </select>
                </div>
                {String(formData.categoryId) === 'NEW' && (
                  <div>
                    <label className="field-label">Nazwa nowej kategorii</label>
                    <input className="input" required value={formData.newCategoryName} onChange={(e) => setFormData({ ...formData, newCategoryName: e.target.value })} />
                  </div>
                )}
                <div>
                  <label className="field-label">{formMode.itemType === 'SERVICE' ? 'Cena bazowa (zł)' : 'Cena za dobę (zł)'}</label>
                  <input className="input" type="number" min="1" step="0.01" required value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
                </div>
                {formMode.itemType === 'EQUIPMENT' && (
                  <div>
                    <label className="field-label">Liczba sztuk</label>
                    <input className="input" type="number" min="1" required value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} />
                  </div>
                )}
              </div>

              <div>
                <label className="field-label">Opis oferty</label>
                <textarea className="textarea" rows={3} required value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
              </div>

              <div>
                <label className="field-label">Ścieżka lub adres URL zdjęcia</label>
                <input className="input" placeholder="/images/kosiarka.jpg" value={formData.imageUrl} onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })} />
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
