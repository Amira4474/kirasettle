import { NavLink, Outlet } from 'react-router'
import { PageHeader } from '../../components/shared/PageHeader'
import { cn } from '../../utils/cn'

const tabs = [
  { to: '/inventory', label: 'Stock levels', end: true },
  { to: '/inventory/movements', label: 'Movements', end: false },
]

/**
 * A nested layout: /inventory and /inventory/movements share this header and
 * tab bar, and each tab's page renders in the <Outlet />. Same mechanism as
 * the app layout, one level deeper.
 */
export function InventoryLayout() {
  return (
    <>
      <PageHeader title="Inventory" description="Stock levels and every change to them." />
      <nav aria-label="Inventory sections" className="mb-6 flex gap-1 border-b border-slate-200">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                isActive ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-700',
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  )
}
