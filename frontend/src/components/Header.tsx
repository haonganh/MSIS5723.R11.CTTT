import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Button } from '@/components/ui/button';
import { getHomePathForRole, useAuth } from '@/auth/useAuth';
import { cn } from '@/lib/utils';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isStaffOrManager = user?.role === 'Reception Staff' || user?.role === 'Manager';
  const workspacePath = user ? getHomePathForRole(user.role) : '/';
  const workspaceLabel = user?.role === 'Manager' ? 'Manager panel' : 'Reception panel';

  const navItems = user?.role === 'Customer'
    ? [
        { label: 'Dashboard', to: '/customer', end: true },
        { label: 'Browse courts', to: '/courts', end: false },
        { label: 'My bookings', to: '/my-bookings', end: false },
        { label: 'My profile', to: '/my-profile', end: false },
      ]
    : [
        { label: 'Home', to: '/', end: true },
        { label: 'Browse courts', to: '/courts', end: false },
      ];

  async function handleSignOut() {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE4DF] bg-white">
      <div className="mx-auto flex h-[74px] w-[90%] max-w-[1380px] items-center justify-between gap-4">
        <Brand variant="light" to={user?.role === 'Customer' ? '/customer' : '/'} />

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-2 md:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'rounded-[10px] px-4 py-2 text-[14px] font-bold transition-colors no-underline',
                  isActive
                    ? 'bg-[#DFF2EA] text-[#00694E]'
                    : 'text-[#4B615B] hover:bg-[#F4F6F2] hover:text-[#142E29]'
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user?.role === 'Customer' ? (
            <>
              <span className="text-[14px] font-bold text-[#142E29]" data-testid="header-user-name">
                {user.name}
              </span>
              <Button variant="outline" size="default" onClick={() => void handleSignOut()}>
                Sign out
              </Button>
            </>
          ) : isStaffOrManager && user ? (
            <>
              <span className="text-[14px] font-bold text-[#142E29]" data-testid="header-user-name">
                {user.name}
              </span>
              <Button asChild variant="default" size="default">
                <Link to={workspacePath}>{workspaceLabel}</Link>
              </Button>
              <Button variant="outline" size="default" onClick={() => void handleSignOut()}>
                Sign out
              </Button>
            </>
          ) : isAuthPage ? (
            <Button asChild variant="outline" size="default">
              <Link to="/">Back to home</Link>
            </Button>
          ) : (
            <Button asChild variant="default" size="default">
              <Link to="/login">Sign in</Link>
            </Button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[#DCE4DF] bg-white text-[#142E29] md:hidden"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-[#DCE4DF] bg-white px-[5%] py-4 md:hidden">
          <nav className="flex flex-col gap-1.5" aria-label="Mobile navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-[10px] px-3.5 py-2.5 text-[15px] font-bold no-underline',
                    isActive ? 'bg-[#DFF2EA] text-[#00694E]' : 'text-[#142E29] hover:bg-[#F4F6F2]'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE4DF] pt-4">
            {user?.role === 'Customer' ? (
              <>
                <span className="text-[14px] font-bold text-[#142E29]">{user.name}</span>
                <Button variant="outline" size="sm" onClick={() => void handleSignOut()}>
                  Sign out
                </Button>
              </>
            ) : isStaffOrManager && user ? (
              <>
                <span className="text-[14px] font-bold text-[#142E29]">{user.name}</span>
                <div className="flex items-center gap-2">
                  <Button asChild variant="default" size="sm">
                    <Link to={workspacePath} onClick={() => setMenuOpen(false)}>
                      {workspaceLabel}
                    </Link>
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void handleSignOut()}>
                    Sign out
                  </Button>
                </div>
              </>
            ) : isAuthPage ? (
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link to="/" onClick={() => setMenuOpen(false)}>
                  Back to home
                </Link>
              </Button>
            ) : (
              <Button asChild variant="default" size="sm" className="w-full">
                <Link to="/login" onClick={() => setMenuOpen(false)}>
                  Sign in
                </Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
