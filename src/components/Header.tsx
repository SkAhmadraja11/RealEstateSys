import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { cn } from '../lib/format';

export function Header() {
  const { pathname, navigate } = useRouter();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { label: 'Buy', href: '/search?listingType=SALE', active: pathname === '/search' },
    { label: 'Rent', href: '/search?listingType=RENT', active: false },
    { label: 'Agents', href: '/agents', active: pathname.startsWith('/agent') },
    {
      label: user?.role === 'ADMIN' ? 'Admin' : 'Dashboard',
      href: user?.role === 'ADMIN' ? '/admin' : user?.role === 'AGENT' || user?.role === 'OWNER' ? '/dashboard' : '/account',
      active: pathname.startsWith('/dashboard') || pathname.startsWith('/admin') || pathname.startsWith('/account'),
    },
  ];

  const handleNav = (href: string) => {
    setMenuOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E0D9] bg-[#F7F5F1]/95 backdrop-blur-md dark:border-[#242933] dark:bg-[#0E1116]/95">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line display wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="font-display whitespace-nowrap shrink-0 text-[22px] font-semibold tracking-tight text-[#0E1116] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4622D] dark:text-[#F7F5F1]"
        >
          PeacEstate
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.href)}
              className={cn(
                'whitespace-nowrap shrink-0 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4622D]',
                item.active
                  ? 'text-[#C4622D]'
                  : 'text-[#5A564D] hover:text-[#0E1116] dark:text-[#B8B2A6] dark:hover:text-[#F7F5F1]',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(user ? '/account' : '/auth/login')}
            className="hidden whitespace-nowrap shrink-0 rounded-full bg-[#0E1116] px-5 py-2 text-sm font-medium text-[#F7F5F1] transition-colors hover:bg-[#C4622D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C4622D] focus-visible:ring-offset-2 md:inline-flex dark:bg-[#F7F5F1] dark:text-[#0E1116] dark:hover:bg-[#C4622D] dark:hover:text-[#F7F5F1]"
          >
            {user ? user.fullName.split(' ')[0] : 'Sign in'}
          </button>

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E0D9] text-[#0E1116] md:hidden dark:border-[#242933] dark:text-[#F7F5F1]"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[#E4E0D9] bg-[#F7F5F1] px-4 py-4 md:hidden dark:border-[#242933] dark:bg-[#0E1116]">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.href)}
                className="flex min-h-[44px] items-center text-left text-base font-medium text-[#0E1116] dark:text-[#F7F5F1]"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav(user ? '/account' : '/auth/login')}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-full bg-[#C4622D] px-5 text-sm font-medium text-[#F7F5F1]"
            >
              {user ? `Account (${user.fullName.split(' ')[0]})` : 'Sign in'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
