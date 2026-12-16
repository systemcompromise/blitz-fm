import { BatteryCharging, ClipboardCheck, LayoutDashboard, LogOut, Menu, Truck, Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { FORMS } from '@fm/shared';
import { useAuth } from '../context/auth.jsx';

const MENU = [
  { to: '/', label: 'Dashboard Utama', icon: LayoutDashboard, end: true },
  { to: '/form1', label: FORMS.form1.menu, icon: BatteryCharging },
  { to: '/form2', label: FORMS.form2.menu, icon: Truck },
  { to: '/form3', label: FORMS.form3.menu, icon: ClipboardCheck },
  { to: '/sparepart', label: 'Sparepart Cost', icon: Wrench },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <img src="/logo-blitz.png" alt="Blitz" className="h-8 w-auto" />
      <span className="h-6 w-px bg-slate-200" aria-hidden="true" />
      <img src="/logo-charged.png" alt="Charged" className="h-9 w-auto" />
    </Link>
  );
}

function Navigation() {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Menu utama" className="flex-1 space-y-1 overflow-y-auto p-3">
        {MENU.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-3">
        <p className="truncate px-3 pb-2 text-xs text-muted">Masuk sebagai {user?.name || user?.username}</p>
        <button type="button" onClick={logout} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100">
          <LogOut className="size-5" aria-hidden="true" />
          Keluar
        </button>
      </div>
    </div>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-5">
          <Brand />
        </div>
        <div className="min-h-0 flex-1">
          <Navigation />
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Brand />
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
          <Menu className="size-6" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="ml-auto flex h-full w-72 max-w-[85%] flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-sm font-semibold">Menu</span>
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} aria-label="Tutup menu">
                <X className="size-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <Navigation />
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
