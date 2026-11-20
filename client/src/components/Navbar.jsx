import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Search, 
  Menu, 
  X, 
  LogOut, 
  User, 
  ChevronDown, 
  Shield, 
  BookOpen,
  Compass,
  Clock,
  Feather
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const userMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);

  // Close user dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Close menus on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleNavAnchor = (anchorId) => {
    setIsMobileMenuOpen(false);
    if (location.pathname === '/') {
      const element = document.getElementById(anchorId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(`/#${anchorId}`);
    }
  };

  const handleSearchJump = () => {
    setIsMobileMenuOpen(false);
    if (location.pathname === '/') {
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => searchInput.focus(), 300);
      }
    } else {
      navigate('/#search');
    }
  };

  const getRoleBadgeStyle = (role) => {
    switch (role) {
      case 'admin':
        return 'bg-burgundy-dark text-white border-burgundy-dark';
      case 'author':
        return 'bg-burgundy text-white border-burgundy';
      default:
        return 'bg-pink-blush text-burgundy-dark border-pink-dusty/60';
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-cream/95 backdrop-blur-md border-b border-pink-dusty/35 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Editorial Subtitle */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-burgundy-wine to-burgundy-dark flex items-center justify-center text-white shadow-clay-btn border border-burgundy-wine/40 group-hover:scale-105 transition-transform shrink-0">
              <span className="text-xl">🐝</span>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-bold tracking-tight text-burgundy group-hover:text-burgundy-wine transition-colors leading-none">
                BookHive
              </span>
              <span className="text-[10px] uppercase tracking-widest text-mutedText font-serif mt-0.5">
                The Editorial Sanctuary
              </span>
            </div>
          </Link>

          {/* Desktop Editorial Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1 text-sm font-medium text-mainText/80">
            {user && (
              <Link
                to="/library"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-burgundy bg-pink-blush/40 hover:bg-pink-blush/70 border border-pink-dusty/40 transition-colors font-semibold text-xs sm:text-sm mr-1 shadow-xs"
              >
                <BookOpen className="w-4 h-4 text-burgundy" />
                <span>My Library</span>
              </Link>
            )}

            <button
              onClick={() => handleNavAnchor('curated')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl hover:text-burgundy hover:bg-pink-blush/40 transition-colors font-medium text-xs sm:text-sm"
            >
              <BookOpen className="w-4 h-4 text-burgundy" />
              <span>Curated</span>
            </button>

            <button
              onClick={() => handleNavAnchor('genres')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl hover:text-burgundy hover:bg-pink-blush/40 transition-colors font-medium text-xs sm:text-sm"
            >
              <Compass className="w-4 h-4 text-burgundy" />
              <span>Genres</span>
            </button>

            <button
              onClick={() => handleNavAnchor('recent')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl hover:text-burgundy hover:bg-pink-blush/40 transition-colors font-medium text-xs sm:text-sm"
            >
              <Clock className="w-4 h-4 text-burgundy" />
              <span>Archive</span>
            </button>

            <button
              onClick={() => handleNavAnchor('spotlight')}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl hover:text-burgundy hover:bg-pink-blush/40 transition-colors font-medium text-xs sm:text-sm"
            >
              <Feather className="w-4 h-4 text-burgundy" />
              <span>Author Spotlight</span>
            </button>
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Quick Search Jump Button */}
            <button
              onClick={handleSearchJump}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl text-mutedText hover:text-burgundy hover:bg-pink-blush/40 border border-transparent hover:border-pink-dusty/40 transition-all flex items-center gap-1.5 text-xs font-medium"
              aria-label="Search library"
              title="Search library"
            >
              <Search className="w-4 h-4 text-burgundy" />
              <span className="hidden lg:inline text-xs">Search</span>
            </button>

            {/* Authentication Buttons or User Dropdown */}
            {user ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2.5 p-1.5 rounded-2xl clay-surface-soft hover:bg-pink-blush/30 border border-pink-dusty/40 transition-all focus:outline-none focus:ring-2 focus:ring-burgundy/30"
                  aria-expanded={isUserMenuOpen}
                  aria-label="User account menu"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-burgundy-wine to-burgundy-dark text-white font-serif font-bold flex items-center justify-center text-xs shadow-clay-btn border border-burgundy-wine/40">
                    {(user.profile?.displayName || user.username).charAt(0).toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-semibold text-mainText leading-none">
                      {user.profile?.displayName || user.username}
                    </p>
                    <span
                      className={`inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border mt-0.5 ${getRoleBadgeStyle(
                        user.role
                      )}`}
                    >
                      {user.role}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-mutedText" />
                </button>

                {/* Dropdown Menu */}
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 clay-surface-floating bg-cream-light border border-pink-dusty/40 rounded-2xl p-1.5 z-50 text-mainText text-xs shadow-xl animate-in fade-in duration-100">
                    <div className="px-3.5 py-2.5 border-b border-pink-dusty/30 bg-cream/60 rounded-xl mb-1">
                      <p className="font-semibold text-burgundy truncate">
                        {user.profile?.displayName || user.username}
                      </p>
                      <p className="text-[11px] text-mutedText truncate">{user.email}</p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span className="text-[10px] text-mutedText">Privilege:</span>
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border ${getRoleBadgeStyle(
                            user.role
                          )}`}
                        >
                          {user.role}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-pink-dusty/30 pt-1">
                      <Link
                        to="/library"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full text-left px-3.5 py-2 text-burgundy hover:bg-pink-blush/30 rounded-xl flex items-center gap-2 transition-colors font-semibold text-xs"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-burgundy" />
                        <span>My Library Dashboard</span>
                      </Link>
                      <Link
                        to="/studio"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full text-left px-3.5 py-2 text-burgundy hover:bg-pink-blush/30 rounded-xl flex items-center gap-2 transition-colors font-semibold text-xs"
                      >
                        <Feather className="w-3.5 h-3.5 text-burgundy" />
                        <span>{user.role === 'author' || user.role === 'admin' ? 'Author Studio' : 'Author Studio (Write)'}</span>
                      </Link>
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3.5 py-2 text-rose-700 hover:bg-rose-50 rounded-xl flex items-center gap-2 transition-colors font-medium text-xs"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <Link
                  to="/login"
                  className="clay-btn-secondary px-3 sm:px-4 py-2 text-xs font-semibold inline-flex items-center"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="clay-btn-primary px-3 sm:px-4 py-2 text-xs font-semibold inline-flex items-center"
                >
                  Join Free
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Toggle Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-burgundy hover:bg-pink-blush/40 border border-pink-dusty/30 focus:outline-none focus:ring-2 focus:ring-burgundy/30 transition-colors"
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 text-burgundy" />
              ) : (
                <Menu className="w-5 h-5 text-burgundy" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Slide-Down Drawer */}
      {isMobileMenuOpen && (
        <div
          ref={mobileMenuRef}
          className="md:hidden border-b border-pink-dusty/40 bg-cream-light/95 backdrop-blur-md px-4 py-4 space-y-2 shadow-lg animate-in slide-in-from-top-2 duration-150"
        >
          <div className="grid grid-cols-1 gap-1">
            {user && (
              <>
                <Link
                  to="/library"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-burgundy bg-pink-blush/50 border border-pink-dusty/40"
                >
                  <BookOpen className="w-4 h-4 text-burgundy shrink-0" />
                  <span>My Library Dashboard</span>
                </Link>
                <Link
                  to="/studio"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-burgundy bg-pink-blush/30 border border-pink-dusty/40"
                >
                  <Feather className="w-4 h-4 text-burgundy shrink-0" />
                  <span>{user.role === 'author' || user.role === 'admin' ? 'Author Studio' : 'Author Studio (Write)'}</span>
                </Link>
              </>
            )}

            <button
              onClick={() => handleNavAnchor('curated')}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-mainText hover:text-burgundy hover:bg-pink-blush/40 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-burgundy shrink-0" />
              <span>Curated Selection</span>
            </button>

            <button
              onClick={() => handleNavAnchor('genres')}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-mainText hover:text-burgundy hover:bg-pink-blush/40 transition-colors"
            >
              <Compass className="w-4 h-4 text-burgundy shrink-0" />
              <span>Explore by Genre</span>
            </button>

            <button
              onClick={() => handleNavAnchor('recent')}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-mainText hover:text-burgundy hover:bg-pink-blush/40 transition-colors"
            >
              <Clock className="w-4 h-4 text-burgundy shrink-0" />
              <span>Library Archive</span>
            </button>

            <button
              onClick={() => handleNavAnchor('spotlight')}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-mainText hover:text-burgundy hover:bg-pink-blush/40 transition-colors"
            >
              <Feather className="w-4 h-4 text-burgundy shrink-0" />
              <span>Author Spotlight</span>
            </button>

            <button
              onClick={handleSearchJump}
              className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-left text-sm font-semibold text-mainText hover:text-burgundy hover:bg-pink-blush/40 transition-colors"
            >
              <Search className="w-4 h-4 text-burgundy shrink-0" />
              <span>Search Library</span>
            </button>
          </div>

          {!user && (
            <div className="pt-3 border-t border-pink-dusty/35 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="clay-btn-secondary w-full py-2.5 text-center text-xs font-semibold"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setIsMobileMenuOpen(false)}
                className="clay-btn-primary w-full py-2.5 text-center text-xs font-semibold"
              >
                Join Free
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
