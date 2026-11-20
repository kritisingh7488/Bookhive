import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock,
  Search,
  Bell,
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
  Plus,
  FileText,
  TrendingUp,
  Grid,
  List,
  Eye,
  Calendar,
  Check,
  AlertCircle,
  Trash2,
  Upload,
  Globe,
  Sparkles,
  BookMarked,
  FileUp,
  PenTool,
  Send
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchStudioDashboard,
  createBookScratch,
  importEpubManuscript,
  updateAuthorBook,
  deleteAuthorBook,
  updateUserProfile,
  becomeAuthor,
  uploadStudioCover,
  fetchStudioBook,
  publishStudioBook,
  unpublishStudioBook
} from '../services/bookService';

// Decorative Studio Assets
import studioSidebarQuill from '../assets/studio-sidebar-quill.jpg';
import studioHeroBooks from '../assets/studio-hero-books.png';
import studioInspirationBooks from '../assets/studio-inspiration-books.png';

export default function AuthorStudioPage() {
  const { user, logout, refreshUser, checkAuthStatus, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Reader activation state
  const [activatingAuthor, setActivatingAuthor] = useState(false);
  const [activateError, setActivateError] = useState('');

  // Data states
  const [authorBooks, setAuthorBooks] = useState([]);
  const [recentlyEditedBook, setRecentlyEditedBook] = useState(null);
  const [stats, setStats] = useState({
    publishedCount: 0,
    draftCount: 0,
    totalReaders: 0,
    totalViews: 0,
    totalWords: 0,
    totalBooks: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Layout states
  const [activeTab, setActiveTab] = useState('my_books'); // 'my_books' | 'drafts' | 'published' | 'recent' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

  // Modals & Panels
  const [showWriteModal, setShowWriteModal] = useState(false);
  const [writeTab, setWriteTab] = useState('scratch'); // 'scratch' | 'import_epub'
  const [editingBook, setEditingBook] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showGuidelinesModal, setShowGuidelinesModal] = useState(false);
  const [previewModalBook, setPreviewModalBook] = useState(null);
  const [previewChapters, setPreviewChapters] = useState([]);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [deleteConfirmBook, setDeleteConfirmBook] = useState(null);

  // Navigation & Dropdown states
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [activeMenuBookId, setActiveMenuBookId] = useState(null);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [actionFeedback, setActionFeedback] = useState(null);

  // Form states for Scratch Book Creation
  const [scratchForm, setScratchForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    genres: 'Fiction, Adventure',
    coverImageUrl: '',
    language: 'en',
  });
  const [scratchSubmitting, setScratchSubmitting] = useState(false);
  const [scratchError, setScratchError] = useState('');
  const [scratchCoverUploading, setScratchCoverUploading] = useState(false);

  // Form states for EPUB Import
  const [importForm, setImportForm] = useState({
    title: '',
    description: '',
    genres: 'Classics, Fiction',
  });
  const [selectedEpubFile, setSelectedEpubFile] = useState(null);
  const [importSubmitting, setImportSubmitting] = useState(false);
  const [importError, setImportError] = useState('');

  // Edit Book Form
  const [editForm, setEditForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    genres: '',
    coverImageUrl: '',
    language: 'en',
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  // Form state for Edit Profile
  const [profileForm, setProfileForm] = useState({
    displayName: '',
    bio: '',
    avatarUrl: '',
    website: '',
  });
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Handle reader upgrading to author role
  const handleActivateAuthor = async () => {
    setActivatingAuthor(true);
    setActivateError('');
    try {
      const res = await becomeAuthor();
      if (res.success) {
        showFeedback('Congratulations! You are now a registered BookHive Author.');
        if (refreshUser) {
          await refreshUser();
        } else if (checkAuthStatus) {
          await checkAuthStatus();
        }
      } else {
        setActivateError(res.error || 'Failed to activate author mode.');
      }
    } catch (err) {
      setActivateError('An unexpected error occurred. Please try again.');
    } finally {
      setActivatingAuthor(false);
    }
  };

  // Load author studio dashboard data
  const loadStudioData = async () => {
    if (!user || user.role === 'reader') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetchStudioDashboard();
    if (res.success) {
      setAuthorBooks(res.books || []);
      setRecentlyEditedBook(res.recentlyEditedBook || null);
      setStats(res.stats || {
        publishedCount: 0,
        draftCount: 0,
        totalReaders: 0,
        totalViews: 0,
        totalWords: 0,
        totalBooks: 0,
      });
    } else {
      setError(res.error || 'Failed to load Author Studio data');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStudioData();
  }, [user]);

  // Sync profileForm when user loads
  useEffect(() => {
    if (user?.profile) {
      setProfileForm({
        displayName: user.profile.displayName || user.username || '',
        bio: user.profile.bio || '',
        avatarUrl: user.profile.avatarUrl || '',
        website: user.profile.website || '',
      });
    }
  }, [user]);

  // Flash notification notice
  const showFeedback = (msg) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3500);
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

  // Filter books according to tab and search query
  const filteredBooks = useMemo(() => {
    let list = [...authorBooks];

    // Filter by Tab
    if (activeTab === 'drafts') {
      list = list.filter((b) => b.status === 'draft');
    } else if (activeTab === 'published') {
      list = list.filter((b) => b.status === 'published');
    } else if (activeTab === 'recent') {
      list = list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }

    // Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          (b.description && b.description.toLowerCase().includes(q)) ||
          (b.genres && b.genres.some((g) => g.toLowerCase().includes(q)))
      );
    }

    return list;
  }, [authorBooks, activeTab, searchQuery]);

  // Handle Scratch Book Creation
  const handleCreateScratch = async (e) => {
    e.preventDefault();
    if (!scratchForm.title.trim()) {
      setScratchError('Please enter a book title.');
      return;
    }
    if (!scratchForm.description.trim()) {
      setScratchError('Please enter a book synopsis or description.');
      return;
    }

    setScratchSubmitting(true);
    setScratchError('');

    try {
      const res = await createBookScratch(scratchForm);
      if (res.success && res.book) {
        setShowWriteModal(false);
        showFeedback(`Manuscript "${res.book.title}" initialized!`);
        navigate(`/studio/write/${res.book._id}`);
      } else {
        setScratchError(res.error || 'Failed to initialize manuscript.');
      }
    } catch (err) {
      setScratchError('An unexpected error occurred. Please try again.');
    } finally {
      setScratchSubmitting(false);
    }
  };

  // Handle Scratch Book Cover Image Upload
  const handleScratchCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScratchCoverUploading(true);
    setScratchError('');
    try {
      const res = await uploadStudioCover(file);
      if (res.success && res.coverUrl) {
        setScratchForm((prev) => ({ ...prev, coverImageUrl: res.coverUrl }));
        showFeedback('Cover image uploaded!');
      } else {
        setScratchError(res.error || 'Failed to upload cover image.');
      }
    } catch (err) {
      setScratchError('Error uploading cover image.');
    } finally {
      setScratchCoverUploading(false);
    }
  };

  // Handle EPUB Import
  const handleImportEpub = async (e) => {
    e.preventDefault();
    if (!selectedEpubFile) {
      setImportError('Please choose an .epub file to import.');
      return;
    }

    setImportSubmitting(true);
    setImportError('');

    try {
      const formData = new FormData();
      formData.append('epubFile', selectedEpubFile);
      if (importForm.title.trim()) formData.append('title', importForm.title.trim());
      if (importForm.description.trim()) formData.append('description', importForm.description.trim());
      if (importForm.genres.trim()) formData.append('genres', importForm.genres.trim());

      const res = await importEpubManuscript(formData);
      if (res.success && res.book) {
        setShowWriteModal(false);
        showFeedback(`Imported "${res.book.title}" with ${res.chaptersCount} chapters!`);
        navigate(`/studio/write/${res.book._id}`);
      } else {
        setImportError(res.error || 'Failed to import EPUB file.');
      }
    } catch (err) {
      setImportError('Error importing EPUB. Ensure the file is a valid .epub archive.');
    } finally {
      setImportSubmitting(false);
    }
  };

  // Open Edit Metadata Modal
  const handleOpenEditModal = (book) => {
    setActiveMenuBookId(null);
    setEditingBook(book);
    setEditForm({
      title: book.title || '',
      subtitle: book.subtitle || '',
      description: book.description || '',
      genres: Array.isArray(book.genres) ? book.genres.join(', ') : book.genres || '',
      language: book.language || 'en',
      coverImageUrl: book.coverImageUrl || '',
    });
    setShowEditModal(true);
  };

  // Save Edit Metadata
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditSubmitting(true);
    try {
      const res = await updateAuthorBook(editingBook._id, editForm);
      if (res.success && res.book) {
        setShowEditModal(false);
        showFeedback(`"${res.book.title}" details updated!`);
        await loadStudioData();
      } else {
        showFeedback(res.error || 'Failed to update book.');
      }
    } finally {
      setEditSubmitting(false);
    }
  };

  // Upload Cover Image in Edit Modal
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    try {
      const res = await uploadStudioCover(file);
      if (res.success && res.coverUrl) {
        setEditForm((prev) => ({ ...prev, coverImageUrl: res.coverUrl }));
        showFeedback('Cover uploaded!');
      } else {
        showFeedback(res.error || 'Failed to upload cover.');
      }
    } finally {
      setCoverUploading(false);
    }
  };

  // Open Preview Modal
  const handleOpenPreview = async (book) => {
    setActiveMenuBookId(null);
    setPreviewModalBook(book);
    setPreviewIndex(0);
    const res = await fetchStudioBook(book._id);
    if (res.success) {
      setPreviewChapters(res.chapters || []);
    } else {
      setPreviewChapters([]);
    }
  };

  // Toggle Publish Status
  const handleTogglePublish = async (book) => {
    setActiveMenuBookId(null);
    if (book.status === 'published') {
      const res = await unpublishStudioBook(book._id);
      if (res.success) {
        showFeedback(`"${book.title}" reverted to draft.`);
        await loadStudioData();
      }
    } else {
      const res = await publishStudioBook(book._id);
      if (res.success) {
        showFeedback(`"${book.title}" is now published and live in catalog!`);
        await loadStudioData();
      } else {
        showFeedback(res.error || 'Cannot publish: ensure manuscript has at least 1 written chapter.');
      }
    }
  };

  // Delete Book
  const confirmDeleteBook = async () => {
    if (!deleteConfirmBook) return;
    const toDelete = deleteConfirmBook;
    setDeleteConfirmBook(null);

    const res = await deleteAuthorBook(toDelete._id);
    if (res.success) {
      showFeedback(`"${toDelete.title}" deleted.`);
      await loadStudioData();
    } else {
      showFeedback(res.error || 'Failed to delete book.');
    }
  };

  // Profile Update Submission
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSubmitting(true);
    setProfileError('');

    const res = await updateUserProfile(profileForm);
    if (res.success) {
      setShowProfileModal(false);
      showFeedback('Author profile updated successfully!');
      if (refreshUser) await refreshUser();
    } else {
      setProfileError(res.error || 'Failed to update profile.');
    }
    setProfileSubmitting(false);
  };

  // Date formatter
  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recently';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Helper count formatter
  const formatCount = (num) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num || 0;
  };

  // LOADING AUTH STATE
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF3EC] flex flex-col items-center justify-center space-y-4 font-sans text-burgundy">
        <div className="w-12 h-12 border-3 border-pink-dusty border-t-burgundy rounded-full animate-spin" />
        <p className="font-serif italic text-sm text-[#795D65]">Entering BookHive Author Studio...</p>
      </div>
    );
  }

  // GUEST STATE
  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF3EC] flex items-center justify-center p-6 selection:bg-pink-dusty/40 selection:text-burgundy-dark font-sans">
        <div className="max-w-md w-full bg-[#FFFDFB] rounded-3xl p-8 shadow-clay-card border border-[#EAD7DC] text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#7D2946] to-[#50172A] border border-[#8B3552]/40 flex items-center justify-center shadow-md">
            <Feather className="w-8 h-8 text-[#FFF8F0]" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-bold text-[#3E101F]">Author Studio</h1>
            <p className="text-sm text-[#795D65] leading-relaxed">
              Your dedicated publishing sanctum. Write stories, manage manuscripts, track reader engagement, and share your voice with the BookHive community.
            </p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <Link to="/login" className="clay-btn-primary py-3 px-6 rounded-xl text-sm font-semibold text-center">
              Sign In to Your Studio
            </Link>
            <Link to="/register" className="clay-btn-secondary py-3 px-6 rounded-xl text-sm font-semibold text-center">
              Create an Author Account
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
      {/* 1. LEFT SIDEBAR NAVIGATION (Deep Burgundy) */}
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

            <Link
              to="/library"
              className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors"
            >
              <BookOpen className="w-4 h-4 text-[#D9A0AD]" />
              <span>My Library</span>
            </Link>

            {/* Author Studio (Active state) */}
            <div className="flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-semibold bg-[#641E35] text-[#FFF8F0] shadow-sm border border-[#7D2946]/50">
              <Feather className="w-4 h-4 text-[#FFF8F0]" />
              <span>Author Studio</span>
            </div>

            <button
              onClick={() => {
                navigate('/#recent');
              }}
              className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors text-left"
            >
              <Users className="w-4 h-4 text-[#D9A0AD]" />
              <span>Community</span>
            </button>

            <div className="pt-2 pb-1">
              <div className="h-px bg-[#52182B]/60 mx-2" />
            </div>

            <button
              onClick={() => setShowProfileModal(true)}
              className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors text-left"
            >
              <User className="w-4 h-4 text-[#D9A0AD]" />
              <span>Profile</span>
            </button>

            <button
              onClick={() => setShowGuidelinesModal(true)}
              className="w-full flex items-center gap-3.5 px-4 py-2.5 rounded-2xl text-sm font-medium text-[#E8D0D8] hover:bg-[#52182B] hover:text-white transition-colors text-left"
            >
              <Settings className="w-4 h-4 text-[#D9A0AD]" />
              <span>Publishing Rules</span>
            </button>
          </nav>

          {/* Bottom Sidebar Artwork & Tagline */}
          <div className="p-4 pt-2 shrink-0">
            <div className="rounded-2xl bg-[#2D0A16] border border-[#52182B] overflow-hidden p-3.5 text-center shadow-inner relative group">
              <div className="w-full h-24 rounded-xl overflow-hidden mb-2.5 flex items-center justify-center bg-[#1F070F] relative">
                <img
                  src={studioSidebarQuill}
                  alt="Literary quill, inkwell, and stacked vintage books"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2D0A16] via-transparent to-transparent opacity-60" />
              </div>
              <p className="font-serif italic font-bold text-sm text-[#FFF8F0] tracking-wide">
                Write. Publish. Reach Readers.
              </p>
              <div className="mt-1 flex items-center justify-center gap-1.5 text-[#C28A94] text-[10px] select-none">
                <span className="h-px w-6 bg-[#7D2946]" />
                <span>❦</span>
                <span className="h-px w-6 bg-[#7D2946]" />
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Backdrop for Mobile Sidebar */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-2xs transition-opacity"
        />
      )}

      {/* 2. MAIN PUBLISHING WORKSPACE */}
      <div className="flex-1 md:pl-64 flex flex-col min-w-0 min-h-screen">
        {/* Top Header Controls */}
        <header className="h-18 bg-[#FAF3EC] border-b border-[#EAD7DC]/60 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 backdrop-blur-md bg-[#FAF3EC]/90">
          <div className="flex items-center gap-3 w-full justify-between">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-[#3E101F] hover:bg-pink-blush/40 transition-colors"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Search Bar */}
            <div className="flex-1 max-w-xl mx-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#A0888F] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search your books and manuscripts..."
                  className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FFFDFB] border border-[#EAD7DC] text-xs sm:text-sm text-[#3E101F] placeholder:text-[#A0888F] focus:outline-none focus:ring-2 focus:ring-[#8B3552]/30 focus:border-[#8B3552] transition-all shadow-xs"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-[#A0888F] hover:text-[#3E101F]"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-3 shrink-0">
              {/* Notification Bell */}
              <div className="relative" data-dropdown>
                <button
                  onClick={() => setNotificationOpen(!notificationOpen)}
                  className="p-2.5 rounded-full bg-[#FFFDFB] border border-[#EAD7DC] text-[#3E101F] hover:bg-pink-blush/40 transition-colors relative shadow-xs"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#7D2946]" />
                </button>

                {notificationOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-[#FFFDFB] rounded-2xl shadow-xl border border-[#EAD7DC] p-3 text-xs z-50 animate-in fade-in">
                    <div className="font-serif font-bold text-sm text-[#3E101F] pb-2 border-b border-[#EAD7DC]/60 flex items-center justify-between">
                      <span>Studio Notifications</span>
                      <span className="text-[10px] font-sans px-1.5 py-0.5 rounded bg-pink-blush text-burgundy font-medium">New</span>
                    </div>
                    <div className="py-2.5 space-y-2">
                      <p className="text-[#3E101F] font-medium leading-snug">
                        Welcome to your publishing sanctuary!
                      </p>
                      <p className="text-[#795D65] text-[11px] leading-relaxed">
                        Start drafting your next masterpiece or import an existing EPUB to edit chapters directly.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* User Avatar & Dropdown */}
              <div className="relative" data-dropdown>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 pr-2 rounded-full bg-[#FFFDFB] border border-[#EAD7DC] hover:border-[#8B3552]/40 transition-all shadow-xs"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7D2946] to-[#50172A] text-white flex items-center justify-center font-serif font-bold text-sm shadow-xs">
                    {user?.profile?.avatarUrl ? (
                      <img
                        src={user.profile.avatarUrl}
                        alt={user.profile?.displayName || user?.username}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      (user?.profile?.displayName || user?.username || 'A').charAt(0).toUpperCase()
                    )}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#795D65]" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-[#FFFDFB] rounded-2xl shadow-xl border border-[#EAD7DC] p-1.5 text-xs z-50 animate-in fade-in">
                    <div className="px-3.5 py-2.5 border-b border-[#EAD7DC]/60 bg-[#FAF3EC]/60 rounded-xl mb-1">
                      <p className="font-semibold text-[#3E101F] truncate">
                        {user?.profile?.displayName || user?.username}
                      </p>
                      <p className="text-[11px] text-[#795D65] truncate">{user?.email}</p>
                      <span className="inline-block mt-1 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-burgundy text-white">
                        {user?.role}
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setShowProfileModal(true);
                      }}
                      className="w-full text-left px-3.5 py-2 text-[#3E101F] hover:bg-pink-blush/30 rounded-xl flex items-center gap-2 transition-colors font-medium"
                    >
                      <User className="w-3.5 h-3.5 text-burgundy" />
                      <span>Edit Author Profile</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setShowGuidelinesModal(true);
                      }}
                      className="w-full text-left px-3.5 py-2 text-[#3E101F] hover:bg-pink-blush/30 rounded-xl flex items-center gap-2 transition-colors font-medium"
                    >
                      <Settings className="w-3.5 h-3.5 text-burgundy" />
                      <span>Publishing Guidelines</span>
                    </button>
                    <div className="border-t border-[#EAD7DC]/60 pt-1 mt-1">
                      <button
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left px-3.5 py-2 text-rose-700 hover:bg-rose-50 rounded-xl flex items-center gap-2 transition-colors font-medium"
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

        {/* Feedback Alert Banner */}
        {actionFeedback && (
          <div className="px-4 sm:px-8 pt-4">
            <div className="max-w-7xl mx-auto p-3.5 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9] flex items-center gap-2 text-xs sm:text-sm font-medium shadow-xs animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E7D32]" />
              <span>{actionFeedback}</span>
            </div>
          </div>
        )}

        {/* Studio Body Content */}
        <main className="max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-7 flex-1">
          {user?.role === 'reader' ? (
            <div className="space-y-7 animate-in fade-in">
              {/* Hero Card for Reader -> Author Onboarding */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#FFF8F0] via-[#FAF3EC] to-[#F5E6D8] border border-[#EAD7DC] shadow-clay-card p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="space-y-4 max-w-xl z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF0F2] border border-[#E8D0D8] text-xs font-semibold text-[#641E35]">
                    <Sparkles className="w-3.5 h-3.5 text-[#B38F4D]" />
                    <span>Reader Account Detected</span>
                  </div>
                  <div className="space-y-2">
                    <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3E101F] tracking-tight leading-tight">
                      Unlock Your Author Studio
                    </h1>
                    <p className="text-sm sm:text-base text-[#795D65] leading-relaxed">
                      Welcome, <span className="font-semibold text-[#3E101F]">{user?.profile?.displayName || user?.username}</span>! You are currently signed in with a Reader account. Activate your Author Mode below to start creating book manuscripts, writing chapters in the studio, and publishing digital editions directly.
                    </p>
                  </div>

                  {activateError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{activateError}</span>
                    </div>
                  )}

                  <div className="pt-2 flex flex-wrap items-center gap-4">
                    <button
                      onClick={handleActivateAuthor}
                      disabled={activatingAuthor}
                      className="clay-btn-primary px-8 py-3.5 rounded-full text-sm font-semibold inline-flex items-center gap-2.5 shadow-md hover:scale-102 transition-transform disabled:opacity-60 cursor-pointer"
                    >
                      <Feather className="w-4 h-4" />
                      <span>{activatingAuthor ? 'Activating Author Mode...' : 'Activate Author Mode & Start Writing'}</span>
                    </button>

                    <Link
                      to="/library"
                      className="px-5 py-3 rounded-full text-xs sm:text-sm font-medium text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC] border border-[#EAD7DC] transition-colors"
                    >
                      ← Return to My Library
                    </Link>
                  </div>
                </div>

                <div className="relative w-full md:w-80 h-44 shrink-0 flex items-center justify-center overflow-hidden rounded-2xl">
                  <img
                    src={studioHeroBooks}
                    alt="Vintage books and quill"
                    className="w-full h-full object-contain object-right drop-shadow-md"
                  />
                </div>
              </div>

              {/* Benefits of Author Mode */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="bg-[#FFFDFB] rounded-2xl p-6 border border-[#EAD7DC] shadow-xs space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF0F2] border border-[#E8D0D8] flex items-center justify-center text-[#641E35]">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#3E101F]">Write Inside BookHive</h3>
                  <p className="text-xs text-[#795D65] leading-relaxed">
                    Write novels and stories directly in our rich-text manuscript editor. Manage chapters, organize your outline, and format text effortlessly.
                  </p>
                </div>

                <div className="bg-[#FFFDFB] rounded-2xl p-6 border border-[#EAD7DC] shadow-xs space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-[#F0F5FA] border border-[#D5E4F3] flex items-center justify-center text-[#3B6E96]">
                    <TrendingUp className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#3E101F]">Track Reader Engagement</h3>
                  <p className="text-xs text-[#795D65] leading-relaxed">
                    Monitor your real readership metrics, total readers reading your book, and shelf bookmarks across the community.
                  </p>
                </div>

                <div className="bg-[#FFFDFB] rounded-2xl p-6 border border-[#EAD7DC] shadow-xs space-y-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FFF8E7] border border-[#F3E5C2] flex items-center justify-center text-[#B38F4D]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif text-lg font-bold text-[#3E101F]">Publish or Import EPUBs</h3>
                  <p className="text-xs text-[#795D65] leading-relaxed">
                    Start from a blank canvas or import your existing EPUB manuscripts into editable chapters with a single click.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* SECTION 1: HERO BANNER (Warm Cream surface with Book Illustration) */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#FFF8F0] via-[#FAF3EC] to-[#F5E6D8] border border-[#EAD7DC] shadow-clay-card p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-4 max-w-lg z-10">
                  <div className="flex items-center gap-2">
                    <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3E101F] tracking-tight">
                      Author Studio
                    </h1>
                    <span className="text-[#C28A94] text-xl select-none">❦</span>
                  </div>
                  <p className="text-sm sm:text-base text-[#795D65] leading-relaxed">
                    Write novels directly in BookHive, organize chapters, and publish them to passionate readers worldwide.
                  </p>
                  <div className="pt-1 flex items-center gap-3 flex-wrap">
                    <button
                      onClick={() => {
                        setWriteTab('scratch');
                        setShowWriteModal(true);
                      }}
                      className="clay-btn-primary px-7 py-3 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-2.5 shadow-md hover:scale-102 transition-transform"
                    >
                      <Feather className="w-4 h-4" />
                      <span>Write a New Book</span>
                    </button>

                    <button
                      onClick={() => {
                        setWriteTab('import_epub');
                        setShowWriteModal(true);
                      }}
                      className="px-5 py-3 rounded-full text-xs sm:text-sm font-semibold text-burgundy bg-[#FFFDFB] hover:bg-[#FAF3EC] border border-[#EAD7DC] shadow-xs inline-flex items-center gap-2 transition-colors"
                    >
                      <FileUp className="w-4 h-4 text-burgundy" />
                      <span>Import EPUB</span>
                    </button>
                  </div>
                </div>

                {/* Right Banner Artwork */}
                <div className="relative w-full md:w-80 h-40 md:h-44 shrink-0 flex items-center justify-center overflow-hidden rounded-2xl">
                  <img
                    src={studioHeroBooks}
                    alt="Stacked books, open manuscript, and inkwell quill with golden ambient lighting"
                    className="w-full h-full object-contain object-right drop-shadow-md"
                  />
                </div>
              </div>

              {/* CONTINUE WRITING QUICK BANNER */}
              {recentlyEditedBook && (
                <div className="p-4 sm:p-5 rounded-3xl bg-[#FFFDFB] border border-[#EAD7DC] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-16 rounded-xl overflow-hidden bg-[#FAF0F2] border border-[#EAD7DC] shrink-0 shadow-2xs flex items-center justify-center">
                      {recentlyEditedBook.coverImageUrl ? (
                        <img
                          src={recentlyEditedBook.coverImageUrl}
                          alt={recentlyEditedBook.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <BookOpen className="w-6 h-6 text-burgundy" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#B38F4D] bg-[#FFF8E7] px-2 py-0.5 rounded-full border border-[#F3E5C2]">
                          Recently Worked On
                        </span>
                        <span className="text-[11px] text-[#A0888F]">
                          Last edited {formatDate(recentlyEditedBook.updatedAt)}
                        </span>
                      </div>
                      <h3 className="font-serif font-bold text-base text-[#3E101F] truncate mt-0.5">
                        {recentlyEditedBook.title}
                      </h3>
                      <p className="text-xs text-[#795D65]">
                        {recentlyEditedBook.chaptersCount || 0} chapters · {(recentlyEditedBook.totalWords || 0).toLocaleString()} words written
                      </p>
                    </div>
                  </div>

                  <Link
                    to={`/studio/write/${recentlyEditedBook._id}`}
                    className="clay-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 shrink-0 shadow-xs hover:scale-102 transition-transform"
                  >
                    <Feather className="w-3.5 h-3.5" />
                    <span>Continue Writing →</span>
                  </Link>
                </div>
              )}

              {/* SECTION 2: PUBLISHING OVERVIEW STATISTICS (4 Cards) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {/* Card 1: Published Books */}
                <div className="bg-[#FFFDFB] rounded-2xl p-5 border border-[#EAD7DC] shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF0F2] border border-[#E8D0D8] flex items-center justify-center text-[#641E35] shrink-0">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-[#3E101F] leading-tight">
                      {stats.publishedCount}
                    </p>
                    <p className="text-xs text-[#795D65] font-medium mt-0.5">Published Books</p>
                  </div>
                </div>

                {/* Card 2: Drafts */}
                <div className="bg-[#FFFDFB] rounded-2xl p-5 border border-[#EAD7DC] shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-xl bg-[#FFF8E7] border border-[#F3E5C2] flex items-center justify-center text-[#B38F4D] shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-[#3E101F] leading-tight">
                      {stats.draftCount}
                    </p>
                    <p className="text-xs text-[#795D65] font-medium mt-0.5">Draft{stats.draftCount === 1 ? '' : 's'}</p>
                  </div>
                </div>

                {/* Card 3: Total Words Written */}
                <div className="bg-[#FFFDFB] rounded-2xl p-5 border border-[#EAD7DC] shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-xl bg-[#F0F5FA] border border-[#D5E4F3] flex items-center justify-center text-[#3B6E96] shrink-0">
                    <Feather className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-[#3E101F] leading-tight">
                      {(stats.totalWords || 0).toLocaleString()}
                    </p>
                    <p className="text-xs text-[#795D65] font-medium mt-0.5">Total Words Written</p>
                  </div>
                </div>

                {/* Card 4: Total Readers */}
                <div className="bg-[#FFFDFB] rounded-2xl p-5 border border-[#EAD7DC] shadow-xs flex items-center gap-4 hover:shadow-md transition-shadow">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF0F2] border border-[#E8D0D8] flex items-center justify-center text-[#641E35] shrink-0">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-serif text-2xl sm:text-3xl font-bold text-[#3E101F] leading-tight">
                      {formatCount(stats.totalReaders)}
                    </p>
                    <p className="text-xs text-[#795D65] font-medium mt-0.5">Total Readers</p>
                  </div>
                </div>
              </div>

              {/* SECTION 3: TWO-COLUMN MAIN LAYOUT (Left: Book Workspace | Right: Profile & Actions) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
                {/* LEFT 8 COLUMNS: Book Management Workspace */}
                <div className="lg:col-span-8 space-y-5">
                  {/* Filter Tabs & Search Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFDFB] p-2.5 rounded-2xl border border-[#EAD7DC] shadow-xs">
                    {/* Tabs */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => setActiveTab('my_books')}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                          activeTab === 'my_books'
                            ? 'bg-[#641E35] text-white shadow-xs'
                            : 'text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC]'
                        }`}
                      >
                        My Manuscripts
                      </button>

                      <button
                        onClick={() => setActiveTab('drafts')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                          activeTab === 'drafts'
                            ? 'bg-[#641E35] text-white shadow-xs'
                            : 'text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC]'
                        }`}
                      >
                        Drafts ({stats.draftCount})
                      </button>

                      <button
                        onClick={() => setActiveTab('published')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                          activeTab === 'published'
                            ? 'bg-[#641E35] text-white shadow-xs'
                            : 'text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC]'
                        }`}
                      >
                        Published ({stats.publishedCount})
                      </button>

                      <button
                        onClick={() => setActiveTab('recent')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                          activeTab === 'recent'
                            ? 'bg-[#641E35] text-white shadow-xs'
                            : 'text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC]'
                        }`}
                      >
                        Recently Edited
                      </button>
                    </div>

                    {/* Search within author books & View Toggle */}
                    <div className="flex items-center gap-2 ml-auto">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#A0888F] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search your books..."
                          className="pl-8 pr-3 py-1.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-xs text-[#3E101F] placeholder:text-[#A0888F] focus:outline-none focus:border-[#8B3552] w-36 sm:w-48 transition-all"
                        />
                      </div>

                      <div className="flex items-center rounded-xl border border-[#EAD7DC] bg-[#FAF3EC] p-0.5">
                        <button
                          onClick={() => setViewMode('grid')}
                          className={`p-1.5 rounded-lg text-xs transition-colors ${
                            viewMode === 'grid' ? 'bg-[#641E35] text-white' : 'text-[#795D65] hover:text-[#3E101F]'
                          }`}
                          aria-label="Grid view"
                        >
                          <Grid className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setViewMode('list')}
                          className={`p-1.5 rounded-lg text-xs transition-colors ${
                            viewMode === 'list' ? 'bg-[#641E35] text-white' : 'text-[#795D65] hover:text-[#3E101F]'
                          }`}
                          aria-label="List view"
                        >
                          <List className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Books Content */}
                  {loading ? (
                    <div className="py-20 text-center space-y-3 bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC]">
                      <div className="w-10 h-10 border-3 border-pink-dusty border-t-burgundy rounded-full animate-spin mx-auto" />
                      <p className="text-xs text-[#795D65] font-serif">Opening author shelves...</p>
                    </div>
                  ) : filteredBooks.length === 0 ? (
                    <div className="py-16 px-6 text-center bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-xs space-y-4">
                      <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FAF0F2] border border-[#E8D0D8] flex items-center justify-center text-[#641E35]">
                        <Feather className="w-8 h-8" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-serif text-xl font-bold text-[#3E101F]">
                          {searchQuery ? 'No matching manuscripts found' : 'No books in this view'}
                        </h3>
                        <p className="text-xs text-[#795D65] max-w-sm mx-auto">
                          {searchQuery
                            ? 'Try refining your search keyword or clearing the search query.'
                            : 'Bring your stories to life. Start writing a new manuscript or import an existing EPUB.'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setWriteTab('scratch');
                          setShowWriteModal(true);
                        }}
                        className="clay-btn-primary px-6 py-2.5 rounded-full text-xs font-semibold inline-flex items-center gap-2"
                      >
                        <Feather className="w-4 h-4" />
                        <span>Write Your First Book</span>
                      </button>
                    </div>
                  ) : viewMode === 'grid' ? (
                    /* GRID VIEW */
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredBooks.map((book) => {
                        const isPublished = book.status === 'published';
                        return (
                          <div
                            key={book._id}
                            className="bg-[#FFFDFB] rounded-3xl p-4 border border-[#EAD7DC] shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                          >
                            <div>
                              {/* Book Cover Image */}
                              <div className="relative h-48 w-full rounded-2xl overflow-hidden bg-[#FAF3EC] border border-[#EAD7DC]/80 shadow-xs mb-3">
                                {book.coverImageUrl ? (
                                  <img
                                    src={book.coverImageUrl}
                                    alt={book.title}
                                    className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                                    onError={(e) => {
                                      e.target.onerror = null;
                                      e.target.src = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=600';
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-b from-[#FAF3EC] to-[#F0E4DC]">
                                    <BookOpen className="w-8 h-8 text-[#8B3552] mb-1" />
                                    <span className="text-[11px] font-serif font-bold text-[#3E101F] line-clamp-2">
                                      {book.title}
                                    </span>
                                  </div>
                                )}

                                {/* Status Badge overlay */}
                                <div className="absolute top-2.5 left-2.5">
                                  {isPublished ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8F5E9]/95 text-[#2E7D32] border border-[#C8E6C9] shadow-xs backdrop-blur-xs">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#2E7D32]" />
                                      <span>Published</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#FFF8E1]/95 text-[#F57F17] border border-[#FFE082] shadow-xs backdrop-blur-xs">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#F57F17]" />
                                      <span>Draft</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Title & Author */}
                              <h4 className="font-serif font-bold text-base text-[#3E101F] line-clamp-1 leading-snug">
                                {book.title}
                              </h4>
                              <p className="text-xs text-[#795D65] line-clamp-1 mt-0.5">
                                by {book.authorName || 'Author'}
                              </p>

                              {/* Manuscript stats (Word count & chapter count) */}
                              <div className="mt-2.5 pt-2 border-t border-[#EAD7DC]/60 text-[11px] text-[#795D65] flex items-center justify-between">
                                <span className="flex items-center gap-1 font-medium">
                                  <FileText className="w-3.5 h-3.5 text-[#B38F4D]" />
                                  <span>{book.chaptersCount || 0} chapters</span>
                                </span>
                                <span className="flex items-center gap-1 font-medium">
                                  <Feather className="w-3.5 h-3.5 text-burgundy" />
                                  <span>{(book.totalWords || 0).toLocaleString()} words</span>
                                </span>
                              </div>
                            </div>

                            {/* Card Actions Footer */}
                            <div className="mt-3.5 pt-3 border-t border-[#EAD7DC]/60 flex items-center justify-between gap-2 relative" data-dropdown>
                              {/* Primary Action: Continue Writing */}
                              <Link
                                to={`/studio/write/${book._id}`}
                                className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#FAF0F2] to-[#FFFDFB] hover:from-[#F5E6D8] hover:to-[#FFFDFB] text-burgundy text-xs font-semibold border border-[#E8D0D8] flex items-center justify-center gap-1.5 transition-all shadow-2xs group-hover:border-burgundy/40"
                              >
                                <Feather className="w-3.5 h-3.5 text-burgundy" />
                                <span>Write</span>
                              </Link>

                              {/* Secondary Action: Preview */}
                              <button
                                onClick={() => handleOpenPreview(book)}
                                className="p-2 rounded-xl bg-[#FAF3EC] hover:bg-[#F0E4DC] text-[#795D65] hover:text-[#3E101F] border border-[#EAD7DC] transition-colors"
                                title="Preview in Reader format"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* 3-dots actions menu */}
                              <button
                                onClick={() => setActiveMenuBookId(activeMenuBookId === book._id ? null : book._id)}
                                className="p-2 rounded-xl hover:bg-[#FAF3EC] text-[#795D65] hover:text-[#3E101F] border border-transparent hover:border-[#EAD7DC] transition-colors"
                                aria-label="More actions"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {/* Actions Dropdown */}
                              {activeMenuBookId === book._id && (
                                <div className="absolute right-0 bottom-full mb-1 w-52 bg-[#FFFDFB] rounded-2xl shadow-xl border border-[#EAD7DC] p-1.5 text-xs z-30 animate-in fade-in">
                                  <Link
                                    to={`/studio/write/${book._id}`}
                                    className="w-full text-left px-3 py-1.5 hover:bg-[#FAF3EC] rounded-xl text-[#3E101F] flex items-center gap-2 transition-colors font-medium"
                                  >
                                    <Feather className="w-3.5 h-3.5 text-burgundy" />
                                    <span>Open Writing Studio</span>
                                  </Link>

                                  <button
                                    onClick={() => handleOpenEditModal(book)}
                                    className="w-full text-left px-3 py-1.5 hover:bg-[#FAF3EC] rounded-xl text-[#3E101F] flex items-center gap-2 transition-colors font-medium"
                                  >
                                    <Settings className="w-3.5 h-3.5 text-[#795D65]" />
                                    <span>Edit Book Details</span>
                                  </button>

                                  <button
                                    onClick={() => handleTogglePublish(book)}
                                    className="w-full text-left px-3 py-1.5 hover:bg-[#FAF3EC] rounded-xl text-[#3E101F] flex items-center gap-2 transition-colors font-medium"
                                  >
                                    {isPublished ? (
                                      <>
                                        <FileText className="w-3.5 h-3.5 text-amber-600" />
                                        <span>Revert to Draft</span>
                                      </>
                                    ) : (
                                      <>
                                        <Send className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Publish Book</span>
                                      </>
                                    )}
                                  </button>

                                  {isPublished && (
                                    <Link
                                      to={`/read/${book._id}`}
                                      target="_blank"
                                      className="w-full text-left px-3 py-1.5 hover:bg-[#FAF3EC] rounded-xl text-[#3E101F] flex items-center gap-2 transition-colors font-medium"
                                    >
                                      <BookOpen className="w-3.5 h-3.5 text-[#8B3552]" />
                                      <span>Open Public Reader ↗</span>
                                    </Link>
                                  )}

                                  <div className="border-t border-[#EAD7DC]/60 pt-1 mt-1">
                                    <button
                                      onClick={() => {
                                        setActiveMenuBookId(null);
                                        setDeleteConfirmBook(book);
                                      }}
                                      className="w-full text-left px-3 py-1.5 hover:bg-rose-50 text-rose-700 rounded-xl flex items-center gap-2 transition-colors font-medium"
                                    >
                                      <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                                      <span>Delete Manuscript</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* LIST VIEW */
                    <div className="space-y-3">
                      {filteredBooks.map((book) => {
                        const isPublished = book.status === 'published';
                        return (
                          <div
                            key={book._id}
                            className="bg-[#FFFDFB] rounded-2xl p-4 border border-[#EAD7DC] shadow-xs hover:shadow-md transition-all flex items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-12 h-16 rounded-xl overflow-hidden bg-[#FAF3EC] border border-[#EAD7DC] shrink-0">
                                {book.coverImageUrl ? (
                                  <img src={book.coverImageUrl} alt={book.title} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <BookOpen className="w-5 h-5 text-[#8B3552]" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-serif font-bold text-base text-[#3E101F] truncate">
                                    {book.title}
                                  </h4>
                                  <span
                                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                      isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {book.status}
                                  </span>
                                </div>
                                <p className="text-xs text-[#795D65] truncate mt-0.5">
                                  {book.chaptersCount || 0} chapters · {(book.totalWords || 0).toLocaleString()} words · Updated {formatDate(book.updatedAt)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <Link
                                to={`/studio/write/${book._id}`}
                                className="clay-btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                              >
                                <Feather className="w-3.5 h-3.5" />
                                <span>Continue Writing</span>
                              </Link>
                              <button
                                onClick={() => handleOpenPreview(book)}
                                className="p-2 rounded-xl bg-[#FAF3EC] hover:bg-[#F0E4DC] text-[#3E101F] text-xs font-medium border border-[#EAD7DC]"
                                title="Preview Book"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* RIGHT 4 COLUMNS: Author Profile, Quick Actions, Inspiration */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Card 1: Author Profile Card */}
                  <div className="bg-[#FFFDFB] rounded-3xl p-6 border border-[#EAD7DC] shadow-clay-card space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
                      <div className="flex items-center gap-2 text-sm font-serif font-bold text-[#3E101F]">
                        <User className="w-4 h-4 text-burgundy" />
                        <span>Author Profile</span>
                      </div>
                      <button
                        onClick={() => setShowProfileModal(true)}
                        className="text-xs font-semibold text-burgundy hover:underline flex items-center gap-0.5"
                      >
                        <span>Edit Profile</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#7D2946] to-[#50172A] text-white flex items-center justify-center font-serif font-bold text-xl shadow-md border-2 border-white">
                        {user?.profile?.avatarUrl ? (
                          <img
                            src={user.profile.avatarUrl}
                            alt={user.profile?.displayName || user.username}
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          (user?.profile?.displayName || user?.username || 'A').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-serif font-bold text-base text-[#3E101F] truncate">
                          {user?.profile?.displayName || user?.username}
                        </h4>
                        <span className="inline-block mt-0.5 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#FAF0F2] text-[#641E35] border border-[#E8D0D8]">
                          {user?.role}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#795D65] leading-relaxed italic line-clamp-3">
                      {user?.profile?.bio ||
                        'A passionate writer sharing stories that inspire, provoke thought, and explore new worlds.'}
                    </p>

                    {/* Profile Completion Meter */}
                    <div className="pt-2 border-t border-[#EAD7DC]/60 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#795D65]">Profile Completion</span>
                        <span className="font-bold text-[#3E101F]">80%</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#FAF3EC] rounded-full overflow-hidden border border-[#EAD7DC]/60">
                        <div className="h-full bg-gradient-to-r from-[#7D2946] to-[#641E35] rounded-full" style={{ width: '80%' }} />
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Quick Actions Panel */}
                  <div className="bg-[#FFFDFB] rounded-3xl p-5 border border-[#EAD7DC] shadow-clay-card space-y-3">
                    <div className="flex items-center gap-2 pb-2 border-b border-[#EAD7DC]/60 text-sm font-serif font-bold text-[#3E101F]">
                      <Sparkles className="w-4 h-4 text-[#8B3552]" />
                      <span>Quick Actions</span>
                    </div>

                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setWriteTab('scratch');
                          setShowWriteModal(true);
                        }}
                        className="w-full p-3 rounded-2xl bg-gradient-to-r from-[#FAF0F2] to-[#FFFDFB] hover:from-[#F5E6D8] hover:to-[#FFFDFB] border border-[#E8D0D8] text-[#3E101F] text-xs font-semibold flex items-center justify-between transition-all group"
                      >
                        <div className="flex items-center gap-2.5">
                          <Feather className="w-4 h-4 text-[#8B3552]" />
                          <span>Write a New Book</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#8B3552] group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button
                        onClick={() => {
                          setWriteTab('import_epub');
                          setShowWriteModal(true);
                        }}
                        className="w-full p-3 rounded-2xl bg-[#FFFDFB] hover:bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] text-xs font-medium flex items-center justify-between transition-colors group"
                      >
                        <div className="flex items-center gap-2.5">
                          <FileUp className="w-4 h-4 text-[#795D65]" />
                          <span>Import EPUB Manuscript</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#795D65] group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button
                        onClick={() => setShowGuidelinesModal(true)}
                        className="w-full p-3 rounded-2xl bg-[#FFFDFB] hover:bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] text-xs font-medium flex items-center justify-between transition-colors group"
                      >
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 text-[#795D65]" />
                          <span>Publishing Guidelines</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#795D65] group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>

                  {/* Card 3: Editorial Inspiration Card */}
                  <div className="rounded-3xl p-5 border border-[#EAD7DC] shadow-xs bg-gradient-to-b from-[#FFFDFB] via-[#FAF3EC] to-[#F5EBDD] text-center space-y-3">
                    <div className="relative w-full h-14 overflow-hidden flex items-center justify-center">
                      <img
                        src={studioInspirationBooks}
                        alt="Vintage stacked books and botanical leaves"
                        className="h-full object-contain drop-shadow-xs"
                      />
                    </div>
                    <blockquote className="font-serif italic text-sm text-[#3E101F] leading-snug px-2">
                      “Stories you write today can inspire readers tomorrow.”
                    </blockquote>
                    <div className="flex items-center justify-center gap-2 text-[#C28A94]/60 text-xs select-none">
                      <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#C28A94]/60" />
                      <span>❦</span>
                      <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#C28A94]/60" />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* =========================================================================
          MODAL 1: "WRITE A NEW BOOK" CREATION WORKFLOW (2 PATHS)
         ========================================================================= */}
      {showWriteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAF0F2] text-[#641E35] flex items-center justify-center">
                  <Feather className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-[#3E101F]">
                    Write a New Book
                  </h3>
                  <p className="text-xs text-[#795D65]">
                    Start a fresh manuscript or import your existing EPUB
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWriteModal(false)}
                className="p-1.5 rounded-full hover:bg-[#FAF3EC] text-[#795D65] hover:text-[#3E101F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Path Selection Tabs */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#FAF3EC] border border-[#EAD7DC] gap-1">
              <button
                type="button"
                onClick={() => setWriteTab('scratch')}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  writeTab === 'scratch'
                    ? 'bg-[#FFFDFB] text-burgundy shadow-xs border border-[#EAD7DC]/60'
                    : 'text-[#795D65] hover:text-[#3E101F]'
                }`}
              >
                <PenTool className="w-3.5 h-3.5 text-burgundy" />
                <span>Start from Scratch</span>
              </button>

              <button
                type="button"
                onClick={() => setWriteTab('import_epub')}
                className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                  writeTab === 'import_epub'
                    ? 'bg-[#FFFDFB] text-burgundy shadow-xs border border-[#EAD7DC]/60'
                    : 'text-[#795D65] hover:text-[#3E101F]'
                }`}
              >
                <FileUp className="w-3.5 h-3.5 text-burgundy" />
                <span>Import Existing EPUB</span>
              </button>
            </div>

            {/* TAB 1: START FROM SCRATCH */}
            {writeTab === 'scratch' && (
              <form onSubmit={handleCreateScratch} className="space-y-4 text-xs">
                {scratchError && (
                  <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{scratchError}</span>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">
                    Book Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={scratchForm.title}
                    onChange={(e) => setScratchForm({ ...scratchForm, title: e.target.value })}
                    placeholder="e.g. Chronicles of the Amber Forest"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none focus:border-[#8B3552]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">Subtitle (Optional)</label>
                  <input
                    type="text"
                    value={scratchForm.subtitle}
                    onChange={(e) => setScratchForm({ ...scratchForm, subtitle: e.target.value })}
                    placeholder="e.g. Book I: The Awakening"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none focus:border-[#8B3552]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">
                    Synopsis / Description <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={scratchForm.description}
                    onChange={(e) => setScratchForm({ ...scratchForm, description: e.target.value })}
                    placeholder="Describe the setting, protagonist, and central premise of your novel..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none focus:border-[#8B3552] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold text-[#3E101F] mb-1">Genres</label>
                    <input
                      type="text"
                      value={scratchForm.genres}
                      onChange={(e) => setScratchForm({ ...scratchForm, genres: e.target.value })}
                      placeholder="Fantasy, Mystery"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3E101F] mb-1">Language</label>
                    <select
                      value={scratchForm.language}
                      onChange={(e) => setScratchForm({ ...scratchForm, language: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                    >
                      <option value="en">English (en)</option>
                      <option value="fr">French (fr)</option>
                      <option value="es">Spanish (es)</option>
                      <option value="de">German (de)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">Book Cover Image (Optional)</label>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="url"
                      value={scratchForm.coverImageUrl}
                      onChange={(e) => setScratchForm({ ...scratchForm, coverImageUrl: e.target.value })}
                      placeholder="https://... or upload a cover image"
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                    />
                    <label className="px-3.5 py-2.5 rounded-xl bg-[#FAF0F2] hover:bg-[#F3E2E6] text-burgundy text-xs font-semibold cursor-pointer border border-[#E8D0D8] inline-flex items-center gap-1.5 shrink-0 transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{scratchCoverUploading ? 'Uploading...' : 'Upload File'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleScratchCoverUpload}
                        disabled={scratchCoverUploading}
                      />
                    </label>
                  </div>
                  {scratchForm.coverImageUrl && (
                    <div className="mt-2.5 flex items-center gap-3 p-2 bg-[#FAF3EC] rounded-xl border border-[#EAD7DC]">
                      <img
                        src={scratchForm.coverImageUrl}
                        alt="Cover Preview"
                        className="w-12 h-16 object-cover rounded-lg border border-[#EAD7DC] shadow-xs"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs text-[#3E101F] truncate">Cover preview loaded</p>
                        <button
                          type="button"
                          onClick={() => setScratchForm({ ...scratchForm, coverImageUrl: '' })}
                          className="text-[11px] text-rose-600 hover:underline mt-0.5"
                        >
                          Remove Cover
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowWriteModal(false)}
                    className="flex-1 py-3 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={scratchSubmitting}
                    className="flex-1 clay-btn-primary py-3 rounded-xl text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <Feather className="w-4 h-4" />
                    <span>{scratchSubmitting ? 'Initializing...' : 'Open Writing Studio →'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: IMPORT EXISTING EPUB */}
            {writeTab === 'import_epub' && (
              <form onSubmit={handleImportEpub} className="space-y-4 text-xs">
                {importError && (
                  <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-[#FAF3EC]/60 border border-[#EAD7DC] space-y-2 text-[#795D65] leading-relaxed">
                  <div className="flex items-center gap-2 font-semibold text-[#3E101F]">
                    <Sparkles className="w-4 h-4 text-[#B38F4D]" />
                    <span>True In-Platform Chapter Import</span>
                  </div>
                  <p>
                    BookHive will extract the chapters, Table of Contents, and text from your EPUB archive so that every chapter becomes completely editable in the BookHive Writing Studio!
                  </p>
                </div>

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">
                    Select .epub File <span className="text-rose-500">*</span>
                  </label>
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#EAD7DC] hover:border-burgundy/50 bg-[#FAF3EC]/40 hover:bg-[#FAF3EC] rounded-2xl p-6 cursor-pointer transition-colors group">
                    <FileUp className="w-8 h-8 text-[#B38F4D] group-hover:scale-110 transition-transform mb-2" />
                    <span className="font-semibold text-xs text-[#3E101F]">
                      {selectedEpubFile ? selectedEpubFile.name : 'Click to select or drag & drop an .epub'}
                    </span>
                    <span className="text-[11px] text-[#A0888F] mt-1">
                      {selectedEpubFile ? `${(selectedEpubFile.size / 1024).toFixed(1)} KB` : 'Standard EPUB 2 or EPUB 3 archives up to 50MB'}
                    </span>
                    <input
                      type="file"
                      accept=".epub,application/epub+zip"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setSelectedEpubFile(file);
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">Title Override (Optional)</label>
                  <input
                    type="text"
                    value={importForm.title}
                    onChange={(e) => setImportForm({ ...importForm, title: e.target.value })}
                    placeholder="Leave blank to use title from EPUB metadata"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">Synopsis Override (Optional)</label>
                  <textarea
                    rows={2}
                    value={importForm.description}
                    onChange={(e) => setImportForm({ ...importForm, description: e.target.value })}
                    placeholder="Leave blank to use description from EPUB metadata"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none resize-none"
                  />
                </div>

                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowWriteModal(false)}
                    className="flex-1 py-3 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={importSubmitting || !selectedEpubFile}
                    className="flex-1 clay-btn-primary py-3 rounded-xl text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    <FileUp className="w-4 h-4" />
                    <span>{importSubmitting ? 'Extracting Chapters...' : 'Import & Open in Studio →'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: EDIT BOOK METADATA MODAL
         ========================================================================= */}
      {showEditModal && editingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FAF0F2] text-[#641E35] flex items-center justify-center">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-[#3E101F]">Edit Book Details</h3>
                  <p className="text-xs text-[#795D65]">Update title, cover, synopsis, and genres</p>
                </div>
              </div>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-1 rounded-lg text-[#795D65] hover:text-[#3E101F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Book Title *</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Subtitle</label>
                <input
                  type="text"
                  value={editForm.subtitle}
                  onChange={(e) => setEditForm({ ...editForm, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Synopsis / Description *</label>
                <textarea
                  rows={3}
                  required
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">Genres</label>
                  <input
                    type="text"
                    value={editForm.genres}
                    onChange={(e) => setEditForm({ ...editForm, genres: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#3E101F] mb-1">Language</label>
                  <input
                    type="text"
                    value={editForm.language}
                    onChange={(e) => setEditForm({ ...editForm, language: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Cover Image</label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={editForm.coverImageUrl}
                    onChange={(e) => setEditForm({ ...editForm, coverImageUrl: e.target.value })}
                    placeholder="https://... or upload below"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-[#FAF0F2] hover:bg-[#F3E2E6] text-burgundy text-xs font-semibold cursor-pointer border border-[#E8D0D8] inline-flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{coverUploading ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCoverUpload}
                      disabled={coverUploading}
                    />
                  </label>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-3 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="flex-1 clay-btn-primary py-3 rounded-xl text-xs font-semibold disabled:opacity-50"
                >
                  {editSubmitting ? 'Saving...' : 'Save Book Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: IN-APP READER PREVIEW MODAL
         ========================================================================= */}
      {previewModalBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-4xl bg-[#FFF8F0] rounded-3xl border border-[#EAD7DC] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
            {/* Preview Header */}
            <div className="h-14 bg-[#FFFDFB] border-b border-[#EAD7DC] px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FAF0F2] text-burgundy flex items-center justify-center">
                  <Eye className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#3E101F]">
                    Reader Preview: {previewModalBook.title}
                  </h3>
                  <p className="text-[11px] text-[#795D65]">
                    {previewChapters.length} chapters available in this manuscript
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewModalBook(null)}
                className="p-1.5 rounded-lg text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview Reading Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-12 flex justify-center custom-scrollbar">
              <div className="w-full max-w-2xl bg-[#FFFDFB] rounded-2xl p-8 sm:p-12 shadow-sm border border-[#EAD7DC]/60 space-y-6">
                <div className="text-center space-y-2 pb-6 border-b border-[#EAD7DC]/60">
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3E101F]">
                    {previewChapters[previewIndex]?.title || `Chapter ${previewIndex + 1}`}
                  </h2>
                  <p className="text-xs uppercase tracking-widest text-[#C28A94]">
                    {previewModalBook.title} · by {previewModalBook.authorName}
                  </p>
                </div>

                <div
                  className="font-serif text-[17px] sm:text-[18px] leading-[1.85] text-[#2D1A22] space-y-4"
                  dangerouslySetInnerHTML={{
                    __html:
                      previewChapters[previewIndex]?.content ||
                      '<p class="italic text-[#795D65]">This chapter has no content written yet.</p>',
                  }}
                />
              </div>
            </div>

            {/* Footer Navigation */}
            <div className="h-16 bg-[#FFFDFB] border-t border-[#EAD7DC] px-6 flex items-center justify-between shrink-0">
              <button
                onClick={() => setPreviewIndex((prev) => Math.max(0, prev - 1))}
                disabled={previewIndex === 0}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#EAD7DC] text-[#3E101F] hover:bg-[#FAF3EC] disabled:opacity-40 transition-colors"
              >
                ← Previous Chapter
              </button>

              <div className="text-xs text-[#795D65] font-medium">
                Chapter {previewIndex + 1} of {Math.max(1, previewChapters.length)}
              </div>

              <button
                onClick={() => setPreviewIndex((prev) => Math.min(previewChapters.length - 1, prev + 1))}
                disabled={previewIndex >= previewChapters.length - 1}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#EAD7DC] text-[#3E101F] hover:bg-[#FAF3EC] disabled:opacity-40 transition-colors"
              >
                Next Chapter →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: DELETE BOOK CONFIRMATION
         ========================================================================= */}
      {deleteConfirmBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-sm bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif font-bold text-lg text-[#3E101F]">Delete Manuscript?</h3>
              <p className="text-xs text-[#795D65] leading-relaxed">
                Are you sure you want to delete &ldquo;{deleteConfirmBook.title}&rdquo;? All chapters and manuscripts within it will be permanently removed.
              </p>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setDeleteConfirmBook(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteBook}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 5: EDIT AUTHOR PROFILE MODAL
         ========================================================================= */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-md bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-burgundy" />
                <h3 className="font-serif font-bold text-lg text-[#3E101F]">Edit Author Profile</h3>
              </div>
              <button onClick={() => setShowProfileModal(false)} className="p-1 rounded-lg text-[#795D65] hover:text-[#3E101F]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Author Name / Display Name</label>
                <input
                  type="text"
                  value={profileForm.displayName}
                  onChange={(e) => setProfileForm({ ...profileForm, displayName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Author Biography</label>
                <textarea
                  rows={3}
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#3E101F] mb-1">Avatar / Photo URL</label>
                <input
                  type="url"
                  value={profileForm.avatarUrl}
                  onChange={(e) => setProfileForm({ ...profileForm, avatarUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF3EC] border border-[#EAD7DC] text-[#3E101F] focus:outline-none"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 py-3 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileSubmitting}
                  className="flex-1 clay-btn-primary py-3 rounded-xl text-xs font-semibold disabled:opacity-50"
                >
                  {profileSubmitting ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 6: PUBLISHING GUIDELINES MODAL
         ========================================================================= */}
      {showGuidelinesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[85vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-burgundy" />
                <h3 className="font-serif font-bold text-lg text-[#3E101F]">Publishing Guidelines</h3>
              </div>
              <button onClick={() => setShowGuidelinesModal(false)} className="p-1 rounded-lg text-[#795D65] hover:text-[#3E101F]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-[#795D65] leading-relaxed">
              <div className="p-3.5 rounded-2xl bg-[#FAF3EC] border border-[#EAD7DC] space-y-1">
                <h4 className="font-semibold text-[#3E101F]">1. Original Authorship & Copyright</h4>
                <p>You must own or have legal rights to publish any original works or public domain translations submitted on BookHive.</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF3EC] border border-[#EAD7DC] space-y-1">
                <h4 className="font-semibold text-[#3E101F]">2. Manuscript Completeness</h4>
                <p>Before publishing to the community catalog, ensure your manuscript contains valid chapters and a synopsis so readers have a rich experience.</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF3EC] border border-[#EAD7DC] space-y-1">
                <h4 className="font-semibold text-[#3E101F]">3. Community Standards</h4>
                <p>All published content is moderated. Ensure respectful formatting and provide appropriate genre tagging for reader comfort.</p>
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setShowGuidelinesModal(false)}
                className="clay-btn-primary px-6 py-2.5 rounded-xl text-xs font-semibold"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
