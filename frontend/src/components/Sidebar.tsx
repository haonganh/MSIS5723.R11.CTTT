import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { useAuth } from '@/auth/useAuth';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  to: string;
  end?: boolean;
}

const STAFF_NAV: NavItem[] = [
  { label: 'Overview', to: '/staff', end: true },
  { label: 'Bookings', to: '/staff/bookings', end: false },
  { label: 'Cancellations', to: '/staff/cancellations', end: false },
];

const MANAGER_NAV: NavItem[] = [
  { label: 'Reports', to: '/manager', end: true },
  { label: 'Courts', to: '/manager/courts', end: false },
  { label: 'Rental prices', to: '/manager/prices', end: false },
  { label: 'User accounts', to: '/manager/accounts', end: false },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isManager = user?.role === 'Manager';
  const roleLabel = isManager ? 'MANAGER' : 'RECEPTION STAFF';
  const items = isManager ? MANAGER_NAV : STAFF_NAV;
  const homeTo = isManager ? '/manager' : '/staff';

  async function handleSignOut() {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#073F34] px-4 py-6 text-white">
      <div className="px-1">
        <Brand variant="dark" to={homeTo} />
      </div>

      <p className="mt-7 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8FB5A8]">
        {roleLabel}
      </p>

      <nav className="mt-4 flex flex-col gap-1.5" aria-label={`${roleLabel} navigation`}>
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'rounded-[10px] px-3.5 py-2.5 text-[14px] font-bold transition-colors no-underline',
                isActive
                  ? 'bg-[#215B4D] text-[#CEFC64]'
                  : 'text-[#DCECE6] hover:bg-[#105042] hover:text-white'
              )
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-8 border-t border-[#20584B] pt-5 px-1">
        <p className="truncate text-[14px] font-bold text-white" data-testid="sidebar-user-name">
          {user?.name}
        </p>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="mt-3 inline-flex h-[42px] items-center justify-center rounded-[10px] bg-white px-5 text-[14px] font-bold text-[#142E29] transition-colors hover:bg-[#EEF3F0] cursor-pointer"
        >
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed 225px sidebar */}
      <aside className="hidden w-[225px] shrink-0 lg:block">
        <div className="sticky top-0 h-screen w-[225px] overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-[64px] items-center justify-between bg-[#073F34] px-4 text-white lg:hidden">
        <Brand variant="dark" to={homeTo} />
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#155245] text-white"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-[245px] max-w-[80vw] shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close overlay"
            className="flex-1 bg-black/45"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}
    </>
  );
}
