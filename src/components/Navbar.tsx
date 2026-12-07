import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';

export function Navbar() {
  const { user, isAdmin } = useAuth();
  const { settings, cartCount, setIsCartOpen, setIsSearchOpen } = useStore();
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b ${
      isActive
        ? 'text-[#2B211B] border-[#2B211B] font-medium'
        : 'text-[#5C4F45] border-transparent hover:text-[#2B211B] hover:border-[#8C7E70]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E4DDD3]">
      {showAnnouncement && (
        <div className="bg-[#2B211B] text-[#FAF8F5] text-xs py-2 px-4 relative flex items-center justify-center min-h-[34px]">
          <p className="text-center tracking-wide pr-6 truncate max-w-3xl">
            {settings.announcementText}
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#D8CFC3] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className="md:hidden p-2 -ml-2 text-[#2B211B] hover:text-[#5C4F45] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link
            to="/"
            className="font-serif text-2xl sm:text-[26px] tracking-[0.08em] uppercase font-medium text-[#2B211B] whitespace-nowrap shrink-0"
          >
            {settings.brandName}
          </Link>
        </div>

        {/* Zone 2: Single-line Navigation */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Main Navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={navLinkClass}>
            Shop
          </NavLink>
          <NavLink to="/shop?view=collections" className={navLinkClass}>
            Collections
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            About Us
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </nav>

        {/* Zone 3: Utility & Bag Actions */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search handbags"
            className="p-2 text-[#2B211B] hover:text-[#5D6351] transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px] stroke-[1.6]" />
          </button>

          <Link
            to={isAdmin ? '/admin' : '/account'}
            aria-label={user ? 'Account' : 'Sign In'}
            className="p-2 text-[#2B211B] hover:text-[#5D6351] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <User className="w-[18px] h-[18px] stroke-[1.6]" />
            {isAdmin && (
              <span className="hidden lg:inline text-xs font-medium tracking-wide text-[#5D6351]">
                Admin
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Shopping bag with ${cartCount} items`}
            className="flex items-center gap-2 px-3 py-2 border border-[#2B211B] text-[#2B211B] hover:bg-[#2B211B] hover:text-[#FAF8F5] transition-colors text-xs font-medium tracking-wide whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.6]" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-[#2B211B]/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#FAF8F5] h-full p-6 flex flex-col justify-between border-r border-[#E4DDD3] z-10">
            <div>
              <div className="flex items-center justify-between pb-5 border-b border-[#E4DDD3]">
                <span className="font-serif text-xl tracking-[0.08em] uppercase text-[#2B211B]">
                  {settings.brandName}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 text-[#5C4F45] hover:text-[#2B211B] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-6 flex flex-col gap-4">
                {[
                  { to: '/', label: 'Home' },
                  { to: '/shop', label: 'Shop All' },
                  { to: '/shop?view=collections', label: 'Collections' },
                  { to: '/about', label: 'About Us' },
                  { to: '/contact', label: 'Contact' },
                  { to: '/account', label: 'My Account & Orders' },
                  { to: '/cart', label: 'Shopping Bag' },
                  ...(isAdmin ? [{ to: '/admin', label: 'Atelier Admin' }] : []),
                ].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-base text-[#2B211B] py-1.5 border-b border-[#EFEAE2] hover:text-[#5D6351]"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
            <p className="text-xs text-[#7D7065]">
              {settings.supportEmail}
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
