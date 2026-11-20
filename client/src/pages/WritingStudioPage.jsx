import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import DOMPurify from 'dompurify';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Eye,
  Send,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit2,
  BookOpen,
  Feather,
  Maximize2,
  Minimize2,
  Sliders,
  X,
  FileText,
  Clock,
  Sparkles,
  Check,
  RotateCcw,
  RotateCw,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Quote,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Minus,
  Settings,
  Upload,
  Globe,
  Share2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchStudioBook,
  createStudioChapter,
  updateStudioChapter,
  deleteStudioChapter,
  reorderStudioChapters,
  publishStudioBook,
  unpublishStudioBook,
  uploadStudioCover,
  updateAuthorBook,
} from '../services/bookService';

export default function WritingStudioPage() {
  const { bookId, chapterId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Book & Chapters Data
  const [book, setBook] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [activeChapter, setActiveChapter] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Editor Content State
  const [chapterTitle, setChapterTitle] = useState('');
  const chapterTitleRef = useRef('');
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'unsaved' | 'error'
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [saveError, setSaveError] = useState('');
  const [editorWordCount, setEditorWordCount] = useState(0);
  const [editorCharCount, setEditorCharCount] = useState(0);

  // UI Modes
  const [focusMode, setFocusMode] = useState(false);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewChapterIndex, setPreviewChapterIndex] = useState(0);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [deleteConfirmChapter, setDeleteConfirmChapter] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Book Settings Form
  const [settingsForm, setSettingsForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    genres: '',
    language: 'en',
    coverImageUrl: '',
  });
  const [settingsSubmitting, setSettingsSubmitting] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  // Refs for Save Management
  const autoSaveTimerRef = useRef(null);
  const hasUnsavedChangesRef = useRef(false);
  const saveSequenceRef = useRef(0);
  const editorChapterIdRef = useRef(null);

  // Show Toast helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Word count & Char count helper
  const calculateCounts = useCallback((html) => {
    const plainText = (html || '').replace(/<[^>]*>/g, ' ').trim();
    const words = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
    const chars = plainText.length;
    setEditorWordCount(words);
    setEditorCharCount(chars);
  }, []);

  // Save Active Chapter to Backend
  const saveActiveChapterNow = useCallback(async () => {
    if (!activeChapter) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    const currentSeq = ++saveSequenceRef.current;
    setSaveStatus('saving');
    setSaveError('');

    const content = editorRefContent();
    const title = (chapterTitleRef.current || '').trim() || activeChapter.title;

    try {
      const res = await updateStudioChapter(activeChapter._id, {
        title,
        content,
      });

      if (currentSeq !== saveSequenceRef.current) {
        // Obsolete save response
        return;
      }

      if (res.success && res.chapter) {
        setSaveStatus('saved');
        setLastSavedTime(new Date());
        hasUnsavedChangesRef.current = false;

        // Update in local chapters list
        setChapters((prev) =>
          prev.map((c) => (c._id === res.chapter._id ? res.chapter : c))
        );
        setActiveChapter((prev) => (prev?._id === res.chapter._id ? res.chapter : prev));
      } else {
        setSaveStatus('error');
        setSaveError(res.error || 'Failed to save changes.');
      }
    } catch (err) {
      if (currentSeq === saveSequenceRef.current) {
        setSaveStatus('error');
        setSaveError('Network error while saving. Click to retry.');
      }
    }
  }, [activeChapter]);

  // TipTap Rich-Text Editor Instance
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'prose-manuscript focus:outline-none min-h-[500px] p-2 leading-relaxed',
        'data-placeholder': 'Start writing your novel here...',
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      calculateCounts(html);
      setSaveStatus('unsaved');
      hasUnsavedChangesRef.current = true;

      // Debounced Autosave (1.5 seconds)
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        saveActiveChapterNow();
      }, 1500);
    },
  });

  // Helper to extract content from editor instance
  const editorRefContent = () => {
    return editor ? editor.getHTML() : '';
  };

  // Sync editor content whenever activeChapter changes
  useEffect(() => {
    if (editor && activeChapter) {
      if (editorChapterIdRef.current !== activeChapter._id) {
        editorChapterIdRef.current = activeChapter._id;
        const initialContent = activeChapter.content || '<p></p>';
        editor.commands.setContent(initialContent, false);
        calculateCounts(initialContent);
        setSaveStatus('saved');
        hasUnsavedChangesRef.current = false;
      }
    }
  }, [editor, activeChapter, calculateCounts]);

  // Load Book & Chapters on mount or bookId change
  const loadManuscript = useCallback(
    async (selectChapId = null) => {
      if (!bookId) return;
      setLoading(true);
      setError(null);

      const res = await fetchStudioBook(bookId);
      if (res.success && res.book) {
        setBook(res.book);
        setSettingsForm({
          title: res.book.title || '',
          subtitle: res.book.subtitle || '',
          description: res.book.description || '',
          genres: Array.isArray(res.book.genres)
            ? res.book.genres.join(', ')
            : res.book.genres || '',
          language: res.book.language || 'en',
          coverImageUrl: res.book.coverImageUrl || '',
        });

        const chaps = res.chapters || [];
        setChapters(chaps);

        // Select targeted chapter or chapter 1
        let target = null;
        if (selectChapId) {
          target = chaps.find((c) => c._id === selectChapId);
        } else if (chapterId) {
          target = chaps.find((c) => c._id === chapterId);
        }
        if (!target && chaps.length > 0) {
          target = chaps[0];
        }

        if (target) {
          editorChapterIdRef.current = target._id;
          setActiveChapter(target);
          setChapterTitle(target.title || '');
          chapterTitleRef.current = target.title || '';
        }
      } else {
        setError(res.error || 'Failed to load book manuscript.');
      }
      setLoading(false);
    },
    [bookId, chapterId]
  );

  useEffect(() => {
    loadManuscript();
  }, [loadManuscript]);

  // Safe Chapter Selection (flushes unsaved changes first)
  const selectChapter = async (targetChapter) => {
    if (!targetChapter || targetChapter._id === activeChapter?._id) return;

    if (hasUnsavedChangesRef.current) {
      await saveActiveChapterNow();
    }

    editorChapterIdRef.current = targetChapter._id;
    setActiveChapter(targetChapter);
    setChapterTitle(targetChapter.title || '');
    chapterTitleRef.current = targetChapter.title || '';

    if (editor) {
      editor.commands.setContent(targetChapter.content || '<p></p>', false);
      calculateCounts(targetChapter.content || '');
    }
    setSaveStatus('saved');
    hasUnsavedChangesRef.current = false;
  };

  // Keyboard shortcut Ctrl+S / Cmd+S
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveActiveChapterNow();
        showToast('Manuscript saved!');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveActiveChapterNow]);

  // Browser beforeunload unsaved changes listener
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasUnsavedChangesRef.current) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes in your manuscript.';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Add Chapter
  const handleAddChapter = async () => {
    if (!book) return;
    if (hasUnsavedChangesRef.current) await saveActiveChapterNow();

    const nextNum = chapters.length + 1;
    const res = await createStudioChapter(book._id, {
      title: `Chapter ${nextNum}`,
      content: '<p></p>',
    });

    if (res.success && res.chapter) {
      const updated = [...chapters, res.chapter];
      setChapters(updated);
      await selectChapter(res.chapter);
      showToast(`Added Chapter ${nextNum}!`);
    } else {
      showToast(res.error || 'Failed to add chapter.');
    }
  };

  // Move Chapter Up
  const handleMoveChapterUp = async (index, e) => {
    e.stopPropagation();
    if (index === 0) return;
    const reordered = [...chapters];
    const temp = reordered[index - 1];
    reordered[index - 1] = reordered[index];
    reordered[index] = temp;

    // Update chapterNumbers
    reordered.forEach((c, idx) => {
      c.chapterNumber = idx + 1;
    });

    setChapters(reordered);
    const chapterIds = reordered.map((c) => c._id);
    await reorderStudioChapters(book._id, chapterIds);
  };

  // Move Chapter Down
  const handleMoveChapterDown = async (index, e) => {
    e.stopPropagation();
    if (index === chapters.length - 1) return;
    const reordered = [...chapters];
    const temp = reordered[index + 1];
    reordered[index + 1] = reordered[index];
    reordered[index] = temp;

    // Update chapterNumbers
    reordered.forEach((c, idx) => {
      c.chapterNumber = idx + 1;
    });

    setChapters(reordered);
    const chapterIds = reordered.map((c) => c._id);
    await reorderStudioChapters(book._id, chapterIds);
  };

  // Delete Chapter
  const confirmDeleteChapter = async () => {
    if (!deleteConfirmChapter) return;
    const chapToDelete = deleteConfirmChapter;
    setDeleteConfirmChapter(null);

    const res = await deleteStudioChapter(chapToDelete._id);
    if (res.success) {
      const remaining = res.remainingChapters || [];
      setChapters(remaining);

      // If active chapter was deleted, select another
      if (activeChapter?._id === chapToDelete._id) {
        if (remaining.length > 0) {
          await selectChapter(remaining[0]);
        } else {
          setActiveChapter(null);
          setChapterTitle('');
          chapterTitleRef.current = '';
          if (editor) editor.commands.setContent('', false);
        }
      }
      showToast('Chapter deleted.');
    } else {
      showToast(res.error || 'Failed to delete chapter.');
    }
  };

  // Book Settings Update
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!book) return;
    setSettingsSubmitting(true);

    const res = await updateAuthorBook(book._id, {
      title: settingsForm.title,
      subtitle: settingsForm.subtitle,
      description: settingsForm.description,
      genres: settingsForm.genres,
      language: settingsForm.language,
      coverImageUrl: settingsForm.coverImageUrl,
    });

    if (res.success && res.book) {
      setBook(res.book);
      setShowSettingsModal(false);
      showToast('Book details updated successfully!');
    } else {
      showToast(res.error || 'Failed to update book details.');
    }
    setSettingsSubmitting(false);
  };

  // Cover Image Upload Handler
  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCoverUploading(true);
    const res = await uploadStudioCover(file);
    if (res.success && res.coverUrl) {
      setSettingsForm((prev) => ({ ...prev, coverImageUrl: res.coverUrl }));
      showToast('Cover image uploaded!');
    } else {
      showToast(res.error || 'Failed to upload cover image.');
    }
    setCoverUploading(false);
  };

  // Publish / Unpublish Actions
  const handlePublishBook = async () => {
    if (hasUnsavedChangesRef.current) await saveActiveChapterNow();
    const res = await publishStudioBook(book._id);
    if (res.success && res.book) {
      setBook(res.book);
      setShowPublishModal(false);
      showToast(`"${res.book.title}" is now published and live in catalog!`);
    } else {
      showToast(res.error || 'Failed to publish manuscript.');
    }
  };

  const handleUnpublishBook = async () => {
    const res = await unpublishStudioBook(book._id);
    if (res.success && res.book) {
      setBook(res.book);
      setShowPublishModal(false);
      showToast(`"${res.book.title}" reverted to draft.`);
    } else {
      showToast(res.error || 'Failed to unpublish manuscript.');
    }
  };

  // Total Manuscript Statistics
  const totalManuscriptWords = useMemo(() => {
    return chapters.reduce((sum, c) => sum + (c.wordCount || 0), 0);
  }, [chapters]);

  // Publishing Checklist Checks
  const checklist = useMemo(() => {
    const hasTitle = Boolean(book?.title?.trim());
    const hasDescription = Boolean(book?.description && book.description.trim().length >= 10);
    const hasCover = Boolean(book?.coverImageUrl?.trim());
    const hasNonEmptyChapter = chapters.some((c) => (c.wordCount || 0) >= 5);
    const isReady = hasTitle && hasDescription && hasNonEmptyChapter;

    return {
      hasTitle,
      hasDescription,
      hasCover,
      hasNonEmptyChapter,
      isReady,
    };
  }, [book, chapters]);

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF3EC] flex flex-col items-center justify-center space-y-4 font-sans text-burgundy">
        <div className="w-12 h-12 border-3 border-pink-dusty border-t-burgundy rounded-full animate-spin" />
        <p className="font-serif italic text-sm text-[#795D65]">Opening BookHive Writing Studio...</p>
      </div>
    );
  }

  // Error State
  if (error || !book) {
    return (
      <div className="min-h-screen bg-[#FAF3EC] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-[#FFFDFB] rounded-3xl p-8 shadow-clay-card border border-[#EAD7DC] text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FAF0F2] text-rose-700 flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#3E101F]">Manuscript Not Found</h2>
          <p className="text-sm text-[#795D65] leading-relaxed">
            {error || 'Unable to open this writing project. It may have been deleted or belong to another author.'}
          </p>
          <Link
            to="/studio"
            className="clay-btn-primary py-3 px-6 rounded-xl text-sm font-semibold inline-block"
          >
            ← Back to Author Studio
          </Link>
        </div>
      </div>
    );
  }

  const currentPreviewChap = chapters[previewChapterIndex] || activeChapter;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF3EC] text-mainText font-sans selection:bg-pink-dusty/40 selection:text-burgundy-dark">
      {/* =========================================================================
          1. TOP NAVIGATION / STATUS BAR
         ========================================================================= */}
      <header className="h-16 bg-[#FFFDFB] border-b border-[#EAD7DC] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-40 shadow-xs">
        {/* Left: Back & Book Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/studio"
            onClick={(e) => {
              if (hasUnsavedChangesRef.current) {
                if (!window.confirm('You have unsaved changes. Leave anyway?')) {
                  e.preventDefault();
                }
              }
            }}
            className="p-2 rounded-xl text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC] border border-transparent hover:border-[#EAD7DC] transition-colors shrink-0"
            title="Back to Author Studio"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="h-5 w-px bg-[#EAD7DC] hidden sm:block" />

          {/* Book Title & Chapter Info */}
          <div className="min-w-0 flex items-center gap-2">
            <button
              onClick={() => setShowSettingsModal(true)}
              className="text-left group flex items-center gap-2 min-w-0"
              title="Edit book details"
            >
              <span className="font-serif font-bold text-sm sm:text-base text-[#3E101F] truncate group-hover:text-burgundy transition-colors">
                {book.title}
              </span>
              <Edit2 className="w-3.5 h-3.5 text-[#A0888F] group-hover:text-burgundy shrink-0 transition-colors" />
            </button>

            <span className="text-xs text-[#A0888F] hidden md:inline">/</span>

            <span className="text-xs text-[#795D65] truncate hidden md:inline font-medium">
              {activeChapter?.title || 'Chapter'}
            </span>
          </div>
        </div>

        {/* Center: Autosave Status Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          {saveStatus === 'saving' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs animate-pulse">
              <div className="w-2.5 h-2.5 rounded-full border-2 border-amber-600 border-t-transparent animate-spin" />
              <span>Saving...</span>
            </span>
          )}

          {saveStatus === 'saved' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Saved</span>
            </span>
          )}

          {saveStatus === 'unsaved' && (
            <button
              onClick={saveActiveChapterNow}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs hover:bg-rose-100 transition-colors"
              title="Click to save now"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>Unsaved changes</span>
            </button>
          )}

          {saveStatus === 'error' && (
            <button
              onClick={saveActiveChapterNow}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs"
              title={saveError || 'Error saving. Click to retry.'}
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-700" />
              <span>Save error (Retry)</span>
            </button>
          )}
        </div>

        {/* Right: Actions (Save, Preview, Publish, Focus Mode) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Manual Save Button */}
          <button
            onClick={() => {
              saveActiveChapterNow();
              showToast('Manuscript saved!');
            }}
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-semibold text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC] border border-[#EAD7DC] transition-colors inline-flex items-center gap-1.5"
            title="Save (Ctrl+S)"
          >
            <Save className="w-4 h-4 text-burgundy" />
            <span className="hidden sm:inline">Save</span>
          </button>

          {/* Book Preview Button */}
          <button
            onClick={async () => {
              if (hasUnsavedChangesRef.current) await saveActiveChapterNow();
              const idx = chapters.findIndex((c) => c._id === activeChapter?._id);
              setPreviewChapterIndex(idx >= 0 ? idx : 0);
              setShowPreviewModal(true);
            }}
            className="p-2 sm:px-3.5 sm:py-2 rounded-xl text-xs font-semibold text-[#641E35] bg-[#FAF0F2] hover:bg-[#F3E2E6] border border-[#E8D0D8] transition-colors inline-flex items-center gap-1.5 shadow-2xs"
            title="Preview Book in Reader format"
          >
            <Eye className="w-4 h-4 text-burgundy" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          {/* Publish Controls */}
          <button
            onClick={() => setShowPublishModal(true)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-transform hover:scale-102 ${
              book.status === 'published'
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                : 'clay-btn-primary'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {book.status === 'published' ? 'Published' : 'Publish'}
            </span>
          </button>

          {/* Focus Mode Toggle */}
          <button
            onClick={() => setFocusMode(!focusMode)}
            className={`p-2 rounded-xl border border-[#EAD7DC] transition-colors hidden sm:block ${
              focusMode
                ? 'bg-[#641E35] text-white'
                : 'text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC]'
            }`}
            title={focusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
          >
            {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* =========================================================================
          2. WORKSPACE BODY: THREE-COLUMN NOVEL WRITING LAYOUT
         ========================================================================= */}
      <div className="flex-1 flex overflow-hidden">
        {/* =======================================================================
            LEFT COLUMN: MANUSCRIPT OUTLINE / CHAPTER LIST
           ======================================================================= */}
        {showLeftSidebar && !focusMode && (
          <aside className="w-72 bg-[#FFFDFB] border-r border-[#EAD7DC] flex flex-col shrink-0 overflow-hidden shadow-xs">
            {/* Outline Header */}
            <div className="p-4 pb-3 border-b border-[#EAD7DC]/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#FAF0F2] text-burgundy flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-xs uppercase tracking-wider text-[#3E101F]">
                    Manuscript Outline
                  </h3>
                  <p className="text-[11px] text-[#795D65]">
                    {chapters.length} chapter{chapters.length === 1 ? '' : 's'} · {totalManuscriptWords.toLocaleString()} words
                  </p>
                </div>
              </div>

              {/* Add Chapter Button */}
              <button
                onClick={handleAddChapter}
                className="p-1.5 rounded-lg bg-pink-blush/40 hover:bg-pink-blush text-burgundy border border-pink-dusty/40 transition-colors"
                title="Add New Chapter"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Chapter Outline List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
              {chapters.map((ch, idx) => {
                const isActive = activeChapter?._id === ch._id;
                return (
                  <div
                    key={ch._id}
                    onClick={() => selectChapter(ch)}
                    className={`group relative p-3 rounded-2xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                      isActive
                        ? 'bg-[#641E35] text-[#FFF8F0] border-[#7D2946] shadow-sm'
                        : 'bg-[#FFFDFB] hover:bg-[#FAF3EC] text-[#3E101F] border-[#EAD7DC]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          isActive ? 'text-[#D9A0AD]' : 'text-[#795D65]'
                        }`}
                      >
                        Chapter {ch.chapterNumber || idx + 1}
                      </span>

                      {/* Reorder & Action Controls */}
                      <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                        {idx > 0 && (
                          <button
                            onClick={(e) => handleMoveChapterUp(idx, e)}
                            className={`p-1 rounded hover:bg-black/10 transition-colors ${
                              isActive ? 'text-white' : 'text-[#795D65]'
                            }`}
                            title="Move Chapter Up"
                          >
                            <ChevronUp className="w-3 h-3" />
                          </button>
                        )}
                        {idx < chapters.length - 1 && (
                          <button
                            onClick={(e) => handleMoveChapterDown(idx, e)}
                            className={`p-1 rounded hover:bg-black/10 transition-colors ${
                              isActive ? 'text-white' : 'text-[#795D65]'
                            }`}
                            title="Move Chapter Down"
                          >
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        )}
                        {chapters.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteConfirmChapter(ch);
                            }}
                            className="p-1 rounded hover:bg-rose-500/20 text-rose-400 hover:text-rose-600 transition-colors"
                            title="Delete Chapter"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p
                      className={`font-serif text-sm font-semibold truncate ${
                        isActive ? 'text-white' : 'text-[#3E101F]'
                      }`}
                    >
                      {ch.title || `Chapter ${idx + 1}`}
                    </p>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className={isActive ? 'text-[#EAD7DC]' : 'text-[#A0888F]'}>
                        {(ch.wordCount || 0).toLocaleString()} words
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          ch.status === 'published'
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : isActive
                            ? 'bg-black/20 text-[#FAF3EC]'
                            : 'bg-stone-100 text-[#795D65]'
                        }`}
                      >
                        {ch.status === 'published' ? 'Live' : 'Draft'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Outline Bottom Stats */}
            <div className="p-3 border-t border-[#EAD7DC]/60 bg-[#FAF3EC]/40 text-xs text-[#795D65] space-y-1">
              <div className="flex justify-between">
                <span>Reading Time</span>
                <span className="font-semibold text-[#3E101F]">
                  ~{Math.max(1, Math.round(totalManuscriptWords / 225))} min
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Words</span>
                <span className="font-semibold text-[#3E101F]">{totalManuscriptWords.toLocaleString()}</span>
              </div>
            </div>
          </aside>
        )}

        {/* =======================================================================
            CENTER COLUMN: NOVEL WRITING WORD PROCESSOR
           ======================================================================= */}
        <main className="flex-1 flex flex-col bg-[#FAF3EC] overflow-y-auto relative custom-scrollbar">
          {/* FORMATTING TOOLBAR */}
          <div className="sticky top-0 z-30 bg-[#FFFDFB] border-b border-[#EAD7DC] px-4 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-1 flex-wrap">
              {/* Text Style: Paragraph & Headings */}
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().setParagraph().run()}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  editor?.isActive('paragraph')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Normal Paragraph"
              >
                Paragraph
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                className={`px-2 py-1 rounded-lg text-xs font-bold font-serif transition-colors ${
                  editor?.isActive('heading', { level: 1 })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Heading 1"
              >
                H1
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
                className={`px-2 py-1 rounded-lg text-xs font-bold font-serif transition-colors ${
                  editor?.isActive('heading', { level: 2 })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Heading 2"
              >
                H2
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
                className={`px-2 py-1 rounded-lg text-xs font-bold font-serif transition-colors ${
                  editor?.isActive('heading', { level: 3 })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Heading 3"
              >
                H3
              </button>

              <div className="h-4 w-px bg-[#EAD7DC] mx-1" />

              {/* Bold, Italic, Underline, Strikethrough */}
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleBold().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('bold')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Bold (Ctrl+B)"
              >
                <Bold className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('italic')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Italic (Ctrl+I)"
              >
                <Italic className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleUnderline().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('underline')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Underline (Ctrl+U)"
              >
                <UnderlineIcon className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleStrike().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('strike')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Strikethrough"
              >
                <Strikethrough className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-[#EAD7DC] mx-1" />

              {/* Blockquote & Scene Divider */}
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('blockquote')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Blockquote"
              >
                <Quote className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().setHorizontalRule().run()}
                className="p-1.5 rounded-lg text-[#3E101F] hover:bg-[#FAF3EC] transition-colors"
                title="Scene Divider (Horizontal Rule)"
              >
                <Minus className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-[#EAD7DC] mx-1" />

              {/* Lists */}
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('bulletList')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Bullet List"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive('orderedList')
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Numbered List"
              >
                <ListOrdered className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-[#EAD7DC] mx-1" />

              {/* Alignment */}
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().setTextAlign('left').run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive({ textAlign: 'left' })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Align Left"
              >
                <AlignLeft className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().setTextAlign('center').run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive({ textAlign: 'center' })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Align Center"
              >
                <AlignCenter className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().setTextAlign('right').run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive({ textAlign: 'right' })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Align Right"
              >
                <AlignRight className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
                className={`p-1.5 rounded-lg transition-colors ${
                  editor?.isActive({ textAlign: 'justify' })
                    ? 'bg-[#641E35] text-white shadow-2xs'
                    : 'text-[#3E101F] hover:bg-[#FAF3EC]'
                }`}
                title="Justify Text"
              >
                <AlignJustify className="w-4 h-4" />
              </button>

              <div className="h-4 w-px bg-[#EAD7DC] mx-1" />

              {/* Undo / Redo */}
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().undo().run()}
                disabled={!editor?.can().undo()}
                className="p-1.5 rounded-lg text-[#3E101F] hover:bg-[#FAF3EC] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                title="Undo (Ctrl+Z)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor?.chain().focus().redo().run()}
                disabled={!editor?.can().redo()}
                className="p-1.5 rounded-lg text-[#3E101F] hover:bg-[#FAF3EC] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                title="Redo (Ctrl+Y)"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            {/* Sidebar Toggles */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowLeftSidebar(!showLeftSidebar)}
                className={`p-1.5 rounded-lg text-xs font-medium border border-[#EAD7DC] transition-colors ${
                  showLeftSidebar ? 'bg-[#FAF3EC] text-burgundy' : 'text-[#795D65]'
                }`}
                title="Toggle Outline Sidebar"
              >
                <BookOpen className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowRightSidebar(!showRightSidebar)}
                className={`p-1.5 rounded-lg text-xs font-medium border border-[#EAD7DC] transition-colors ${
                  showRightSidebar ? 'bg-[#FAF3EC] text-burgundy' : 'text-[#795D65]'
                }`}
                title="Toggle Inspector Sidebar"
              >
                <Sliders className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* WRITING PARCHMENT SHEET */}
          <div className="p-4 sm:p-8 lg:p-12 flex justify-center flex-1">
            <div className="w-full max-w-3xl bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-clay-card p-8 sm:p-14 flex flex-col space-y-6 min-h-[700px] relative">
              {/* Chapter Title Input */}
              <input
                id="chapter-title-input"
                type="text"
                value={chapterTitle}
                onChange={(e) => {
                  setChapterTitle(e.target.value);
                  chapterTitleRef.current = e.target.value;
                  setSaveStatus('unsaved');
                  hasUnsavedChangesRef.current = true;
                  if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
                  autoSaveTimerRef.current = setTimeout(saveActiveChapterNow, 1500);
                }}
                onBlur={saveActiveChapterNow}
                placeholder="Enter Chapter Title..."
                className="font-serif text-3xl sm:text-4xl font-bold text-[#3E101F] placeholder:text-[#C28A94]/60 bg-transparent border-b border-[#EAD7DC]/60 pb-3 focus:outline-none focus:border-[#8B3552] transition-colors"
              />

              {/* TipTap Rich-Text Editing Canvas */}
              <div id="manuscript-editor" className="flex-1">
                <EditorContent editor={editor} />
              </div>

              {/* Live Word Counter Footer */}
              <div className="pt-6 border-t border-[#EAD7DC]/60 flex items-center justify-between text-xs text-[#795D65]">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-[#3E101F]">
                    ✍️ {editorWordCount.toLocaleString()} words
                  </span>
                  <span>·</span>
                  <span>{editorCharCount.toLocaleString()} characters</span>
                  <span>·</span>
                  <span>~{Math.max(1, Math.round(editorWordCount / 225))} min read</span>
                </div>

                {lastSavedTime && (
                  <span className="text-[11px] text-[#A0888F]">
                    Saved at {lastSavedTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </main>

        {/* =======================================================================
            RIGHT COLUMN: BOOK INSPECTOR & PUBLISHING READINESS
           ======================================================================= */}
        {showRightSidebar && !focusMode && (
          <aside className="w-80 bg-[#FFFDFB] border-l border-[#EAD7DC] flex flex-col shrink-0 overflow-y-auto p-5 space-y-6 shadow-xs custom-scrollbar">
            {/* Book Overview Card */}
            <div className="p-4 rounded-2xl bg-[#FAF3EC]/60 border border-[#EAD7DC] space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-16 h-22 rounded-xl overflow-hidden bg-[#FAF0F2] border border-[#EAD7DC] shrink-0 shadow-xs flex items-center justify-center">
                  {book.coverImageUrl ? (
                    <img
                      src={book.coverImageUrl}
                      alt={book.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <BookOpen className="w-6 h-6 text-[#641E35]" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <p className="font-serif font-bold text-sm text-[#3E101F] leading-tight line-clamp-2">
                    {book.title}
                  </p>
                  <p className="text-xs text-[#795D65] truncate">
                    by {book.authorName}
                  </p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      book.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {book.status === 'published' ? 'Published' : 'Draft'}
                  </span>
                </div>
              </div>

              {book.description && (
                <p className="text-xs text-[#795D65] line-clamp-3 leading-relaxed italic">
                  "{book.description}"
                </p>
              )}

              <button
                onClick={() => setShowSettingsModal(true)}
                className="w-full py-2 px-3 rounded-xl border border-[#EAD7DC] bg-[#FFFDFB] hover:bg-[#FAF3EC] text-xs font-semibold text-[#3E101F] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-burgundy" />
                <span>Edit Book Details</span>
              </button>
            </div>

            {/* Active Chapter Details */}
            <div className="p-4 rounded-2xl bg-[#FFFDFB] border border-[#EAD7DC] space-y-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-burgundy" />
                <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-[#3E101F]">
                  Current Chapter
                </h4>
              </div>

              <div className="space-y-1.5 text-xs text-[#795D65]">
                <div className="flex justify-between">
                  <span>Number</span>
                  <span className="font-semibold text-[#3E101F]">
                    {activeChapter?.chapterNumber || 1} of {chapters.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Words</span>
                  <span className="font-semibold text-[#3E101F]">
                    {editorWordCount.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Reading Time</span>
                  <span className="font-semibold text-[#3E101F]">
                    ~{Math.max(1, Math.round(editorWordCount / 225))} min
                  </span>
                </div>
              </div>
            </div>

            {/* Publishing Readiness Checklist */}
            <div className="p-4 rounded-2xl bg-[#FAF0F2]/50 border border-[#E8D0D8] space-y-3.5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#B38F4D]" />
                <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-[#3E101F]">
                  Publishing Checklist
                </h4>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  {checklist.hasTitle ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span className={checklist.hasTitle ? 'text-[#3E101F]' : 'text-rose-700'}>
                    Book Title provided
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {checklist.hasDescription ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span className={checklist.hasDescription ? 'text-[#3E101F]' : 'text-rose-700'}>
                    Synopsis / Description (10+ chars)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {checklist.hasCover ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className={checklist.hasCover ? 'text-[#3E101F]' : 'text-amber-800'}>
                    Book Cover image
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {checklist.hasNonEmptyChapter ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                  <span className={checklist.hasNonEmptyChapter ? 'text-[#3E101F]' : 'text-rose-700'}>
                    At least one non-empty chapter
                  </span>
                </div>
              </div>

              <button
                onClick={() => setShowPublishModal(true)}
                className="w-full clay-btn-primary py-2.5 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {book.status === 'published' ? 'Manage Publication' : 'Ready to Publish'}
                </span>
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* =========================================================================
          MODAL 1: FULL-SCREEN SANCTUARY READER PREVIEW
         ========================================================================= */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-[#240C15]/95 backdrop-blur-md flex flex-col text-mainText animate-in fade-in duration-200">
          {/* Top Sanctuary Bar */}
          <header className="h-16 px-4 sm:px-6 bg-[#FAF3EC] border-b border-[#EAD7DC] flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-3.5 py-1.5 rounded-xl bg-[#FFFDFB] hover:bg-white border border-[#EAD7DC] text-xs font-semibold text-burgundy inline-flex items-center gap-1.5 transition-colors shadow-2xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Editor</span>
              </button>

              <span className="text-xs text-[#A0888F] hidden sm:inline">|</span>

              <div className="hidden sm:block">
                <h2 className="font-serif font-bold text-sm text-[#3E101F] truncate max-w-xs md:max-w-md">
                  {book.title}
                </h2>
                <p className="text-[11px] text-[#795D65]">by {book.authorName}</p>
              </div>
            </div>

            {/* Middle: Preview Mode Indicator */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF0F2] border border-[#E8D0D8] text-xs font-semibold text-burgundy shadow-2xs">
              <Eye className="w-3.5 h-3.5 text-burgundy" />
              <span>Reader Preview Mode</span>
            </div>

            {/* Right: Chapter Nav & Exit */}
            <div className="flex items-center gap-2">
              <button
                disabled={previewChapterIndex <= 0}
                onClick={() => setPreviewChapterIndex((i) => Math.max(0, i - 1))}
                className="px-3 py-1.5 rounded-xl border border-[#EAD7DC] bg-[#FFFDFB] hover:bg-white text-xs font-semibold text-[#3E101F] disabled:opacity-30 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors"
                title="Previous Chapter"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              <span className="text-xs font-medium text-[#795D65] px-1 whitespace-nowrap">
                {previewChapterIndex + 1} / {chapters.length}
              </span>

              <button
                disabled={previewChapterIndex >= chapters.length - 1}
                onClick={() => setPreviewChapterIndex((i) => Math.min(chapters.length - 1, i + 1))}
                className="px-3 py-1.5 rounded-xl border border-[#EAD7DC] bg-[#FFFDFB] hover:bg-white text-xs font-semibold text-[#3E101F] disabled:opacity-30 disabled:pointer-events-none inline-flex items-center gap-1 transition-colors"
                title="Next Chapter"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-2 rounded-xl text-[#795D65] hover:text-[#3E101F] hover:bg-[#FAF3EC] transition-colors ml-2"
                title="Exit Preview (Esc)"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          {/* Central Book Presentation Stage */}
          <div className="flex-1 flex overflow-hidden">
            {/* Table of Contents Side Drawer */}
            <aside className="w-72 bg-[#FFFDFB] border-r border-[#EAD7DC] hidden lg:flex flex-col shrink-0 p-4 overflow-y-auto custom-scrollbar">
              <div className="pb-3 border-b border-[#EAD7DC]/60 flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-burgundy" />
                  <h3 className="font-serif font-bold text-xs uppercase tracking-wider text-[#3E101F]">
                    Table of Contents
                  </h3>
                </div>
                <span className="text-[11px] text-[#795D65]">{chapters.length} chapters</span>
              </div>

              <div className="space-y-1.5">
                {chapters.map((ch, idx) => (
                  <button
                    key={ch._id}
                    onClick={() => setPreviewChapterIndex(idx)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all flex flex-col gap-1 ${
                      idx === previewChapterIndex
                        ? 'bg-[#641E35] text-white border-[#7D2946] shadow-sm'
                        : 'bg-[#FFFDFB] hover:bg-[#FAF3EC] text-[#3E101F] border-[#EAD7DC]/60'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        idx === previewChapterIndex ? 'text-[#D9A0AD]' : 'text-[#795D65]'
                      }`}
                    >
                      Chapter {ch.chapterNumber || idx + 1}
                    </span>
                    <p className="font-serif text-xs font-semibold truncate">
                      {ch.title || `Chapter ${idx + 1}`}
                    </p>
                    <span
                      className={`text-[10px] ${
                        idx === previewChapterIndex ? 'text-white/80' : 'text-[#A0888F]'
                      }`}
                    >
                      {(ch.wordCount || 0).toLocaleString()} words
                    </span>
                  </button>
                ))}
              </div>
            </aside>

            {/* Main Book Page Canvas */}
            <main className="flex-1 overflow-y-auto bg-[#FAF3EC] p-4 sm:p-8 lg:p-12 flex justify-center custom-scrollbar">
              <div className="max-w-3xl w-full bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-clay-card p-8 sm:p-14 lg:p-16 my-auto flex flex-col space-y-6 min-h-[750px]">
                {/* Chapter Heading Flourish */}
                <div className="text-center pb-6 border-b border-[#EAD7DC]/60 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#8B3552]">
                    ❧ Chapter {currentPreviewChap?.chapterNumber || previewChapterIndex + 1} ❧
                  </span>
                  <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#3E101F] leading-tight">
                    {currentPreviewChap?.title || `Chapter ${previewChapterIndex + 1}`}
                  </h1>
                  <p className="font-serif italic text-xs text-[#795D65]">
                    {book.title} · by {book.authorName}
                  </p>
                </div>

                {/* Rendered Chapter Content */}
                <div
                  className="prose-manuscript flex-1"
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(
                      currentPreviewChap?.content ||
                        '<p className="italic text-gray-400">This chapter has no content written yet.</p>'
                    ),
                  }}
                />

                {/* Bottom Page Navigation Flourish */}
                <div className="pt-8 border-t border-[#EAD7DC]/60 flex items-center justify-between text-xs text-[#795D65]">
                  <button
                    disabled={previewChapterIndex <= 0}
                    onClick={() => setPreviewChapterIndex((i) => Math.max(0, i - 1))}
                    className="hover:text-burgundy font-medium disabled:opacity-20 disabled:pointer-events-none"
                  >
                    ← Previous Chapter
                  </button>

                  <span className="font-serif italic text-[11px] text-[#A0888F]">
                    Chapter {previewChapterIndex + 1} of {chapters.length} ·{' '}
                    {(currentPreviewChap?.wordCount || 0).toLocaleString()} words
                  </span>

                  <button
                    disabled={previewChapterIndex >= chapters.length - 1}
                    onClick={() => setPreviewChapterIndex((i) => Math.min(chapters.length - 1, i + 1))}
                    className="hover:text-burgundy font-medium disabled:opacity-20 disabled:pointer-events-none"
                  >
                    Next Chapter →
                  </button>
                </div>
              </div>
            </main>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: PUBLISHING CHECKLIST MODAL
         ========================================================================= */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-lg bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAF0F2] text-burgundy flex items-center justify-center">
                  <Send className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-[#3E101F]">
                    {book.status === 'published' ? 'Manage Publication' : 'Publish Manuscript'}
                  </h3>
                  <p className="text-xs text-[#795D65]">Verify readiness and release to BookHive</p>
                </div>
              </div>

              <button
                onClick={() => setShowPublishModal(false)}
                className="p-1 rounded-lg text-[#795D65] hover:text-[#3E101F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Checklist details */}
            <div className="p-4 rounded-2xl bg-[#FAF3EC]/60 border border-[#EAD7DC] space-y-2.5 text-xs">
              <p className="font-semibold text-[#3E101F]">Validation Checklist:</p>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>
                  Title: <strong>{book.title}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                {checklist.hasDescription ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                )}
                <span>Synopsis provided</span>
              </div>
              <div className="flex items-center gap-2">
                {checklist.hasCover ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Cover image uploaded</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-amber-800">
                      No cover image (default literary edition cover will be applied)
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {checklist.hasNonEmptyChapter ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                )}
                <span>At least one chapter written ({totalManuscriptWords} words)</span>
              </div>
            </div>

            {book.status === 'published' ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200">
                  This book is currently <strong>Live & Published</strong> in the BookHive catalog. Readers can discover and read it.
                </div>
                <div className="flex gap-3">
                  <Link
                    to={`/read/${book._id}`}
                    target="_blank"
                    className="flex-1 py-3 px-4 rounded-xl text-xs font-semibold text-center border border-[#EAD7DC] text-[#3E101F] hover:bg-[#FAF3EC]"
                  >
                    Open in Reader ↗
                  </Link>
                  <button
                    onClick={handleUnpublishBook}
                    className="flex-1 py-3 px-4 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200"
                  >
                    Revert to Draft
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-[#795D65] leading-relaxed">
                  Publishing will package your manuscript chapters into an EPUB, update the catalog, and make the book instantly available for readers on BookHive.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowPublishModal(false)}
                    className="flex-1 py-3 px-4 rounded-xl text-xs font-semibold border border-[#EAD7DC] text-[#795D65] hover:bg-[#FAF3EC]"
                  >
                    Keep as Draft
                  </button>
                  <button
                    onClick={handlePublishBook}
                    disabled={!checklist.isReady}
                    className="flex-1 clay-btn-primary py-3 px-4 rounded-xl text-xs font-semibold disabled:opacity-40"
                  >
                    Confirm & Publish Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: BOOK SETTINGS / METADATA MODAL
         ========================================================================= */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-xl bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAD7DC]/60">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#FAF0F2] text-burgundy flex items-center justify-center">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-lg text-[#3E101F]">Edit Book Details</h3>
                  <p className="text-xs text-[#795D65]">Update title, cover, synopsis, and genres</p>
                </div>
              </div>

              <button
                onClick={() => setShowSettingsModal(false)}
                className="p-1 rounded-lg text-[#795D65] hover:text-[#3E101F]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#3E101F] mb-1">
                  Book Title *
                </label>
                <input
                  type="text"
                  required
                  value={settingsForm.title}
                  onChange={(e) => setSettingsForm({ ...settingsForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD7DC] text-xs sm:text-sm text-[#3E101F] focus:outline-none focus:ring-2 focus:ring-[#8B3552]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E101F] mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={settingsForm.subtitle}
                  onChange={(e) => setSettingsForm({ ...settingsForm, subtitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD7DC] text-xs sm:text-sm text-[#3E101F] focus:outline-none focus:ring-2 focus:ring-[#8B3552]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E101F] mb-1">
                  Synopsis / Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={settingsForm.description}
                  onChange={(e) => setSettingsForm({ ...settingsForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD7DC] text-xs sm:text-sm text-[#3E101F] focus:outline-none focus:ring-2 focus:ring-[#8B3552]/30 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3E101F] mb-1">
                    Genres (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.genres}
                    onChange={(e) => setSettingsForm({ ...settingsForm, genres: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD7DC] text-xs sm:text-sm text-[#3E101F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3E101F] mb-1">
                    Language
                  </label>
                  <input
                    type="text"
                    value={settingsForm.language}
                    onChange={(e) => setSettingsForm({ ...settingsForm, language: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#EAD7DC] text-xs sm:text-sm text-[#3E101F] focus:outline-none"
                  />
                </div>
              </div>

              {/* Cover Upload or URL */}
              <div>
                <label className="block text-xs font-semibold text-[#3E101F] mb-1">
                  Cover Image
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={settingsForm.coverImageUrl}
                    onChange={(e) => setSettingsForm({ ...settingsForm, coverImageUrl: e.target.value })}
                    placeholder="https://... or upload below"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#EAD7DC] text-xs text-[#3E101F] focus:outline-none"
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-[#FAF0F2] hover:bg-[#F3E2E6] text-burgundy text-xs font-semibold cursor-pointer border border-[#E8D0D8] inline-flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{coverUploading ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleCoverUpload}
                      disabled={coverUploading}
                    />
                  </label>
                </div>
                {settingsForm.coverImageUrl && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={settingsForm.coverImageUrl}
                      alt="Cover Preview"
                      className="w-12 h-16 object-cover rounded-lg border border-[#EAD7DC]"
                    />
                    <span className="text-[11px] text-[#795D65]">Cover preview loaded</span>
                  </div>
                )}
              </div>

              <div className="pt-3 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="flex-1 py-3 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={settingsSubmitting}
                  className="flex-1 clay-btn-primary py-3 rounded-xl text-xs font-semibold disabled:opacity-50"
                >
                  {settingsSubmitting ? 'Saving...' : 'Save Book Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: DELETE CHAPTER CONFIRMATION MODAL
         ========================================================================= */}
      {deleteConfirmChapter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="relative w-full max-w-sm bg-[#FFFDFB] rounded-3xl border border-[#EAD7DC] shadow-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="font-serif font-bold text-lg text-[#3E101F]">
              Delete "{deleteConfirmChapter.title}"?
            </h3>

            <p className="text-xs text-[#795D65] leading-relaxed">
              Are you sure you want to delete this chapter? This action cannot be undone and will re-number remaining chapters.
            </p>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setDeleteConfirmChapter(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#EAD7DC] text-xs font-semibold text-[#795D65] hover:bg-[#FAF3EC]"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteChapter}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs"
              >
                Delete Chapter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TOAST NOTIFICATION
         ========================================================================= */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#2D0A16] text-[#FFF8F0] px-4 py-3 rounded-2xl shadow-xl border border-[#52182B] text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-bottom-3 duration-200">
          <Sparkles className="w-4 h-4 text-[#D9A0AD]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
