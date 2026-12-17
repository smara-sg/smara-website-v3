import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Menu, ShoppingCart, UserRound, X } from 'lucide-react';
import { useAuth } from '../auth/context';
import OptimizedImage from './OptimizedImage';
import { useCart } from '../shop/context';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm transition-colors duration-200 ${
    isActive ? 'text-ink' : 'text-mute hover:text-ink'
  }`;

export default function Navigation() {
  const { user } = useAuth();
  const { items } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const closeMenu = () => {
    setIsMenuOpen(false);
    setIsAccountOpen(false);
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-black/5 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:h-14 lg:px-6">
        <NavLink
          to="/"
          className="flex min-h-12 items-center text-lg font-medium tracking-wide text-ink lg:text-[15px]"
          onClick={closeMenu}
        >
          <OptimizedImage
            src="/images/SMARA_icon.png"
            alt="SMARA Logo"
            className="mr-2 h-7 w-auto"
            loading="eager"
          />
          SMARA
        </NavLink>

        <div className="hidden items-center gap-6 lg:flex xl:gap-8">
          <NavLink to="/gallery" className={linkClass} onClick={closeMenu}>Artwork</NavLink>
          <NavLink to="/events" className={linkClass} onClick={closeMenu}>Events</NavLink>
          <NavLink to="/ar-experience" className={linkClass} onClick={closeMenu}>Augmented Reality (AR) Experience</NavLink>
          <NavLink to="/buy-your-own" className={linkClass} onClick={closeMenu}>Get Yours Now</NavLink>
          <NavLink to="/about" className={linkClass} onClick={closeMenu}>About</NavLink>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <NavLink to={user ? '/my-filters/' : '/account/'} onClick={closeMenu} aria-label={user ? 'My account and filters' : 'Sign in / Create free account'} title={user ? 'My filters' : 'Free account'} className="inline-flex h-12 w-12 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
            <UserRound size={22} strokeWidth={1.5} aria-hidden="true" />
          </NavLink>
          <NavLink
            to="/cart/"
            aria-label={`Cart${items.length ? `, ${items.length} ${items.length === 1 ? 'filter' : 'filters'}` : ''}`}
            title="Your cart"
            onClick={closeMenu}
            className="relative inline-flex h-12 w-12 items-center justify-center rounded-full text-ink transition-colors hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ShoppingCart size={24} strokeWidth={1.5} aria-hidden="true" />
            {items.length > 0 && <span aria-hidden="true" className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-xs text-white">{items.length}</span>}
          </NavLink>
        <button
          type="button"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full text-ink lg:hidden"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="border-t border-black/5 bg-white/95 px-6 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/gallery" className="rounded-xl px-3 py-3 text-lg text-ink" onClick={closeMenu}>Artwork</NavLink>
            <NavLink to="/events" className="rounded-xl px-3 py-3 text-lg text-ink" onClick={closeMenu}>Events</NavLink>
            <NavLink to="/ar-experience" className="rounded-xl px-3 py-3 text-lg text-ink" onClick={closeMenu}>Augmented Reality (AR) Experience</NavLink>
            <NavLink to="/buy-your-own" className="rounded-xl px-3 py-3 text-lg text-ink" onClick={closeMenu}>Get Yours Now</NavLink>
            <NavLink to="/about" className="rounded-xl px-3 py-3 text-lg text-ink" onClick={closeMenu}>About</NavLink>
            <div role="group" aria-label="My account" className="flex flex-col">
              <div className="flex items-center">
                <NavLink to="/account" className="min-w-0 rounded-xl px-3 py-3 text-lg text-ink" onClick={closeMenu}>{user ? 'My account' : 'Sign in / Create free account'}</NavLink>
                <button
                  type="button"
                  aria-label={isAccountOpen ? 'Hide My filters' : 'Show My filters'}
                  aria-expanded={isAccountOpen}
                  aria-controls="account-filter-submenu"
                  onClick={() => setIsAccountOpen(open => !open)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <svg width="10" height="7" viewBox="0 0 10 7" fill="currentColor" aria-hidden="true" className={`transition-transform duration-200 motion-reduce:transition-none ${isAccountOpen ? 'rotate-180' : ''}`}><path d="M0 0h10L5 7z" /></svg>
                </button>
              </div>
              <div id="account-filter-submenu" hidden={!isAccountOpen}>
                <NavLink to="/my-filters" className="ml-6 block rounded-xl px-3 py-3 text-base text-mute hover:text-ink" onClick={closeMenu}>My filters</NavLink>
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

