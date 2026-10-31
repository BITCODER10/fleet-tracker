import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db'
import type { Vehicle } from '../db'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'
import { useLang } from '../lib/i18n'

export default function VehicleForm() {
  const nav = useNavigate()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { t } = useLang()

  const [name, setName] = useState('')
  const [regNumber, setRegNumber] = useState('')
  const [type, setType] = useState<'car' | 'truck'>('car')
  const [emiAmount, setEmiAmount] = useState('')
  const [emiDueDay, setEmiDueDay] = useState('')
  const [insuranceExpiry, setInsuranceExpiry] = useState('')
  const [pucExpiry, setPucExpiry] = useState('')
  const [notes, setNotes] = useState('')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDeactivate, setShowDeactivate] = useState(false)

  useEffect(() => {
    if (!isEdit || !id) return
    db.vehicles.get(Number(id)).then(v => {
      if (!v) return
      setName(v.name)
      setRegNumber(v.regNumber)
      setType(v.type)
      setEmiAmount(v.emiAmount ? String(v.emiAmount) : '')
      setEmiDueDay(v.emiDueDay ? String(v.emiDueDay) : '')
      setInsuranceExpiry(v.insuranceExpiry ?? '')
      setPucExpiry(v.pucExpiry ?? '')
      setNotes(v.notes ?? '')
    })
  }, [id, isEdit])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setToast('Vehicle name is required'); return }
    if (!regNumber.trim()) { setToast('Registration number is required'); return }
    setSaving(true)
    const data: Omit<Vehicle, 'id'> = {
      name: name.trim(),
      regNumber: regNumber.trim().toUpperCase(),
      type,
      emiAmount: emiAmount ? Number(emiAmount) : undefined,
      emiDueDay: emiDueDay ? Number(emiDueDay) : undefined,
      insuranceExpiry: insuranceExpiry || undefined,
      pucExpiry: pucExpiry || undefined,
      active: true,
      notes: notes.trim() || undefined,
    }
    if (isEdit) {
      await db.vehicles.update(Number(id), data)
      nav(`/fleet/vehicles/${id}`, { replace: true })
    } else {
      const newId = await db.vehicles.add(data)
      nav(`/fleet/vehicles/${newId}`, { replace: true })
    }
    setSaving(false)
  }

  async function handleDeactivate() {
    await db.vehicles.update(Number(id), { active: false })
    nav('/fleet', { replace: true })
  }

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav(-1)}>‹ Back</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{isEdit ? t('editVehicle_title') : t('addVehicle_title')}</span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label className="form-label" htmlFor="veh-name">{t('vehicleName')}</label>
            <input id="veh-name" type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Swift Dzire" required />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="veh-reg">{t('regNumber')}</label>
            <input id="veh-reg" type="text" className="form-input" value={regNumber} onChange={e => setRegNumber(e.target.value)} placeholder="MH12 AB 1234" required />
          </div>

          <div className="form-group">
            <label className="form-label" id="veh-type-label">{t('type')}</label>
            <div className="segment" style={{ marginBottom: 0 }} role="group" aria-labelledby="veh-type-label">
              <button type="button" className={`segment-btn ${type === 'car' ? 'active' : ''}`} onClick={() => setType('car')} aria-pressed={type === 'car'}>🚗 Car</button>
              <button type="button" className={`segment-btn ${type === 'truck' ? 'active' : ''}`} onClick={() => setType('truck')} aria-pressed={type === 'truck'}>🚛 Truck</button>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="veh-emi-amount">{t('emiAmount')}</label>
              <input id="veh-emi-amount" type="number" inputMode="decimal" className="form-input" value={emiAmount} onChange={e => setEmiAmount(e.target.value)} placeholder="0" min="0" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="veh-emi-day">{t('emiDueDay')}</label>
              <input id="veh-emi-day" type="number" inputMode="numeric" className="form-input" value={emiDueDay} onChange={e => setEmiDueDay(e.target.value)} placeholder="1-31" min="1" max="31" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="veh-insurance">{t('insuranceExpiryLabel')}</label>
              <input id="veh-insurance" type="date" className="form-input" value={insuranceExpiry} onChange={e => setInsuranceExpiry(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="veh-puc">PUC Expiry</label>
              <input id="veh-puc" type="date" className="form-input" value={pucExpiry} onChange={e => setPucExpiry(e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="veh-notes">{t('notes')}</label>
            <textarea id="veh-notes" className="form-input form-textarea" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes" />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={saving}>
            {saving ? t('saving') : isEdit ? t('saveChanges') : t('addVehicle_title')}
          </button>
        </div>
      </form>

      {isEdit && (
        <div style={{ marginTop: 24 }}>
          <button className="btn btn-ghost" style={{ color: 'var(--danger)', fontSize: 14 }} onClick={() => setShowDeactivate(true)}>
            {t('removeVehicle')}
          </button>
        </div>
      )}

      {showDeactivate && (
        <ConfirmDialog
          title={t('removeVehicle_confirm')}
          message={t('removeVehicle_msg')}
          confirmLabel="Remove"
          confirmDanger
          onConfirm={handleDeactivate}
          onCancel={() => setShowDeactivate(false)}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
