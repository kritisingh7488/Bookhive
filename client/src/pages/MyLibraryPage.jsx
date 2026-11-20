import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Heart,
  Clock,
  Search,
  Bell,
  Play,
  MoreVertical,
  Edit3,
  ArrowRight,
  Compass,
  Home,
  Feather,
  Users,
  User,
  Settings,
  Menu,
  X,
  ChevronDown,
  LogOut,
  ExternalLink,
  BookX,
  Trash2,
  Check,
  Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchUserLibrary, updateBookShelf, removeBookFromLibrary } from '../services/bookService';
import sidebarLanternBooks from '../assets/sidebar-lantern-books.jpg';
import emptySavedBooks from '../assets/empty-saved-books.png';
import shelfDecoReading from '../assets/shelf-deco-reading.png';
import shelfDecoWant from '../assets/shelf-deco-want.png';
import shelfDecoCompleted from '../assets/shelf-deco-completed.png';
import shelfDecoFavorites from '../assets/shelf-deco-favorites.png';
import continueReadingDeco from '../assets/continue-reading-deco.png';

export default function MyLibraryPage() {
  const { user, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Library data states
  const [libraryItems, setLibraryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedShelfTab, setSelectedShelfTab] = useState('currently_reading'); // 'currently_reading' | 'want_to_read' | 'completed' | 'favorites'
  const [expandedShelf, setExpandedShelf] = useState(null); // null | 'currently_reading' | 'want_to_read' | 'completed' | 'favorites'
  const [showManageShelvesModal, setShowManageShelvesModal] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [activeMenuBookId, setActiveMenuBookId] = useState(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  // Fetch library on mount or user change
  useEffect(() => {
    let isMounted = true;
    const loadLibrary = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      const res = await fetchUserLibrary();
      if (isMounted) {
        if (res.success) {
          setLibraryItems(res.library || []);
        } else {
          setError(res.error || 'Failed to load your personal library');
        }
        setLoading(false);
      }
    };
    loadLibrary();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Flash feedback notice
  const showFeedback = (msg) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3000);
  };

  // Shelf management handlers
  const handleUpdateShelf = async (bookId, updates) => {
    setActiveMenuBookId(null);
    const res = await updateBookShelf(bookId, updates);
    if (res.success) {
      setLibraryItems((prev) =>
        prev.map((item) => (item.book._id === bookId ? { ...item, ...updates } : item))
      );
      showFeedback('Bookshelf updated successfully');
    } else {
      showFeedback(res.error || 'Failed to update shelf');
    }
  };

  const handleRemoveBook = async (bookId) => {
    setActiveMenuBookId(null);
    if (!window.confirm('Remove this book from your library?')) return;
    const res = await removeBookFromLibrary(bookId);
    if (res.success) {
      setLibraryItems((prev) => prev.filter((item) => item.book._id !== bookId));
      showFeedback('Book removed from your library');
    } else {
      showFeedback(res.error || 'Failed to remove book');
    }
  };

  // Close menus on outside click
  useEffect(() => {
    const handleGlobalClick = (e) => {
      if (!e.target.closest('[data-dropdown]')) {
        setActiveMenuBookId(null);
        setIsUserMenuOpen(false);
        setNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleGlobalClick);
    return () => document.removeEventListener('mousedown', handleGlobalClick);
  }, []);

  // Filtered books based on search query
  const filteredLibrary = useMemo(() => {
    if (!searchQuery.trim()) return libraryItems;
    const q = searchQuery.toLowerCase().trim();
    return libraryItems.filter(
      (item) =>
        item.book?.title?.toLowerCase().includes(q) ||
        item.book?.authorName?.toLowerCase().includes(q) ||
        item.book?.genres?.some((g) => g.toLowerCase().includes(q))
    );
  }, [libraryItems, searchQuery]);

  // Filter sections
  const continueReadingBooks = useMemo(() => {
    return filteredLibrary.filter(
      (item) => item.status === 'currently_reading' || (item.progressPercent > 0 && item.status !== 'completed')
    );
  }, [filteredLibrary]);

  const currentlyReadingCount = useMemo(() => {
    return libraryItems.filter((item) => item.status === 'currently_reading').length;
  }, [libraryItems]);

  const wantToReadCount = useMemo(() => {
    return libraryItems.filter((item) => item.status === 'want_to_read').length;
  }, [libraryItems]);

  const completedCount = useMemo(() => {
    return libraryItems.filter((item) => item.status === 'completed').length;
  }, [libraryItems]);

  const favoritesCount = useMemo(() => {
    return libraryItems.filter((item) => item.isFavorite).length;
  }, [libraryItems]);

  // Reading Activity: sorted by lastReadAt
  const readingActivityBooks = useMemo(() => {
    return [...filteredLibrary]
      .filter((item) => item.lastReadAt || item.progressPercent > 0)
      .sort((a, b) => new Date(b.lastReadAt || 0) - new Date(a.lastReadAt || 0))
      .slice(0, 5);
  }, [filteredLibrary]);

  // Saved Books: flagged with isSaved === true
  const savedBooks = useMemo(() => {
    return filteredLibrary.filter((item) => item.isSaved);
  }, [filteredLibrary]);

  // Books in currently selected expanded shelf tab
  const activeShelfBooks = useMemo(() => {
    if (!expandedShelf) return [];
    if (expandedShelf === 'currently_reading') {
      return filteredLibrary.filter((item) => item.status === 'currently_reading');
    }
    if (expandedShelf === 'want_to_read') {
      return filteredLibrary.filter((item) => item.status === 'want_to_read');
    }
    if (expandedShelf === 'completed') {
      return filteredLibrary.filter((item) => item.status === 'completed');
    }
    if (expandedShelf === 'favorites') {
      return filteredLibrary.filter((item) => item.isFavorite);
    }
    return [];
  }, [filteredLibrary, expandedShelf]);

  // Date formatting helper
  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recently';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // If user is not authenticated and auth check finished
  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-[#FAF3EC] text-mainText flex flex-col items-center justify-center p-6 selection:bg-pink-dusty/40 selection:text-burgundy-dark font-sans">
        <div className="max-w-md w-full bg-[#FFFDFB] rounded-3xl p-8 border border-pink-dusty/40 shadow-clay-card-floating text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-burgundy-wine to-burgundy-dark text-white flex items-center justify-center text-3xl shadow-clay-btn">
            📖
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-bold text-burgundy">Your Personal Library</h1>
            <p className="text-sm text-mutedText leading-relaxed">
              Sign in to BookHive to access your reading sanctuary, resume your books where you left off, and curate your personalized bookshelves.
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <Link
              to="/login"
              state={{ from: { pathname: '/library' } }}
              className="clay-btn-primary py-3 px-6 rounded-xl text-sm font-semibold tracking-wide text-center"
            >
              Sign In to Your Sanctuary
            </Link>
            <Link
              to="/register"
              className="clay-btn-secondary py-3 px-6 rounded-xl text-sm font-semibold text-center"
            >
              Create a Free Account
            </Link>
          </div>
          <div className="pt-2">
            <Link to="/" className="text-xs text-burgundy hover:underline flex items-center justify-center gap-1 font-medium">
              ← Return to Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FAF3EC] text-mainText selection:bg-pink-dusty/40 selection:text-burgundy-dark font-sans">
      {/* 1. LEFT SIDEBAR NAVIGATION (Burgundy) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#3E101F] text-[#FFF8F0] flex flex-col justify-between transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isMobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Top Brand Logo & Tagline */}
          <div className="p-6 pb-4 border-b border-[#52182B]/60 shrink-0">
            <div className="flex items-center justify-between">
              <Link to="/" className="flex items-center space-x-3 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7D2946] to-[#50172A] border border-[#8B3552]/40 flex items-center justify-center shadow-md text-xl group-hover:scale-105 transition-transform shrink-0">
                  <BookOpen className="w-5 h-5 text-[#FFF8F0]" />
                </div>
                <div className="flex flex-col">
                  <span className="font-serif text-2xl font-bold tracking-tight text-[#FFF8F0] leading-none">
                    BookHive
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.22em] text-[#D9A0AD] font-sans mt-1">
                    Read • Publish • Belong
                  </span>
                </div>
              </Link>
              {/* Close button on mobile */}
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="md:hidden text-[#D9A0AD] hover:text-white p-1 rounded-lg"
                aria-label="Close sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            <Link
              to="/"
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors"
            >
              <Home className="w-4 h-4 text-[#D9A0AD]" />
              <span>Home</span>
            </Link>

            <Link
              to="/#curated"
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors"
            >
              <Compass className="w-4 h-4 text-[#D9A0AD]" />
              <span>Explore</span>
            </Link>

            {/* My Library - Active state */}
            <div className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-semibold bg-[#641E35] text-[#FFF8F0] shadow-sm border border-[#7D2946]/50">
              <BookOpen className="w-4 h-4 text-[#FFF8F0]" />
              <span>My Library</span>
            </div>

            <Link
              to="/studio"
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors"
            >
              <Feather className="w-4 h-4 text-[#D9A0AD]" />
              <span>Author Studio</span>
            </Link>

            <button
              onClick={() => {
                const recentSec = document.getElementById('recent');
                if (recentSec) {
                  recentSec.scrollIntoView({ behavior: 'smooth' });
                } else {
                  navigate('/#recent');
                }
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors text-left"
            >
              <Users className="w-4 h-4 text-[#D9A0AD]" />
              <span>Community</span>
            </button>

            <div className="pt-2 pb-1">
              <div className="h-px bg-[#52182B]/60 mx-2" />
            </div>

            <Link
              to="/profile"
              onClick={(e) => {
                e.preventDefault();
                setIsUserMenuOpen(true);
              }}
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors"
            >
              <User className="w-4 h-4 text-[#D9A0AD]" />
              <span>Profile</span>
            </Link>

            <button
              onClick={() => setShowManageShelvesModal(true)}
              className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors text-left"
            >
              <Settings className="w-4 h-4 text-[#D9A0AD]" />
              <span>Settings</span>
            </button>
          </nav>

          {/* Bottom Decorative Literary Card (Matching New Reference) */}
          <div className="p-4 pt-1 pb-4 shrink-0">
            <div className="relative rounded-2xl overflow-hidden border border-[#5E1A2D] shadow-xl bg-gradient-to-b from-[#2E0B16] to-[#1E050D] group">
              <div className="relative h-32 w-full overflow-hidden">
                <img
                  src={sidebarLanternBooks}
                  alt="A stack of vintage books, an open book, and a warm glowing lantern"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2E0B16] via-transparent to-black/10" />
              </div>
              <div className="p-3 pt-2 space-y-1 text-center">
                <p className="font-serif italic font-bold text-sm text-[#F6E8DA] tracking-wide leading-snug">
                  A world between pages.
                </p>
                <p className="text-[11px] text-[#D9A0AD] font-sans leading-relaxed">
                  Discover stories. Collect memories. Find your next favourite book.
                </p>
                <div className="pt-1 flex items-center justify-center gap-2 text-[#C28A94]/60 text-xs select-none">
                  <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#C28A94]/60" />
                  <span>❦</span>
                  <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#C28A94]/60" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
        />
      )}

      {/* 2. MAIN DASHBOARD CONTENT */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Header / Action Bar */}
        <header className="sticky top-0 z-30 bg-[#FAF3EC]/90 backdrop-blur-md border-b border-[#EAD7DC]/60 px-4 sm:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            {/* Left: Mobile hamburger & Search bar */}
            <div className="flex items-center gap-3 flex-1 max-w-xl">
              <button
                onClick={() => setIsMobileSidebarOpen(true)}
                className="md:hidden p-2 rounded-xl text-burgundy hover:bg-pink-blush/40 transition-colors"
                aria-label="Open navigation sidebar"
              >
                <Menu className="w-5 h-5 text-burgundy" />
              </button>

              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Search className="w-4 h-4 text-burgundy" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search books, authors, genres..."
                  className="w-full pl-10 pr-4 py-2 bg-[#F3E7DC]/80 hover:bg-[#F3E7DC] focus:bg-[#FFFDFB] text-mainText placeholder-mutedText/70 text-xs sm:text-sm rounded-full border border-[#E8D4C5] focus:outline-none focus:ring-2 focus:ring-burgundy/20 focus:border-burgundy/40 transition-all shadow-xs"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-mutedText hover:text-burgundy"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Right: Notifications & User profile avatar */}
            <div className="flex items-center gap-3" data-dropdown>
              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotificationOpen(!notificationOpen)}
                  className="p-2 rounded-full text-burgundy hover:bg-pink-blush/40 relative transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-burgundy rounded-full ring-2 ring-[#FAF3EC]" />
                </button>

                {notificationOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-[#FFFDFB] rounded-2xl shadow-xl border border-pink-dusty/40 p-4 z-50 text-xs space-y-3 animate-in fade-in">
                    <div className="flex items-center justify-between border-b border-pink-dusty/30 pb-2">
                      <span className="font-semibold text-burgundy">Reading Updates</span>
                      <span className="text-[10px] text-mutedText">Just now</span>
                    </div>
                    <div className="space-y-2">
                      <p className="text-mainText">
                        Welcome to your BookHive reading dashboard! Your library bookmarks and progress are automatically synchronized.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full bg-[#FFFDFB] border border-[#E8D4C5] hover:border-burgundy/30 transition-all shadow-xs"
                  aria-label="User profile menu"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-burgundy-wine to-burgundy-dark text-white font-serif font-bold flex items-center justify-center text-xs shadow-sm">
                    {(user?.profile?.displayName || user?.username || 'U').charAt(0).toUpperCase()}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-mutedText" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-[#FFFDFB] rounded-2xl shadow-xl border border-pink-dusty/40 p-2 z-50 text-xs space-y-1 animate-in fade-in">
                    <div className="p-3 bg-[#FAF3EC] rounded-xl border border-pink-dusty/20">
                      <p className="font-semibold text-burgundy truncate">
                        {user?.profile?.displayName || user?.username}
                      </p>
                      <p className="text-[11px] text-mutedText truncate">{user?.email}</p>
                      <span className="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-pink-blush text-burgundy-dark border border-pink-dusty/50">
                        {user?.role}
                      </span>
                    </div>

                    <button
                      onClick={() => setShowManageShelvesModal(true)}
                      className="w-full text-left px-3 py-2 text-mainText hover:bg-pink-blush/30 rounded-xl flex items-center gap-2 transition-colors font-medium"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-burgundy" />
                      <span>Manage Bookshelves</span>
                    </button>

                    <Link
                      to="/"
                      className="w-full text-left px-3 py-2 text-mainText hover:bg-pink-blush/30 rounded-xl flex items-center gap-2 transition-colors font-medium"
                    >
                      <Home className="w-3.5 h-3.5 text-burgundy" />
                      <span>Catalog Home</span>
                    </Link>

                    <div className="border-t border-pink-dusty/30 pt-1">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3 py-2 text-rose-700 hover:bg-rose-50 rounded-xl flex items-center gap-2 transition-colors font-medium"
                      >
                        <LogOut className="w-3.5 h-3.5 text-rose-600" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Action feedback toast */}
        {actionFeedback && (
          <div className="fixed bottom-6 right-6 z-50 bg-burgundy-dark text-[#FFF8F0] text-xs font-medium px-4 py-2.5 rounded-xl shadow-xl border border-pink-dusty/40 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
            <Check className="w-4 h-4 text-pink-dusty" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Dashboard Body */}
        <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex-1 space-y-10 w-full">
          {/* A. Page Heading Section */}
          <section className="space-y-1.5">
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-burgundy-dark tracking-tight">
                My Library
              </h1>
              {/* Botanical flourish SVG */}
              <svg className="w-8 h-8 text-[#C28A94] shrink-0" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 34c10-2 18-10 24-24" />
                <path d="M12 28c-1-5 2-9 6-10" />
                <path d="M18 22c-1-5 2-9 6-10" />
                <path d="M24 16c-1-5 2-8 6-9" />
                <path d="M15 31c5 1 9-2 10-6" />
                <path d="M21 25c5 1 9-2 10-6" />
                <path d="M27 19c4 1 8-2 9-5" />
              </svg>
            </div>
            <p className="text-mutedText text-xs sm:text-sm max-w-2xl font-normal leading-relaxed">
              Your personal reading space — pick up where you left off, manage your books, and track your journey.
            </p>
          </section>

          {/* Error Banner */}
          {error && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
              <span>{error}</span>
              <button
                onClick={() => window.location.reload()}
                className="font-semibold underline hover:text-rose-950"
              >
                Retry
              </button>
            </div>
          )}

          {/* B. SECTION 1: CONTINUE READING */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-burgundy" />
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-burgundy tracking-tight">
                  Continue Reading
                </h2>
              </div>
              {continueReadingBooks.length > 0 && (
                <button
                  onClick={() => {
                    setSelectedShelfTab('currently_reading');
                    setExpandedShelf('currently_reading');
                  }}
                  className="text-xs font-semibold text-burgundy hover:text-burgundy-wine flex items-center gap-1 transition-colors"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="bg-[#FFFDFB] rounded-3xl p-5 border border-[#EAD7DC] h-52 animate-pulse" />
                ))}
              </div>
            ) : continueReadingBooks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {continueReadingBooks.slice(0, 3).map((item) => {
                  const book = item.book;
                  if (!book) return null;
                  const isMenuOpen = activeMenuBookId === book._id;

                  return (
                    <div
                      key={book._id}
                      className="bg-[#FFFDFB] rounded-3xl p-5 border border-[#EAD7DC] shadow-clay-card hover:shadow-clay-card-hover transition-all flex gap-5 items-stretch group relative overflow-hidden"
                    >
                      {/* Subtle Stacked Books Watermark in bottom corner */}
                      <img
                        src={continueReadingDeco}
                        alt=""
                        className="absolute right-1 bottom-0 w-20 h-20 object-contain pointer-events-none opacity-20 select-none transition-opacity group-hover:opacity-30"
                      />

                      {/* Book Cover (Proportioned, Taller Aspect Ratio) */}
                      <Link
                        to={`/read/${book._id}`}
                        className="shrink-0 w-28 sm:w-32 aspect-[2/3] rounded-2xl overflow-hidden shadow-md border border-black/5 bg-[#F5EBDD] block group-hover:scale-[1.03] transition-transform relative z-10"
                      >
                        <img
                          src={book.coverImageUrl || '/placeholder-book.png'}
                          alt={book.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400';
                          }}
                        />
                      </Link>

                      {/* Info & Controls */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between py-1 relative z-10 space-y-2">
                        {/* Title and 3-dots */}
                        <div className="flex items-start justify-between gap-1 relative">
                          <div className="min-w-0">
                            <Link
                              to={`/books/${book._id}`}
                              className="font-serif font-bold text-sm sm:text-base text-burgundy-dark hover:text-burgundy line-clamp-2 leading-tight transition-colors"
                              title={book.title}
                            >
                              {book.title}
                            </Link>
                            <p className="text-xs text-mutedText truncate mt-0.5">{book.authorName}</p>
                          </div>

                          {/* 3 dots menu button */}
                          <div className="relative shrink-0" data-dropdown>
                            <button
                              onClick={() => setActiveMenuBookId(isMenuOpen ? null : book._id)}
                              className="p-1 rounded-lg text-mutedText hover:text-burgundy hover:bg-pink-blush/40 transition-colors"
                              aria-label="More options"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {/* Dropdown menu */}
                            {isMenuOpen && (
                              <div className="absolute right-0 top-6 w-48 bg-[#FFFDFB] rounded-2xl shadow-xl border border-pink-dusty/40 p-1.5 z-40 text-xs space-y-0.5 animate-in fade-in">
                                <button
                                  onClick={() => handleUpdateShelf(book._id, { status: 'completed' })}
                                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-pink-blush/30 flex items-center gap-2 text-mainText"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Mark Completed</span>
                                </button>
                                <button
                                  onClick={() => handleUpdateShelf(book._id, { isFavorite: !item.isFavorite })}
                                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-pink-blush/30 flex items-center gap-2 text-mainText"
                                >
                                  <Heart
                                    className={`w-3.5 h-3.5 ${
                                      item.isFavorite ? 'text-burgundy fill-burgundy' : 'text-mutedText'
                                    }`}
                                  />
                                  <span>{item.isFavorite ? 'Remove Favorite' : 'Add to Favorites'}</span>
                                </button>
                                <button
                                  onClick={() => handleUpdateShelf(book._id, { isSaved: !item.isSaved })}
                                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-pink-blush/30 flex items-center gap-2 text-mainText"
                                >
                                  <Bookmark className="w-3.5 h-3.5 text-burgundy" />
                                  <span>{item.isSaved ? 'Unsave Book' : 'Save Book'}</span>
                                </button>
                                <Link
                                  to={`/books/${book._id}`}
                                  className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-pink-blush/30 flex items-center gap-2 text-mainText"
                                >
                                  <ExternalLink className="w-3.5 h-3.5 text-mutedText" />
                                  <span>View Details</span>
                                </Link>
                                <div className="border-t border-pink-dusty/30 pt-0.5">
                                  <button
                                    onClick={() => handleRemoveBook(book._id)}
                                    className="w-full text-left px-3 py-1.5 rounded-xl hover:bg-rose-50 flex items-center gap-2 text-rose-700"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Remove from Library</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Progress Bar with % */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-medium">
                            <div className="w-full bg-[#EED9DF] h-2 rounded-full overflow-hidden mr-2">
                              <div
                                className="bg-[#641E35] h-full rounded-full transition-all duration-500"
                                style={{ width: `${Math.max(item.progressPercent || 0, 5)}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-burgundy shrink-0">
                              {item.progressPercent || 0}%
                            </span>
                          </div>

                          {/* Last Read Date Line */}
                          <div className="flex items-center gap-1.5 text-[11px] text-mutedText">
                            <Calendar className="w-3.5 h-3.5 text-pink-rose shrink-0" />
                            <span>Last read: {formatDate(item.lastReadAt)}</span>
                          </div>
                        </div>

                        {/* Continue Reading Button */}
                        <Link
                          to={`/read/${book._id}`}
                          className="bg-[#641E35] hover:bg-[#7D2946] text-[#FFF8F0] text-xs font-semibold px-4 sm:px-5 py-2.5 rounded-xl inline-flex items-center gap-2 shadow-sm active:scale-95 transition-all w-fit mt-1"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          <span>Continue Reading</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Empty state for Continue Reading */
              <div className="bg-[#FFFDFB] rounded-3xl p-8 border border-[#EAD7DC] shadow-clay-card text-center space-y-4">
                <div className="w-12 h-12 mx-auto rounded-xl bg-pink-blush/40 flex items-center justify-center text-burgundy">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div className="max-w-md mx-auto space-y-1">
                  <h3 className="font-serif text-base font-bold text-burgundy">No books currently in progress</h3>
                  <p className="text-xs text-mutedText">
                    Pick a book from your bookshelves or discover something new in our editorial collection.
                  </p>
                </div>
                <Link
                  to="/#curated"
                  className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Explore Curated Catalog</span>
                </Link>
              </div>
            )}
          </section>

          {/* C. SECTION 2: MY BOOKSHELVES */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-burgundy text-lg">📚</span>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-burgundy tracking-tight">
                    My Bookshelves
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setShowManageShelvesModal(true)}
                className="text-xs font-semibold text-burgundy hover:text-burgundy-wine flex items-center gap-1.5 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Manage Shelves</span>
              </button>
            </div>

            {/* 4 Shelf Category Tabs with Subtle Book-Related Artwork */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Currently Reading */}
              <button
                onClick={() => {
                  setSelectedShelfTab('currently_reading');
                  setExpandedShelf(expandedShelf === 'currently_reading' ? null : 'currently_reading');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 overflow-hidden relative ${
                  selectedShelfTab === 'currently_reading'
                    ? 'bg-[#F2D7DE] border-[#D9A0AD] shadow-inner text-burgundy-dark font-semibold ring-2 ring-burgundy/20'
                    : 'bg-[#FFFDFB] border-[#EAD7DC] hover:bg-[#F9ECEF] text-mainText shadow-clay-card'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/80 border border-pink-dusty/40 flex items-center justify-center text-burgundy shrink-0 shadow-xs">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight truncate">Currently Reading</p>
                    <p className="text-[11px] text-mutedText mt-0.5">{currentlyReadingCount} books</p>
                  </div>
                </div>
                <img
                  src={shelfDecoReading}
                  alt=""
                  className="h-10 w-auto object-contain opacity-85 shrink-0 hidden sm:block pointer-events-none"
                />
              </button>

              {/* 2. Want to Read */}
              <button
                onClick={() => {
                  setSelectedShelfTab('want_to_read');
                  setExpandedShelf(expandedShelf === 'want_to_read' ? null : 'want_to_read');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 overflow-hidden relative ${
                  selectedShelfTab === 'want_to_read'
                    ? 'bg-[#F2D7DE] border-[#D9A0AD] shadow-inner text-burgundy-dark font-semibold ring-2 ring-burgundy/20'
                    : 'bg-[#FFFDFB] border-[#EAD7DC] hover:bg-[#F9ECEF] text-mainText shadow-clay-card'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/80 border border-pink-dusty/40 flex items-center justify-center text-burgundy shrink-0 shadow-xs">
                    <Bookmark className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight truncate">Want to Read</p>
                    <p className="text-[11px] text-mutedText mt-0.5">{wantToReadCount} books</p>
                  </div>
                </div>
                <img
                  src={shelfDecoWant}
                  alt=""
                  className="h-10 w-auto object-contain opacity-85 shrink-0 hidden sm:block pointer-events-none"
                />
              </button>

              {/* 3. Completed */}
              <button
                onClick={() => {
                  setSelectedShelfTab('completed');
                  setExpandedShelf(expandedShelf === 'completed' ? null : 'completed');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 overflow-hidden relative ${
                  selectedShelfTab === 'completed'
                    ? 'bg-[#F2D7DE] border-[#D9A0AD] shadow-inner text-burgundy-dark font-semibold ring-2 ring-burgundy/20'
                    : 'bg-[#FFFDFB] border-[#EAD7DC] hover:bg-[#F9ECEF] text-mainText shadow-clay-card'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/80 border border-pink-dusty/40 flex items-center justify-center text-emerald-700 shrink-0 shadow-xs">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight truncate">Completed</p>
                    <p className="text-[11px] text-mutedText mt-0.5">{completedCount} books</p>
                  </div>
                </div>
                <img
                  src={shelfDecoCompleted}
                  alt=""
                  className="h-10 w-auto object-contain opacity-85 shrink-0 hidden sm:block pointer-events-none"
                />
              </button>

              {/* 4. Favorites */}
              <button
                onClick={() => {
                  setSelectedShelfTab('favorites');
                  setExpandedShelf(expandedShelf === 'favorites' ? null : 'favorites');
                }}
                className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-2 overflow-hidden relative ${
                  selectedShelfTab === 'favorites'
                    ? 'bg-[#F2D7DE] border-[#D9A0AD] shadow-inner text-burgundy-dark font-semibold ring-2 ring-burgundy/20'
                    : 'bg-[#FFFDFB] border-[#EAD7DC] hover:bg-[#F9ECEF] text-mainText shadow-clay-card'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/80 border border-pink-dusty/40 flex items-center justify-center text-burgundy shrink-0 shadow-xs">
                    <Heart className="w-5 h-5 text-burgundy" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight truncate">Favorites</p>
                    <p className="text-[11px] text-mutedText mt-0.5">{favoritesCount} books</p>
                  </div>
                </div>
                <img
                  src={shelfDecoFavorites}
                  alt=""
                  className="h-10 w-auto object-contain opacity-85 shrink-0 hidden sm:block pointer-events-none"
                />
              </button>
            </div>

            {/* Interactive Bookshelf Viewer (Displays when a shelf is clicked) */}
            {expandedShelf && (
              <div className="p-5 rounded-3xl bg-[#FFFDFB] border border-[#EAD7DC] shadow-clay-card space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-pink-dusty/30 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-burgundy">
                      Shelf: {expandedShelf.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-mutedText">({activeShelfBooks.length} books)</span>
                  </div>
                  <button
                    onClick={() => setExpandedShelf(null)}
                    className="text-xs text-mutedText hover:text-burgundy flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Close shelf view
                  </button>
                </div>

                {activeShelfBooks.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {activeShelfBooks.map((item) => (
                      <div key={item.book._id} className="group relative flex flex-col space-y-2">
                        <Link
                          to={`/books/${item.book._id}`}
                          className="aspect-[2/3] rounded-xl overflow-hidden shadow-sm border border-black/5 bg-[#F5EBDD] block group-hover:scale-105 transition-transform"
                        >
                          <img
                            src={item.book.coverImageUrl || '/placeholder-book.png'}
                            alt={item.book.title}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div>
                          <Link
                            to={`/books/${item.book._id}`}
                            className="font-serif font-bold text-xs text-burgundy hover:underline line-clamp-1 block"
                            title={item.book.title}
                          >
                            {item.book.title}
                          </Link>
                          <p className="text-[11px] text-mutedText truncate">{item.book.authorName}</p>
                        </div>
                        <div className="flex items-center gap-1 pt-1">
                          <Link
                            to={`/read/${item.book._id}`}
                            className="clay-btn-primary text-[10px] py-1 px-2.5 rounded-lg flex-1 text-center font-medium"
                          >
                            Read
                          </Link>
                          <button
                            onClick={() => handleRemoveBook(item.book._id)}
                            className="p-1 rounded-lg text-mutedText hover:text-rose-600 hover:bg-rose-50"
                            title="Remove from library"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-mutedText text-center py-4">No books found in this shelf category.</p>
                )}
              </div>
            )}
          </section>

          {/* D. SECTION 3: TWO-COLUMN ROW (Reading Activity & Saved Books) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* 1. Left Column: Reading Activity */}
            <section className="bg-[#FFFDFB] rounded-3xl p-5 sm:p-6 border border-[#EAD7DC] shadow-clay-card space-y-4">
              <div className="flex items-center justify-between border-b border-pink-dusty/30 pb-3">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-burgundy" />
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-burgundy tracking-tight">
                    Reading Activity
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setSelectedShelfTab('currently_reading');
                    setExpandedShelf('currently_reading');
                  }}
                  className="text-xs font-semibold text-burgundy hover:text-burgundy-wine flex items-center gap-1 transition-colors"
                >
                  <span>View History</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {readingActivityBooks.length > 0 ? (
                <div className="divide-y divide-pink-dusty/20 space-y-3">
                  {readingActivityBooks.map((item) => {
                    const book = item.book;
                    if (!book) return null;
                    return (
                      <div key={book._id} className="pt-3 first:pt-0 flex items-center justify-between gap-3 group">
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          {/* Mini Thumbnail */}
                          <Link
                            to={`/read/${book._id}`}
                            className="shrink-0 w-12 h-16 rounded-xl overflow-hidden shadow-xs border border-black/5 bg-[#F5EBDD] block group-hover:scale-105 transition-transform"
                          >
                            <img
                              src={book.coverImageUrl || '/placeholder-book.png'}
                              alt={book.title}
                              className="w-full h-full object-cover"
                            />
                          </Link>

                          {/* Title & Author */}
                          <div className="min-w-0 flex-1 space-y-1">
                            <Link
                              to={`/read/${book._id}`}
                              className="font-serif font-bold text-xs sm:text-sm text-burgundy hover:underline truncate block"
                              title={book.title}
                            >
                              {book.title}
                            </Link>
                            <p className="text-[11px] text-mutedText truncate">{book.authorName}</p>

                            {/* Mini Progress */}
                            <div className="flex items-center gap-2 max-w-xs">
                              <div className="flex-1 bg-[#EED9DF] h-1.5 rounded-full overflow-hidden">
                                <div
                                  className="bg-burgundy h-full rounded-full"
                                  style={{ width: `${item.progressPercent || 0}%` }}
                                />
                              </div>
                              <span className="text-[10px] font-bold text-burgundy">{item.progressPercent || 0}%</span>
                            </div>
                          </div>
                        </div>

                        {/* Date & 3 Dots */}
                        <div className="text-right shrink-0 space-y-1">
                          <button
                            onClick={() => setActiveMenuBookId(activeMenuBookId === book._id ? null : book._id)}
                            className="p-1 rounded-lg text-mutedText hover:text-burgundy inline-block"
                            aria-label="More options"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                          <p className="text-[10px] text-mutedText block">Last read: {formatDate(item.lastReadAt)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-mutedText text-center py-6">No reading activity recorded yet.</p>
              )}
            </section>

            {/* 2. Right Column: Saved Books */}
            <section className="bg-[#FFFDFB] rounded-3xl p-5 sm:p-6 border border-[#EAD7DC] shadow-clay-card space-y-4">
              <div className="flex items-center justify-between border-b border-pink-dusty/30 pb-3">
                <div className="flex items-center gap-2">
                  <Bookmark className="w-5 h-5 text-burgundy" />
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-burgundy tracking-tight">
                    Saved Books
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setSelectedShelfTab('want_to_read');
                    setExpandedShelf('want_to_read');
                  }}
                  className="text-xs font-semibold text-burgundy hover:text-burgundy-wine flex items-center gap-1 transition-colors"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {savedBooks.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {savedBooks.slice(0, 4).map((item) => {
                    const book = item.book;
                    if (!book) return null;
                    return (
                      <div key={book._id} className="group flex flex-col space-y-1.5">
                        <Link
                          to={`/books/${book._id}`}
                          className="aspect-[2/3] rounded-2xl overflow-hidden shadow-sm border border-black/5 bg-[#F5EBDD] block group-hover:scale-105 transition-transform"
                        >
                          <img
                            src={book.coverImageUrl || '/placeholder-book.png'}
                            alt={book.title}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div>
                          <Link
                            to={`/books/${book._id}`}
                            className="font-serif font-bold text-xs text-burgundy hover:underline line-clamp-1 block leading-tight"
                            title={book.title}
                          >
                            {book.title}
                          </Link>
                          <p className="text-[10px] text-mutedText truncate mt-0.5">{book.authorName}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Empty state matching the reference image */
                <div className="text-center py-6 px-4 space-y-3">
                  <img
                    src={emptySavedBooks}
                    alt="Stack of vintage books with autumn leaves"
                    className="w-24 h-16 object-contain mx-auto opacity-90"
                  />
                  <div className="space-y-1">
                    <h4 className="font-serif font-bold text-base text-burgundy">No saved books yet</h4>
                    <p className="text-xs text-mutedText">Books you bookmark will appear here.</p>
                  </div>
                  <div className="pt-1">
                    <Link
                      to="/#curated"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-burgundy text-burgundy hover:bg-burgundy hover:text-white transition-all text-xs font-semibold shadow-xs"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Explore Books</span>
                    </Link>
                  </div>
                </div>
              )}
            </section>
          </div>
        </main>
      </div>

      {/* 3. MANAGE SHELVES MODAL */}
      {showManageShelvesModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDFB] rounded-3xl max-w-lg w-full p-6 border border-pink-dusty/40 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-pink-dusty/30 pb-3">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-burgundy" />
                <h3 className="font-serif text-lg font-bold text-burgundy">Manage Your Bookshelves</h3>
              </div>
              <button
                onClick={() => setShowManageShelvesModal(false)}
                className="p-1 text-mutedText hover:text-burgundy rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-mutedText leading-relaxed">
              Curate and organize your digital shelves. Choose the shelf status for books in your personal collection.
            </p>

            <div className="max-h-72 overflow-y-auto divide-y divide-pink-dusty/20 space-y-2 pr-1">
              {libraryItems.map((item) => (
                <div key={item.book._id} className="pt-2 first:pt-0 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-burgundy truncate">{item.book.title}</p>
                    <p className="text-[11px] text-mutedText truncate">{item.book.authorName}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) => handleUpdateShelf(item.book._id, { status: e.target.value })}
                      className="text-xs bg-[#FAF3EC] border border-[#E8D4C5] rounded-lg px-2 py-1 text-mainText focus:ring-1 focus:ring-burgundy outline-none"
                    >
                      <option value="currently_reading">Currently Reading</option>
                      <option value="want_to_read">Want to Read</option>
                      <option value="completed">Completed</option>
                      <option value="dropped">Dropped</option>
                    </select>
                    <button
                      onClick={() => handleUpdateShelf(item.book._id, { isFavorite: !item.isFavorite })}
                      className={`p-1.5 rounded-lg border ${
                        item.isFavorite
                          ? 'bg-pink-blush border-burgundy/40 text-burgundy'
                          : 'border-pink-dusty/30 text-mutedText hover:text-burgundy'
                      }`}
                      title="Toggle Favorite"
                    >
                      <Heart className={`w-3.5 h-3.5 ${item.isFavorite ? 'fill-burgundy' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleRemoveBook(item.book._id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                      title="Remove from library"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-pink-dusty/30 flex justify-end">
              <button
                onClick={() => setShowManageShelvesModal(false)}
                className="clay-btn-primary px-5 py-2 text-xs font-semibold rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
