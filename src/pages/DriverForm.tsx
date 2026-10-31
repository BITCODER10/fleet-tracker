import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db } from '../db'
import type { Driver } from '../db'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'
import { useLang } from '../lib/i18n'

export default function DriverForm() {
  const nav = useNavigate()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { t } = useLang()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [monthlySalary, setMonthlySalary] = useState('')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDeactivate, setShowDeactivate] = useState(false)

  useEffect(() => {
    if (!isEdit || !id) return
    db.drivers.get(Number(id)).then(d => {
      if (!d) return
      setName(d.name)
      setPhone(d.phone ?? '')
      setMonthlySalary(d.monthlySalary ? String(d.monthlySalary) : '')
    })
  }, [id, isEdit])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setToast('Driver name is required'); return }
    setSaving(true)
    const data: Omit<Driver, 'id'> = {
      name: name.trim(),
      phone: phone.trim() || undefined,
      monthlySalary: monthlySalary ? Number(monthlySalary) : undefined,
      active: true,
    }
    if (isEdit) {
      await db.drivers.update(Number(id), data)
      nav(`/fleet/drivers/${id}`, { replace: true })
    } else {
      const newId = await db.drivers.add(data)
      nav(`/fleet/drivers/${newId}`, { replace: true })
    }
    setSaving(false)
  }

  async function handleDeactivate() {
    await db.drivers.update(Number(id), { active: false })
    nav('/fleet', { replace: true })
  }

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav(-1)}>‹ Back</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{isEdit ? t('editDriver_title') : t('addDriver_title')}</span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label className="form-label" htmlFor="drv-name">{t('fullName')}</label>
            <input id="drv-name" type="text" className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="Driver's full name" required />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="drv-phone">{t('phoneNumber')}</label>
            <input id="drv-phone" type="tel" inputMode="tel" className="form-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="9876543210" />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="drv-salary">{t('monthlySalaryLabel')}</label>
            <input id="drv-salary" type="number" inputMode="decimal" className="form-input" value={monthlySalary} onChange={e => setMonthlySalary(e.target.value)} placeholder="0" min="0" />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={saving}>
            {saving ? t('saving') : isEdit ? t('saveChanges') : t('addDriver_title')}
          </button>
        </div>
      </form>

      {isEdit && (
        <div style={{ marginTop: 24 }}>
          <button className="btn btn-ghost" style={{ color: 'var(--danger)', fontSize: 14 }} onClick={() => setShowDeactivate(true)}>
            {t('removeDriver')}
          </button>
        </div>
      )}

      {showDeactivate && (
        <ConfirmDialog
          title={t('removeDriver_confirm')}
          message={t('removeDriver_msg')}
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
