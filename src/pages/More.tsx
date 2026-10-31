import { useNavigate } from 'react-router-dom'
import { useLang } from '../lib/i18n'

export default function More() {
  const nav = useNavigate()
  const { t } = useLang()

  const items = [
    { to: '/more/reports',  icon: '📊', label: t('reports'),  sub: t('reportsDesc') },
    { to: '/more/backup',   icon: '💾', label: 'Backup & Restore', sub: 'Export data · Transfer to another device' },
    { to: '/more/settings', icon: '⚙️', label: t('settings'), sub: t('settingsDesc') },
  ]

  return (
    <>
      <div className="page-header">
        <span className="page-title">{t('more')}</span>
      </div>
      <div className="card" style={{ padding: '0 16px' }}>
        {items.map(item => (
          <div key={item.to} className="list-item" onClick={() => nav(item.to)} style={{ cursor: 'pointer' }}>
            <div className="list-item-left" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 24 }}>{item.icon}</span>
              <div>
                <p className="list-item-title">{item.label}</p>
                <p className="list-item-sub">{item.sub}</p>
              </div>
            </div>
            <span style={{ color: 'var(--text-secondary)' }}>›</span>
          </div>
        ))}
      </div>
    </>
  )
}
