import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import ePub from 'epubjs';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Minus,
  Plus,
  BookOpen,
  AlertCircle,
  Bookmark,
  Sparkles,
  Sun,
  Moon,
  Coffee,
  CheckCircle2,
  RotateCcw,
  FileText,
  Columns2,
  LayoutGrid,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Search,
  Settings,
  Check,
  AlignLeft,
  AlignCenter,
  AlignJustify,
  Loader2,
} from 'lucide-react';
import sanctuaryBg from '../assets/reader-sanctuary-bg.jpg';
import {
  fetchBookById,
  getBookEpubUrl,
  fetchBookProgress,
  saveBookProgress,
} from '../services/bookService';
import { useAuth } from '../context/AuthContext';

export default function ReaderPage() {
  const { id } = useParams();
  const { user } = useAuth();

  // Book & Reader State
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryTrigger, setRetryTrigger] = useState(0);
  const [toc, setToc] = useState([]);

  // Panels State (Left Contents & Right Appearance Settings)
  const [isTocOpen, setIsTocOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  // Search & Bookmark State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchExecuted, setSearchExecuted] = useState(false);
  const searchTimeoutRef = useRef(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // Typography & Styling Controls
  const [fontSize, setFontSize] = useState(() => {
    return parseInt(localStorage.getItem('bookhive_reader_fontsize'), 10) || 18;
  });
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('bookhive_reader_theme') || 'cream';
  });
  const [fontFamily, setFontFamily] = useState(() => {
    return localStorage.getItem('bookhive_reader_fontfamily') || 'serif';
  });
  const [lineSpacing, setLineSpacing] = useState(() => {
    return localStorage.getItem('bookhive_reader_linespacing') || 'normal';
  });
  const [pageWidth, setPageWidth] = useState(() => {
    return localStorage.getItem('bookhive_reader_pagewidth') || 'normal';
  });

  // Reading Location & Progress
  const [currentLocation, setCurrentLocation] = useState({
    cfi: '',
    percentage: 0,
    chapterTitle: '',
  });
  const [saveStatus, setSaveStatus] = useState(null); // 'saved' | 'saving' | null

  // View Mode: 'single' (1-page) | 'two' (2-page spread)
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('bookhive_reader_viewmode') || 'two';
  });

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Pagination state: current page, total pages, ready flag
  const [pagination, setPagination] = useState({
    current: 1,
    total: null,
    ready: false,
  });
  const [sliderValue, setSliderValue] = useState(1);
  const isDraggingRef = useRef(false);

  // Mobile overflow menu state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // DOM & Instance Refs
  const viewerRef = useRef(null);
  const bookInstanceRef = useRef(null);
  const renditionRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const sliderDebounceRef = useRef(null);
  const tocRef = useRef([]);

  // Font family definitions
  const fontDefinitions = {
    serif: 'Georgia, Cambria, "Times New Roman", serif',
    sans: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    literata: '"Literata", Merriweather, Georgia, serif',
  };

  // Line spacing definitions
  const lineSpacingValues = {
    tight: '1.5',
    normal: '1.8',
    loose: '2.2',
  };

  // Theme configuration definitions matching reference screenshot and BookHive palette
  const themeStyles = {
    cream: {
      name: 'Warm Cream',
      bg: 'bg-[#FFF8F0]',
      bookBg: 'bg-[#FFF8F0]',
      bookBorder: 'border-[#E5CAD1]',
      pageEdge: 'bg-[#EDE4D4]',
      headerBg: 'reader-surface',
      panelBg: 'reader-surface',
      border: 'border-[#E5CAD1]',
      text: 'text-[#3B2029]',
      mutedText: 'text-[#795D65]',
      accent: 'text-[#641E35]',
      activePill: 'reader-btn-active',
      tocActive: 'bg-[#E8D0D8] border-2 border-[#641E35] text-[#641E35] font-bold',
      tocHover: 'hover:bg-[#F5EBDD]',
      flourish: 'text-[#641E35]',
      subtleBox: 'bg-[#FFFDFB]',
      epubBodyBg: '#FFF8F0',
      epubTextColor: '#3B2029',
      epubHeadingColor: '#641E35',
      epubLinkColor: '#7D2946',
    },
    sepia: {
      name: 'Soft Sepia',
      bg: 'bg-[#F4ECD8]',
      bookBg: 'bg-[#F4ECD8]',
      bookBorder: 'border-[#D9CCA8]',
      pageEdge: 'bg-[#E2D5BA]',
      headerBg: 'reader-surface',
      panelBg: 'reader-surface',
      border: 'border-[#E5CAD1]',
      text: 'text-[#3B2029]',
      mutedText: 'text-[#795D65]',
      accent: 'text-[#641E35]',
      activePill: 'reader-btn-active',
      tocActive: 'bg-[#E8D0D8] border-2 border-[#641E35] text-[#641E35] font-bold',
      tocHover: 'hover:bg-[#F5EBDD]',
      flourish: 'text-[#6B4423]',
      subtleBox: 'bg-[#FFFDFB]',
      epubBodyBg: '#F4ECD8',
      epubTextColor: '#4A3324',
      epubHeadingColor: '#4A3324',
      epubLinkColor: '#6B4423',
    },
    dark: {
      name: 'Midnight Plum',
      bg: 'bg-[#1A1417]',
      bookBg: 'bg-[#1A1417]',
      bookBorder: 'border-[#3D2C34]',
      pageEdge: 'bg-[#241C20]',
      headerBg: 'reader-surface',
      panelBg: 'reader-surface',
      border: 'border-[#E5CAD1]',
      text: 'text-[#3B2029]',
      mutedText: 'text-[#795D65]',
      accent: 'text-[#641E35]',
      activePill: 'reader-btn-active',
      tocActive: 'bg-[#E8D0D8] border-2 border-[#641E35] text-[#641E35] font-bold',
      tocHover: 'hover:bg-[#F5EBDD]',
      flourish: 'text-[#D9A0AD]',
      subtleBox: 'bg-[#FFFDFB]',
      epubBodyBg: '#1A1417',
      epubTextColor: '#E8DED1',
      epubHeadingColor: '#F0D6DC',
      epubLinkColor: '#D9A0AD',
    },
  };

  const currentTheme = themeStyles[theme] || themeStyles.cream;

  // Helper: Register Themes on Rendition
  const registerThemesOnRendition = useCallback((rendition) => {
    if (!rendition) return;
    Object.entries(themeStyles).forEach(([tName, tDef]) => {
      rendition.themes.register(tName, {
        html: {
          background: `${tDef.epubBodyBg} !important`,
        },
        body: {
          background: `${tDef.epubBodyBg} !important`,
          color: `${tDef.epubTextColor} !important`,
          'font-family': `${fontDefinitions[fontFamily] || fontDefinitions.serif} !important`,
          'line-height': `${lineSpacingValues[lineSpacing] || '1.8'} !important`,
        },
        'p, div, span, li': {
          color: `${tDef.epubTextColor} !important`,
          'font-family': `${fontDefinitions[fontFamily] || fontDefinitions.serif} !important`,
          'line-height': `${lineSpacingValues[lineSpacing] || '1.8'} !important`,
        },
        'h1, h2, h3, h4, h5, h6': {
          color: `${tDef.epubHeadingColor} !important`,
          'font-family': 'Merriweather, Georgia, serif !important',
          'margin-top': '1.5em !important',
          'margin-bottom': '0.75em !important',
        },
        a: {
          color: `${tDef.epubLinkColor} !important`,
          'text-decoration': 'underline !important',
        },
        img: {
          'max-width': '100% !important',
          height: 'auto !important',
          display: 'block !important',
          margin: '1.5em auto !important',
        },
      });
    });

    rendition.themes.select(theme);
    rendition.themes.fontSize(`${fontSize}px`);
  }, [theme, fontSize, fontFamily, lineSpacing]);

  // Fullscreen Listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // 1. Load Book Metadata
  useEffect(() => {
    let isMounted = true;
    async function init() {
      setLoading(true);
      setError(null);

      const res = await fetchBookById(id);
      if (!isMounted) return;

      if (!res.success || !res.book) {
        setError(res.error || 'Book could not be found.');
        setLoading(false);
        return;
      }

      const epubFormat = (res.book.formats || []).find((f) => f.formatType === 'epub');
      if (!epubFormat) {
        setError('No verified digital EPUB edition is available for this volume.');
        setLoading(false);
        return;
      }

      setBook(res.book);

      // Check existing bookmark
      const savedBookmark = localStorage.getItem(`bookhive_bookmark_${id}`);
      if (savedBookmark) {
        setIsBookmarked(true);
      }
    }

    init();

    return () => {
      isMounted = false;
    };
  }, [id, retryTrigger]);

  // 2. Fetch EPUB Binary, Initialize and Render
  useEffect(() => {
    if (!book || !viewerRef.current) return;

    let isSubscribed = true;
    setLoading(true);
    setError(null);

    // Clean up any existing instances first
    try {
      if (renditionRef.current) {
        renditionRef.current.destroy();
        renditionRef.current = null;
      }
      if (bookInstanceRef.current) {
        bookInstanceRef.current.destroy();
        bookInstanceRef.current = null;
      }
    } catch (cleanupErr) {
      console.warn('[Reader] Previous cleanup warning:', cleanupErr);
    }

    if (viewerRef.current) {
      viewerRef.current.innerHTML = '';
    }

    const epubUrl = getBookEpubUrl(id);

    // Handle Keyboard Navigation
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        renditionRef.current?.next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        renditionRef.current?.prev();
      } else if (e.key === 'Escape') {
        setIsTocOpen(false);
        setIsSettingsOpen(false);
        setIsSearchOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Handle Window Resize
    const handleResize = () => {
      if (renditionRef.current) {
        renditionRef.current.resize();
      }
    };
    window.addEventListener('resize', handleResize);

    async function loadAndRender() {
      try {
        // Step 1: Fetch EPUB binary as ArrayBuffer
        const response = await fetch(epubUrl, { credentials: 'include' });
        if (!response.ok) {
          throw new Error(`Failed to load book binary (HTTP ${response.status})`);
        }
        const arrayBuffer = await response.arrayBuffer();
        if (!isSubscribed) return;

        // Step 2: Ensure viewer DOM element is mounted
        if (!viewerRef.current) return;

        // Step 3: Instantiate ePub with binary ArrayBuffer
        const bookInstance = ePub(arrayBuffer);
        bookInstanceRef.current = bookInstance;

        bookInstance.on('openFailed', (err) => {
          if (!isSubscribed) return;
          console.error('[Reader] EPUB openFailed:', err);
          setError('Unable to parse this digital volume. The file may be corrupt or improperly formatted.');
          setLoading(false);
        });

        // Step 4: Render to viewer with strict sandboxing
        const initialSpread = (viewMode === 'two' && typeof window !== 'undefined' && window.innerWidth >= 1024) ? 'auto' : 'none';
        const rendition = bookInstance.renderTo(viewerRef.current, {
          width: '100%',
          height: '100%',
          flow: 'paginated',
          spread: initialSpread,
          minSpreadWidth: 800,
          allowScriptedContent: false,
        });
        renditionRef.current = rendition;

        // Step 5: Register Theme Styles
        registerThemesOnRendition(rendition);

        // Step 6: Hook iframe document for keyboard navigation
        rendition.hooks.content.register((contents) => {
          const doc = contents.document;
          if (doc) {
            doc.addEventListener('keydown', handleKeyDown);
          }
        });

        // Step 7: Load Navigation TOC with spine fallback
        Promise.all([bookInstance.loaded.navigation, bookInstance.loaded.spine])
          .then(([nav, spine]) => {
            if (!isSubscribed) return;
            let navList = (nav && nav.toc && nav.toc.length > 0) ? nav.toc : [];
            if (navList.length === 0 && spine && spine.items && spine.items.length > 0) {
              navList = spine.items.map((item, idx) => ({
                id: item.idref || `section-${idx}`,
                label: `Section ${idx + 1}`,
                href: item.href,
              }));
            }
            setToc(navList);
            tocRef.current = navList;
          })
          .catch((tocErr) => {
            console.warn('[Reader] TOC extraction notice:', tocErr);
          });

        // Step 8: Load cached locations or generate for real pagination calculation
        const cachedLocations = localStorage.getItem(`bookhive_locations_${id}`);
        if (cachedLocations) {
          try {
            bookInstance.locations.load(cachedLocations);
            const total = bookInstance.locations.total ? bookInstance.locations.total + 1 : 1;
            if (isSubscribed) {
              setPagination((prev) => ({
                ...prev,
                total,
                ready: true,
              }));
            }
          } catch (cacheErr) {
            console.warn('[Reader] Cached locations notice:', cacheErr);
          }
        }

        bookInstance.ready
          .then(async () => {
            if (!bookInstance.locations || !bookInstance.locations.total) {
              await bookInstance.locations.generate(1000);
              try {
                localStorage.setItem(`bookhive_locations_${id}`, bookInstance.locations.save());
              } catch (saveErr) { }
            }
            if (!isSubscribed) return;
            const total = bookInstance.locations.total ? bookInstance.locations.total + 1 : 1;
            setPagination((prev) => ({
              ...prev,
              total,
              ready: true,
            }));
          })
          .catch((locErr) => console.warn('[Reader] Locations notice:', locErr));

        // Step 9: Determine initial reading location (CFI)
        let initialCfi = null;
        if (user) {
          try {
            const progRes = await fetchBookProgress(id);
            if (isSubscribed && progRes.success && progRes.progress?.currentLocationCfi) {
              initialCfi = progRes.progress.currentLocationCfi;
            }
          } catch (pErr) {
            console.warn('[Reader] Progress fetch notice:', pErr);
          }
        }
        if (!initialCfi) {
          const localCfi = localStorage.getItem(`bookhive_progress_${id}`);
          if (localCfi) initialCfi = localCfi;
        }

        if (!isSubscribed) return;

        // Step 10: Display initial section and clear loading
        try {
          await rendition.display(initialCfi || undefined);
          if (isSubscribed) setLoading(false);
        } catch (dispErr) {
          console.warn('[Reader] CFI display notice, falling back to beginning:', dispErr);
          if (isSubscribed) {
            await rendition.display();
            setLoading(false);
          }
        }

        // Step 11: Register Relocated Listener
        rendition.on('relocated', (location) => {
          if (!isSubscribed || !location || !location.start) return;

          const cfi = location.start.cfi;
          const percentage = Math.round(
            (bookInstance.locations.percentageFromCfi(cfi) || 0) * 100
          );

          // Calculate real page number from location if available
          let pageNum = null;
          if (location.start.location != null) {
            pageNum = location.start.location + 1;
          } else if (bookInstance.locations && bookInstance.locations.total > 0) {
            const loc = bookInstance.locations.locationFromCfi(cfi);
            if (loc >= 0) pageNum = loc + 1;
          }

          if (pageNum) {
            setPagination((prev) => ({
              ...prev,
              current: pageNum,
            }));
            if (!isDraggingRef.current) {
              setSliderValue(pageNum);
            }
          }

          let chapterTitle = '';
          if (tocRef.current.length > 0) {
            const currentHref = location.start.href;
            const matched = tocRef.current.find((item) => {
              return item.href && currentHref && currentHref.includes(item.href.split('#')[0]);
            });
            if (matched) {
              chapterTitle = matched.label.trim();
            }
          }

          setCurrentLocation({
            cfi,
            percentage,
            chapterTitle,
          });

          localStorage.setItem(`bookhive_progress_${id}`, cfi);

          if (user) {
            if (saveTimeoutRef.current) {
              clearTimeout(saveTimeoutRef.current);
            }
            saveTimeoutRef.current = setTimeout(async () => {
              setSaveStatus('saving');
              const res = await saveBookProgress(id, {
                progressPercent: percentage,
                currentLocationCfi: cfi,
                currentChapterTitle: chapterTitle,
              });
              if (res.success) {
                setSaveStatus('saved');
                setTimeout(() => setSaveStatus(null), 2500);
              } else {
                setSaveStatus(null);
              }
            }, 1500);
          }
        });

      } catch (err) {
        if (!isSubscribed) return;
        console.error('[Reader] Initialization failed:', err);
        setError(err.message || 'An error occurred while opening this book.');
        setLoading(false);
      }
    }

    loadAndRender();

    return () => {
      isSubscribed = false;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);

      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      if (sliderDebounceRef.current) {
        clearTimeout(sliderDebounceRef.current);
      }

      try {
        if (renditionRef.current) {
          renditionRef.current.destroy();
          renditionRef.current = null;
        }
        if (bookInstanceRef.current) {
          bookInstanceRef.current.destroy();
          bookInstanceRef.current = null;
        }
      } catch (cleanupErr) {
        console.warn('[Reader] Cleanup warning:', cleanupErr);
      }
    };
  }, [book, id, user, retryTrigger, registerThemesOnRendition]);

  // Handle Theme Change
  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('bookhive_reader_theme', newTheme);
    if (renditionRef.current) {
      renditionRef.current.themes.select(newTheme);
    }
  };

  // Handle Font Size Change
  const handleFontSizeChange = (delta) => {
    const newSize = Math.min(28, Math.max(14, fontSize + delta));
    setFontSize(newSize);
    localStorage.setItem('bookhive_reader_fontsize', newSize);
    if (renditionRef.current) {
      renditionRef.current.themes.fontSize(`${newSize}px`);
    }
  };

  // Handle Font Family Change
  const handleFontFamilyChange = (fam) => {
    setFontFamily(fam);
    localStorage.setItem('bookhive_reader_fontfamily', fam);
    if (renditionRef.current) {
      registerThemesOnRendition(renditionRef.current);
    }
  };

  // Handle Line Spacing Change
  const handleLineSpacingChange = (sp) => {
    setLineSpacing(sp);
    localStorage.setItem('bookhive_reader_linespacing', sp);
    if (renditionRef.current) {
      registerThemesOnRendition(renditionRef.current);
    }
  };

  // Handle Page Width Change
  const handlePageWidthChange = (w) => {
    setPageWidth(w);
    localStorage.setItem('bookhive_reader_pagewidth', w);
    setTimeout(() => {
      renditionRef.current?.resize();
    }, 100);
  };

  // Handle Slider changes with instant UI update and debounced commit
  const handleSliderChange = (e) => {
    const val = parseInt(e.target.value, 10);
    setSliderValue(val);
    setPagination((prev) => ({ ...prev, current: val }));

    if (sliderDebounceRef.current) {
      clearTimeout(sliderDebounceRef.current);
    }
    sliderDebounceRef.current = setTimeout(() => {
      handleSliderCommit(val);
    }, 200);
  };

  const handleSliderCommit = (val) => {
    if (sliderDebounceRef.current) {
      clearTimeout(sliderDebounceRef.current);
    }
    if (!bookInstanceRef.current || !renditionRef.current) return;
    const targetLoc = Math.max(0, val - 1);
    const targetCfi = bookInstanceRef.current.locations?.cfiFromLocation(targetLoc);
    if (targetCfi) {
      renditionRef.current.display(targetCfi);
    }
  };

  // Handle View Mode Change (Single-Page vs Two-Page Spread)
  const handleViewModeChange = (mode) => {
    if (mode === viewMode) return;
    if (mode === 'two' && typeof window !== 'undefined' && window.innerWidth < 1024) return;
    const currentCfi = currentLocation.cfi;
    setViewMode(mode);
    localStorage.setItem('bookhive_reader_viewmode', mode);
    if (renditionRef.current) {
      renditionRef.current.spread(mode === 'two' ? 'auto' : 'none', 800);
      setTimeout(() => {
        if (renditionRef.current) {
          renditionRef.current.resize();
          if (currentCfi) {
            renditionRef.current.display(currentCfi);
          }
        }
      }, 100);
    }
  };

  // Handle Fullscreen Toggle
  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn('Fullscreen request notice:', err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // Handle Bookmark Toggle
  const handleToggleBookmark = () => {
    const nextState = !isBookmarked;
    setIsBookmarked(nextState);
    if (nextState && currentLocation.cfi) {
      localStorage.setItem(`bookhive_bookmark_${id}`, currentLocation.cfi);
      setToastMessage('Bookmark added');
    } else {
      localStorage.removeItem(`bookhive_bookmark_${id}`);
      setToastMessage('Bookmark removed');
    }
    setTimeout(() => setToastMessage(null), 2000);
  };

  // Navigation actions
  const prevPage = () => renditionRef.current?.prev();
  const nextPage = () => renditionRef.current?.next();

  const navigateToTocItem = (href) => {
    if (renditionRef.current) {
      renditionRef.current.display(href);
      if (typeof window !== 'undefined' && window.innerWidth < 1280) {
        setIsTocOpen(false);
      }
    }
  };

  // Filtered TOC for search
  const filteredToc = toc.filter((item) => {
    if (!searchQuery.trim()) return true;
    return item.label.toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Search matching chapters from TOC
  const matchingChapters = toc.filter((item) => {
    const q = searchQuery.trim();
    if (!q || q.length < 2) return false;
    return item.label.toLowerCase().includes(q.toLowerCase());
  });

  // Highlight search terms in excerpts and titles
  const highlightMatch = (text, query) => {
    if (!query || !text) return text;
    const cleanQuery = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!cleanQuery) return text;
    const parts = text.split(new RegExp(`(${cleanQuery})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === query.trim().toLowerCase() ? (
        <mark key={i} className="bg-[#E8D0D8] text-[#641E35] font-bold px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  // Full-Text In-Book Search across spine sections
  const runBookSearch = async (queryText) => {
    const q = (queryText || '').trim();
    if (!q || q.length < 2 || !bookInstanceRef.current) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    setSearchExecuted(true);

    try {
      const bookInst = bookInstanceRef.current;
      const spine = bookInst.spine;
      if (!spine || !spine.spineItems) {
        setIsSearching(false);
        return;
      }

      const items = spine.spineItems;
      const matches = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        try {
          await item.load(bookInst.load.bind(bookInst));
          const found = item.find(q);
          item.unload();

          if (found && found.length > 0) {
            let sectionTitle = `Section ${i + 1}`;
            if (tocRef.current && tocRef.current.length > 0) {
              const matched = tocRef.current.find(
                (t) =>
                  t.href &&
                  item.href &&
                  (t.href.includes(item.href.split('#')[0]) ||
                    item.href.includes(t.href.split('#')[0]))
              );
              if (matched) sectionTitle = matched.label;
            }

            for (const m of found) {
              matches.push({
                cfi: m.cfi,
                excerpt: m.excerpt,
                sectionTitle,
              });
              if (matches.length >= 35) break;
            }
          }
        } catch (itemErr) {
          console.warn('[Reader] Search item notice:', itemErr);
        }
        if (matches.length >= 35) break;
      }

      setSearchResults(matches);
    } catch (searchErr) {
      console.error('[Reader] Search execution error:', searchErr);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounced search input handler
  const handleSearchChange = (val) => {
    setSearchQuery(val);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    const q = val.trim();
    if (!q || q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchExecuted(false);
      return;
    }
    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(() => {
      runBookSearch(q);
    }, 400);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      runBookSearch(searchQuery.trim());
    } else if (e.key === 'Escape') {
      setIsSearchOpen(false);
    }
  };

  const handleSelectSearchResult = (cfi) => {
    if (renditionRef.current) {
      renditionRef.current.display(cfi);
    }
    setIsSearchOpen(false);
  };

  const handleSelectChapterMatch = (href) => {
    navigateToTocItem(href);
    setIsSearchOpen(false);
  };

  // Calculate container max-width class based on viewMode and pageWidth
  const getBookContainerWidthClass = () => {
    if (viewMode === 'two') {
      if (pageWidth === 'compact') return 'max-w-3xl xl:max-w-4xl';
      if (pageWidth === 'wide') return 'max-w-5xl xl:max-w-6xl 2xl:max-w-7xl';
      return 'max-w-4xl xl:max-w-5xl 2xl:max-w-6xl'; // normal
    } else {
      if (pageWidth === 'compact') return 'max-w-lg';
      if (pageWidth === 'wide') return 'max-w-3xl';
      return 'max-w-2xl'; // normal
    }
  };

  if (error) {
    return (
      <div className="h-screen bg-[#FFF8F0] text-[#3B2029] flex items-center justify-center p-6 transition-colors duration-300">
        <div className="max-w-md w-full p-8 rounded-3xl reader-surface text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#641E35]/10 flex items-center justify-center text-[#641E35]">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#641E35]">Reader Unavailable</h2>
          <p className="text-sm opacity-80 leading-relaxed text-[#3B2029]">{error}</p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => setRetryTrigger((c) => c + 1)}
              className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
            <Link
              to={`/books/${id}`}
              className="clay-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Details</span>
            </Link>
            <Link
              to="/"
              className="clay-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold"
            >
              <span>Return to Catalog</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-screen w-screen overflow-hidden relative flex flex-col justify-between select-none bg-cover bg-center"
      style={{ backgroundImage: `url(${sanctuaryBg})` }}
    >
      {/* ────────────────────────────────────────────────────────────
          ATMOSPHERIC VIGNETTE & MOODY OVERLAY
          ──────────────────────────────────────────────────────────── */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[0.5px] pointer-events-none z-0" />
      <div className="absolute inset-0 bg-radial-[at_center] from-transparent via-black/20 to-black/65 pointer-events-none z-0" />

      {/* Floating Bookmark Toast */}
      {toastMessage && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#641E35] text-white text-xs font-serif shadow-2xl animate-fade-in flex items-center gap-2">
          <Bookmark className="w-3.5 h-3.5 fill-current text-[#F0D6DC]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────
          1. TOP FLOATING APP BAR (Matches Reference Screenshot)
          ──────────────────────────────────────────────────────────── */}
      <header className="relative z-40 shrink-0 px-2 sm:px-6 pt-2.5 sm:pt-4">
        <div
          className="max-w-7xl mx-auto rounded-full reader-surface px-3 sm:px-5 py-2 flex items-center justify-between gap-2 sm:gap-4 transition-colors shadow-lg"
        >
          {/* Left: BookHive Logo | Details | Contents */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-1.5 sm:gap-2 group select-none mr-0.5"
              title="BookHive Home"
            >
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#641E35]" />
              <span className="font-serif font-bold text-sm sm:text-base tracking-tight text-[#641E35]">
                BookHive
              </span>
            </Link>

            {/* Subtle Divider */}
            <div className="h-4 w-px bg-[#E5CAD1] mx-0.5 sm:mx-1 shrink-0" />

            {/* Back to Details Pill Button */}
            <Link
              to={`/books/${id}`}
              className="reader-btn px-2.5 sm:px-3 py-1 rounded-full inline-flex items-center gap-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#641E35]"
              title="Return to Book Details"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-[#641E35]" />
              <span className="text-[11px] sm:text-xs">Details</span>
            </Link>

            {/* Contents Toggle Pill Button */}
            <button
              onClick={() => {
                const nextState = !isTocOpen;
                setIsTocOpen(nextState);
                if (nextState && typeof window !== 'undefined' && window.innerWidth < 1280) {
                  setIsSettingsOpen(false);
                }
              }}
              className={`px-2.5 sm:px-3 py-1 rounded-full inline-flex items-center gap-1 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#641E35] ${
                isTocOpen ? 'reader-btn-active' : 'reader-btn'
              }`}
              title="Toggle Table of Contents"
              aria-label="Toggle Table of Contents"
            >
              <Menu className="w-3.5 h-3.5 text-[#641E35]" />
              <span className="text-[11px] sm:text-xs">Contents</span>
            </button>
          </div>

          {/* Center: Book Title & Author Flanked by Literary Flourishes */}
          <div className="flex-1 flex items-center justify-center min-w-0 px-1 sm:px-2">
            <div className="flex items-center gap-2 max-w-full">
              {/* Left flourish line: ——⚬ */}
              <span className="hidden md:flex items-center text-[#D9A0AD] select-none shrink-0" aria-hidden="true">
                <span className="w-6 lg:w-10 h-px bg-[#D9A0AD]" />
                <span className="w-1.5 h-1.5 rounded-full border border-[#D9A0AD] bg-[#FFF8F0]" />
              </span>

              <div className="text-center truncate px-1">
                <h1 className="font-serif font-bold text-xs sm:text-sm text-[#641E35] truncate leading-tight">
                  {book?.title || 'Loading volume...'}
                </h1>
                {book?.authorName && (
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#795D65] truncate leading-none mt-0.5">
                    {book.authorName}
                  </p>
                )}
              </div>

              {/* Right flourish line: ⚬—— */}
              <span className="hidden md:flex items-center text-[#D9A0AD] select-none shrink-0" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full border border-[#D9A0AD] bg-[#FFF8F0]" />
                <span className="w-6 lg:w-10 h-px bg-[#D9A0AD]" />
              </span>
            </div>
          </div>

          {/* Right: Quick Tools (Search, Bookmark, Aa Typography, Theme, Fullscreen) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* Search In Book Toggle */}
            <button
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className={`p-1.5 sm:p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-[#641E35] ${
                isSearchOpen ? 'reader-btn-active' : 'reader-btn'
              }`}
              title="Search Chapters"
              aria-label="Search Chapters"
            >
              <Search className="w-4 h-4 text-[#641E35]" />
            </button>

            {/* Bookmark Toggle */}
            <button
              onClick={handleToggleBookmark}
              className={`p-1.5 sm:p-2 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-[#641E35] ${
                isBookmarked ? 'reader-btn-active' : 'reader-btn'
              }`}
              title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Location'}
              aria-label="Bookmark Location"
            >
              <Bookmark className={`w-4 h-4 text-[#641E35] ${isBookmarked ? 'fill-current' : ''}`} />
            </button>

            {/* Typography / Settings Toggle (Aa) */}
            <button
              onClick={() => {
                const nextState = !isSettingsOpen;
                setIsSettingsOpen(nextState);
                if (nextState && typeof window !== 'undefined' && window.innerWidth < 1280) {
                  setIsTocOpen(false);
                }
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-full font-serif font-bold text-xs sm:text-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#641E35] ${
                isSettingsOpen ? 'reader-btn-active' : 'reader-btn text-[#641E35]'
              }`}
              title="Typography & Reading Appearance (Aa)"
              aria-label="Typography & Reading Appearance"
            >
              Aa
            </button>

            {/* Theme Toggle Button (Sun/Moon) */}
            <button
              onClick={() => {
                const nextTheme = theme === 'cream' ? 'sepia' : theme === 'sepia' ? 'dark' : 'cream';
                handleThemeChange(nextTheme);
              }}
              className="p-1.5 sm:p-2 rounded-full reader-btn transition-all focus:outline-none focus:ring-2 focus:ring-[#641E35]"
              title={`Reading Theme: ${currentTheme.name} (Click to change)`}
              aria-label="Toggle Reading Theme"
            >
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-[#641E35]" />
              ) : (
                <Sun className="w-4 h-4 text-[#641E35]" />
              )}
            </button>

            {/* Fullscreen Toggle Button */}
            <button
              onClick={handleToggleFullscreen}
              className="p-1.5 sm:p-2 rounded-full reader-btn transition-all focus:outline-none focus:ring-2 focus:ring-[#641E35]"
              title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-[#641E35]" />
              ) : (
                <Maximize2 className="w-4 h-4 text-[#641E35]" />
              )}
            </button>
          </div>
        </div>

        {/* Search Modal / Dropdown */}
        {isSearchOpen && (
          <>
            {/* Backdrop click to dismiss */}
            <div
              onClick={() => setIsSearchOpen(false)}
              className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]"
            />
            <div className="relative z-50 max-w-xl mx-auto mt-2 rounded-2xl reader-surface shadow-2xl overflow-hidden animate-fade-in border border-[#E5CAD1]">
              {/* Search Bar Input */}
              <div className="p-3 flex items-center gap-2.5 border-b border-[#E5CAD1]/60">
                <Search className="w-4 h-4 text-[#641E35] ml-1 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search book text, chapters, or keywords..."
                  className="w-full bg-transparent text-xs text-[#3B2029] font-medium placeholder-[#795D65] focus:outline-none"
                  autoFocus
                />
                {isSearching && (
                  <Loader2 className="w-4 h-4 text-[#641E35] animate-spin shrink-0" />
                )}
                {searchQuery && !isSearching && (
                  <button
                    onClick={() => handleSearchChange('')}
                    className="p-1 rounded-lg hover:bg-[#E8D0D8] text-[#641E35] transition-colors"
                    title="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() => setIsSearchOpen(false)}
                  className="reader-btn px-2.5 py-1 rounded-xl text-[11px] font-semibold text-[#641E35]"
                >
                  Close
                </button>
              </div>

              {/* Search Results Area */}
              <div className="max-h-80 overflow-y-auto p-2 custom-scrollbar space-y-2">
                {/* 1. Prompt when empty or too short */}
                {(!searchQuery.trim() || searchQuery.trim().length < 2) && (
                  <div className="py-6 px-4 text-center text-xs text-[#795D65]">
                    <Search className="w-6 h-6 mx-auto mb-2 text-[#641E35]/40" />
                    <p className="font-semibold text-[#641E35]">Search this volume</p>
                    <p className="mt-0.5 text-[11px]">Type at least 2 characters to search across chapters and book text.</p>
                  </div>
                )}

                {/* 2. Searching status */}
                {isSearching && (
                  <div className="py-6 px-4 text-center text-xs text-[#795D65]">
                    <Loader2 className="w-6 h-6 mx-auto mb-2 text-[#641E35] animate-spin" />
                    <p className="font-medium">Searching throughout the volume for &ldquo;{searchQuery}&rdquo;...</p>
                  </div>
                )}

                {/* 3. Matching Chapters / Sections */}
                {!isSearching && matchingChapters.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#641E35]">
                      Matching Chapters ({matchingChapters.length})
                    </div>
                    <div className="space-y-1">
                      {matchingChapters.map((chap, idx) => (
                        <button
                          key={chap.id || idx}
                          onClick={() => handleSelectChapterMatch(chap.href)}
                          className="w-full text-left p-2 rounded-xl hover:bg-[#F5EBDD] active:bg-[#E8D0D8] transition-colors flex items-center justify-between group border border-transparent hover:border-[#E5CAD1]"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#641E35]/10 text-[#641E35]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-xs font-serif font-semibold text-[#3B2029] group-hover:text-[#641E35] truncate">
                              {highlightMatch(chap.label, searchQuery)}
                            </span>
                          </div>
                          <span className="text-[10px] font-medium text-[#795D65] opacity-0 group-hover:opacity-100 transition-opacity">
                            Jump &rarr;
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. In-Book Text Occurrences */}
                {!isSearching && searchResults.length > 0 && (
                  <div>
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#641E35]">
                      Text Occurrences ({searchResults.length})
                    </div>
                    <div className="space-y-1.5">
                      {searchResults.map((res, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSelectSearchResult(res.cfi)}
                          className="w-full text-left p-2.5 rounded-xl bg-[#FFFDFB] hover:bg-[#F5EBDD] active:bg-[#E8D0D8] transition-colors border border-[#E5CAD1]/70 shadow-2xs group"
                        >
                          <div className="flex items-center justify-between text-[10px] text-[#795D65] font-semibold mb-1">
                            <span className="truncate text-[#641E35]">{res.sectionTitle}</span>
                            <span className="opacity-0 group-hover:opacity-100 text-[#641E35] transition-opacity font-bold">
                              Jump to page &rarr;
                            </span>
                          </div>
                          <p className="text-xs text-[#3B2029] line-clamp-2 leading-relaxed font-serif">
                            {highlightMatch(res.excerpt, searchQuery)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. No matches state */}
                {!isSearching && searchExecuted && searchQuery.trim().length >= 2 && matchingChapters.length === 0 && searchResults.length === 0 && (
                  <div className="py-6 px-4 text-center text-xs text-[#795D65]">
                    <AlertCircle className="w-6 h-6 mx-auto mb-2 text-[#641E35]/40" />
                    <p className="font-semibold text-[#641E35]">No matches found</p>
                    <p className="mt-0.5 text-[11px]">No chapters or text matched &ldquo;{searchQuery}&rdquo; in this book.</p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </header>

      {/* ────────────────────────────────────────────────────────────
          2. MAIN READING STAGE (Side Panels + Open Book)
          ──────────────────────────────────────────────────────────── */}
      <main className="relative flex-1 min-h-0 px-2 sm:px-4 pt-2 pb-3 sm:pb-4 flex items-stretch justify-center gap-3 overflow-hidden z-20">

        {/* ─── LEFT: CONTENTS PANEL (SIDE DOCKED >= 1280px OR SLIDE-OVER DRAWER < 1280px) ─── */}
        {isTocOpen && (
          <>
            {/* Mobile / Tablet Backdrop */}
            <div
              onClick={() => setIsTocOpen(false)}
              className="xl:hidden fixed inset-0 bg-black/50 backdrop-blur-xs z-40"
            />
            <aside
              className="xl:relative fixed inset-y-0 left-0 max-xl:z-50 w-72 max-w-[85vw] rounded-2xl reader-surface p-3.5 flex flex-col z-30 transition-all duration-300 animate-slide-in-left"
              role="complementary"
              aria-label="Table of Contents"
            >
              {/* Panel Header */}
              <div className="pb-2.5 mb-2 border-b border-[#E5CAD1] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#641E35]" />
                  <h3 className="font-serif font-bold text-sm text-[#641E35]">Contents</h3>
                </div>
                <button
                  onClick={() => setIsTocOpen(false)}
                  className="reader-btn p-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#641E35]"
                  title="Collapse Contents"
                  aria-label="Collapse Contents"
                >
                  <ChevronLeft className="w-4 h-4 text-[#641E35]" />
                </button>
              </div>

              {/* Scrollable Chapter List */}
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
                {filteredToc.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[#795D65]">
                    <p>No matching sections found.</p>
                  </div>
                ) : (
                  filteredToc.map((item, idx) => {
                    const isCurrent =
                      currentLocation.chapterTitle &&
                      currentLocation.chapterTitle.toLowerCase() === item.label.trim().toLowerCase();

                    return (
                      <button
                        key={item.id || idx}
                        onClick={() => navigateToTocItem(item.href)}
                        className={`w-full text-left p-2.5 rounded-xl text-xs transition-all flex items-start gap-2 shadow-xs group ${isCurrent
                          ? 'bg-[#E8D0D8] border-2 border-[#641E35] text-[#641E35] font-bold'
                          : 'bg-[#FFFDFB] hover:bg-[#F5EBDD] border border-[#E5CAD1] text-[#3B2029] hover:text-[#641E35]'
                          }`}
                      >
                        <span className={`font-serif font-bold text-[11px] shrink-0 mt-0.5 ${isCurrent ? 'text-[#641E35]' : 'text-[#7D2946]'
                          }`}>
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="font-serif truncate leading-relaxed flex-1">
                          {item.label.trim()}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Panel Footer */}
              <div className="pt-2 border-t border-[#E5CAD1] text-center text-[11px] font-medium text-[#795D65] truncate">
                {toc.length} sections &middot; {book?.title}
              </div>
            </aside>
          </>
        )}

        {/* ─── CENTER: OPEN BOOK PRESENTATION ─── */}
        <section
          className="relative flex-1 min-h-0 w-full h-full flex items-center justify-center overflow-hidden px-1 sm:px-3"
          aria-label="Book Reading Canvas"
        >
          {/* Previous Page Floating Button (Left Anchor) */}
          <button
            onClick={prevPage}
            className="group absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-30 w-10 h-16 sm:w-12 sm:h-24 rounded-2xl bg-[#FFF8F0]/95 hover:bg-[#FFFDFB] border border-[#E5CAD1] shadow-xl hover:shadow-2xl text-[#641E35] flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#641E35]"
            title="Previous Page (Left Arrow)"
            aria-label="Previous Page"
          >
            <ChevronLeft className="w-6 h-6 text-[#641E35] group-hover:-translate-x-0.5 transition-transform" />
          </button>

          {/* The Physical Open Book */}
          <div
            className={`relative w-full h-full ${getBookContainerWidthClass()} rounded-2xl ${currentTheme.bookBg
              } ${currentTheme.bookBorder} border shadow-[0_20px_50px_rgba(0,0,0,0.45)] flex flex-col justify-between overflow-hidden transition-all duration-300 motion-reduce:transition-none`}
          >
            {/* Layered page edge effect underneath simulating stacked paper depth */}
            <div
              className={`absolute inset-x-3 -bottom-2 h-4 ${currentTheme.pageEdge} rounded-b-2xl border-x border-b border-black/15 shadow-md -z-10`}
              aria-hidden="true"
            />

            {/* In Two-page mode: Center Spine Crease / Gutter Shadow */}
            {viewMode === 'two' && (
              <div
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 pointer-events-none z-20 bg-gradient-to-r from-black/5 via-black/15 to-black/5 flex items-center justify-center"
                aria-hidden="true"
              >
                <div className="w-px h-full bg-black/15" />
              </div>
            )}

            {/* Inner EPUB Rendition Stage */}
            <div className="relative flex-1 min-h-0 w-full h-full p-2 sm:p-4 flex flex-col items-center justify-center overflow-hidden">
              {loading && (
                <div className="absolute inset-0 z-30 flex flex-col items-center justify-center space-y-4 bg-inherit backdrop-blur-xs">
                  <div className="w-12 h-12 rounded-2xl bg-[#641E35]/10 flex items-center justify-center text-[#641E35] animate-pulse">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <p className="font-serif text-sm text-[#641E35] font-semibold opacity-80">
                    Opening sanctuary between pages...
                  </p>
                </div>
              )}

              {/* Sandboxed ePub.js Iframe Host */}
              <div
                ref={viewerRef}
                className="w-full h-full select-text min-h-0"
              />
            </div>

            {/* Book Paper Footer with Ornamental Flourishes */}
            <div className="shrink-0 px-8 py-2 flex items-center justify-between text-[11px] font-serif font-bold opacity-80 select-none border-t border-black/5">
              {viewMode === 'two' ? (
                <>
                  <span className={`w-1/2 text-center ${currentTheme.flourish}`}>
                    &#x2767;&thinsp;{pagination.current}&thinsp;&#x2767;
                  </span>
                  <span className={`w-1/2 text-center ${currentTheme.flourish}`}>
                    &#x2767;&thinsp;{Math.min(pagination.total || 999, pagination.current + 1)}&thinsp;&#x2767;
                  </span>
                </>
              ) : (
                <span className={`w-full text-center ${currentTheme.flourish}`}>
                  &#x2767;&thinsp;{pagination.current}&thinsp;&#x2767;
                </span>
              )}
            </div>
          </div>

          {/* Next Page Floating Button (Right Anchor) */}
          <button
            onClick={nextPage}
            className="group absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-30 w-10 h-16 sm:w-12 sm:h-24 rounded-2xl bg-[#FFF8F0]/95 hover:bg-[#FFFDFB] border border-[#E5CAD1] shadow-xl hover:shadow-2xl text-[#641E35] flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#641E35]"
            title="Next Page (Right Arrow)"
            aria-label="Next Page"
          >
            <ChevronRight className="w-6 h-6 text-[#641E35] group-hover:translate-x-0.5 transition-transform" />
          </button>
        </section>

        {/* ─── RIGHT: APPEARANCE & SETTINGS PANEL (SIDE DOCKED >= 1280px OR SLIDE-OVER DRAWER < 1280px) ─── */}
        {isSettingsOpen && (
          <>
            {/* Mobile / Tablet Backdrop */}
            <div
              onClick={() => setIsSettingsOpen(false)}
              className="xl:hidden fixed inset-0 bg-black/50 backdrop-blur-xs z-40"
            />
            <aside
              className="xl:relative fixed inset-y-0 right-0 max-xl:z-50 w-72 max-w-[85vw] rounded-2xl reader-surface p-3.5 flex flex-col gap-3 z-30 transition-all duration-300 animate-slide-in-right overflow-y-auto custom-scrollbar"
              role="region"
              aria-label="Appearance Settings"
            >
              {/* Panel Header */}
              <div className="pb-2 border-b border-[#E5CAD1] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#641E35]" />
                  <h3 className="font-serif font-bold text-sm text-[#641E35]">Reading Settings</h3>
                </div>
                <button
                  onClick={() => setIsSettingsOpen(false)}
                  className="reader-btn p-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#641E35]"
                  title="Collapse Settings"
                  aria-label="Collapse Settings"
                >
                  <ChevronRight className="w-4 h-4 text-[#641E35]" />
                </button>
              </div>

              {/* 1. Reading Theme */}
              <div>
                <label className="text-[11px] font-bold text-[#641E35] uppercase tracking-wider block mb-2">Reading Theme</label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(themeStyles).map(([tKey, tObj]) => (
                    <button
                      key={tKey}
                      onClick={() => handleThemeChange(tKey)}
                      className="flex flex-col items-center gap-1 group focus:outline-none"
                    >
                      <div
                        className={`w-9 h-9 rounded-full ${tObj.bookBg} border-2 flex items-center justify-center transition-all ${theme === tKey
                          ? 'border-[#641E35] ring-2 ring-[#641E35] shadow-md scale-110'
                          : 'border-[#E5CAD1] group-hover:scale-105 shadow-xs'
                          }`}
                      >
                        {theme === tKey && (
                          <Check className={`w-4 h-4 ${tKey === 'dark' ? 'text-[#F0D6DC]' : 'text-[#641E35]'}`} />
                        )}
                      </div>
                      <span className={`text-[10px] font-bold ${theme === tKey ? 'text-[#641E35]' : 'text-[#3B2029]'
                        }`}>{tObj.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Font Size */}
              <div>
                <label className="text-[11px] font-bold text-[#641E35] uppercase tracking-wider block mb-1.5">Font Size</label>
                <div className="flex items-center justify-between rounded-xl border border-[#E5CAD1] p-1 bg-[#FFFDFB] shadow-xs">
                  <button
                    onClick={() => handleFontSizeChange(-2)}
                    disabled={fontSize <= 14}
                    className="px-3 py-1.5 rounded-lg bg-[#F5EBDD] hover:bg-[#E8D0D8] text-[#641E35] font-bold text-xs border border-[#E5CAD1] disabled:opacity-30 disabled:cursor-not-allowed transition-colors focus:ring-2 focus:ring-[#641E35]"
                    title="Decrease font size"
                  >
                    A-
                  </button>
                  <span className="font-mono text-xs font-bold text-[#641E35]">{fontSize}px</span>
                  <button
                    onClick={() => handleFontSizeChange(2)}
                    disabled={fontSize >= 28}
                    className="px-3 py-1.5 rounded-lg bg-[#F5EBDD] hover:bg-[#E8D0D8] text-[#641E35] font-bold text-xs border border-[#E5CAD1] disabled:opacity-30 disabled:cursor-not-allowed transition-colors focus:ring-2 focus:ring-[#641E35]"
                    title="Increase font size"
                  >
                    A+
                  </button>
                </div>
              </div>

              {/* 3. Font Family */}
              <div>
                <label className="text-[11px] font-bold text-[#641E35] uppercase tracking-wider block mb-1.5">Font Family</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { key: 'serif', label: 'Serif' },
                    { key: 'sans', label: 'Sans' },
                    { key: 'literata', label: 'Literata' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => handleFontFamilyChange(f.key)}
                      className={`py-2 rounded-xl text-xs transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#641E35] ${fontFamily === f.key
                        ? 'reader-btn-active'
                        : 'reader-btn font-semibold text-[#3B2029]'
                        }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Line Spacing */}
              <div>
                <label className="text-[11px] font-bold text-[#641E35] uppercase tracking-wider block mb-1.5">Line Spacing</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { key: 'tight', icon: AlignLeft, label: 'Compact' },
                    { key: 'normal', icon: AlignCenter, label: 'Comfortable' },
                    { key: 'loose', icon: AlignJustify, label: 'Relaxed' },
                  ].map((sp) => {
                    const Icon = sp.icon;
                    return (
                      <button
                        key={sp.key}
                        onClick={() => handleLineSpacingChange(sp.key)}
                        className={`py-2 flex flex-col items-center gap-0.5 rounded-xl text-[10px] transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#641E35] ${lineSpacing === sp.key
                          ? 'reader-btn-active'
                          : 'reader-btn font-semibold text-[#3B2029]'
                          }`}
                        title={`${sp.label} spacing`}
                      >
                        <Icon className="w-3.5 h-3.5 text-[#641E35]" />
                        <span>{sp.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Page Width */}
              <div>
                <label className="text-[11px] font-bold text-[#641E35] uppercase tracking-wider block mb-1.5">Page Width</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { key: 'compact', label: 'Compact' },
                    { key: 'normal', label: 'Normal' },
                    { key: 'wide', label: 'Wide' },
                  ].map((w) => (
                    <button
                      key={w.key}
                      onClick={() => handlePageWidthChange(w.key)}
                      className={`py-2 rounded-xl text-xs transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#641E35] ${pageWidth === w.key
                        ? 'reader-btn-active'
                        : 'reader-btn font-semibold text-[#3B2029]'
                        }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 6. Page Layout (Single-Page vs Two-Page Spread) */}
              <div>
                <label className="text-[11px] font-bold text-[#641E35] uppercase tracking-wider block mb-1.5">Page Layout</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleViewModeChange('single')}
                    className={`py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#641E35] ${viewMode === 'single'
                      ? 'reader-btn-active'
                      : 'reader-btn font-semibold text-[#3B2029]'
                      }`}
                    title="Single-Page View"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#641E35]" />
                    <span>Single Page</span>
                  </button>
                  <button
                    onClick={() => handleViewModeChange('two')}
                    disabled={typeof window !== 'undefined' && window.innerWidth < 1024}
                    className={`py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#641E35] disabled:opacity-30 disabled:cursor-not-allowed ${viewMode === 'two'
                      ? 'reader-btn-active'
                      : 'reader-btn font-semibold text-[#3B2029]'
                      }`}
                    title={
                      typeof window !== 'undefined' && window.innerWidth < 1024
                        ? 'Two-page spread requires desktop screen (>=1024px)'
                        : 'Two-Page Open Book Spread'
                    }
                  >
                    <Columns2 className="w-3.5 h-3.5 text-[#641E35]" />
                    <span>Two Page</span>
                  </button>
                </div>
              </div>
            </aside>
          </>
        )}

      </main>
    </div>
  );
}
