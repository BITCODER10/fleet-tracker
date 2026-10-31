import { NavLink } from 'react-router-dom'
import { useLang } from '../lib/i18n'

export default function TabBar() {
  const { t, appName } = useLang()

  const TABS = [
    { to: '/',          label: appName,       icon: '🏠', end: true },
    { to: '/trips',     label: t('trips'),    icon: '🚗', end: false },
    { to: '/expenses',  label: t('expenses'), icon: '💸', end: false },
    { to: '/fleet',     label: t('fleet'),    icon: '🚛', end: false },
    { to: '/more',      label: t('more'),     icon: '☰',  end: false },
  ]

  return (
    <nav className="tab-bar" aria-label="Main navigation">
      {TABS.map(tab => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => isActive ? 'active' : ''}
          aria-label={tab.label}
        >
          <span className="tab-icon" aria-hidden="true">{tab.icon}</span>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
