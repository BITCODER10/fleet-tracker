import { lazy, Suspense } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import TabBar from './components/TabBar'
import Home from './pages/Home'
import Trips from './pages/Trips'
import TripForm from './pages/TripForm'
import TripDetail from './pages/TripDetail'
import Expenses from './pages/Expenses'
import ExpenseForm from './pages/ExpenseForm'
import Fleet from './pages/Fleet'
import VehicleDetail from './pages/VehicleDetail'
import VehicleForm from './pages/VehicleForm'
import DriverDetail from './pages/DriverDetail'
import DriverForm from './pages/DriverForm'
import AssignDriver from './pages/AssignDriver'
import More from './pages/More'
import Settings from './pages/Settings'
import Backup from './pages/Backup'

// Lazy-load Reports to keep the main bundle free of Chart.js (~350KB)
const Reports = lazy(() => import('./pages/Reports'))

// HashRouter is required for GitHub Pages / static hosting.
// Deep links like /#/trips/123 work without server-side config.
export default function App() {
  return (
    <HashRouter>
      <div className="app">
        <div className="page-content">
          <Routes>
            <Route path="/" element={<Home />} />

            <Route path="/trips" element={<Trips />} />
            <Route path="/trips/new" element={<TripForm />} />
            <Route path="/trips/:id" element={<TripDetail />} />
            <Route path="/trips/:id/edit" element={<TripForm />} />

            <Route path="/expenses" element={<Expenses />} />
            <Route path="/expenses/new" element={<ExpenseForm />} />
            <Route path="/expenses/:id/edit" element={<ExpenseForm />} />

            <Route path="/fleet" element={<Fleet />} />
            <Route path="/fleet/vehicles/new" element={<VehicleForm />} />
            <Route path="/fleet/vehicles/:id" element={<VehicleDetail />} />
            <Route path="/fleet/vehicles/:id/edit" element={<VehicleForm />} />
            <Route path="/fleet/drivers/new" element={<DriverForm />} />
            <Route path="/fleet/drivers/:id" element={<DriverDetail />} />
            <Route path="/fleet/drivers/:id/edit" element={<DriverForm />} />
            <Route path="/fleet/assign" element={<AssignDriver />} />

            <Route path="/more" element={<More />} />
            <Route path="/more/reports" element={
              <Suspense fallback={<div style={{ textAlign: 'center', padding: 32 }}>Loading…</div>}>
                <Reports />
              </Suspense>
            } />
            <Route path="/more/settings" element={<Settings />} />
            <Route path="/more/backup" element={<Backup />} />
          </Routes>
        </div>
        <TabBar />
      </div>
    </HashRouter>
  )
}
