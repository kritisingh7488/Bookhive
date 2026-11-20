import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Search, 
  X, 
  BookOpen, 
  Feather, 
  Compass, 
  Clock, 
  ArrowRight,
  Sparkles,
  Library,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  Calendar
} from 'lucide-react';
import BookCard from '../components/catalog/BookCard';
import BookCardSkeleton from '../components/catalog/BookCardSkeleton';
import { fetchBooks, fetchGenres } from '../services/bookService';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();

  // Catalog State
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search & Filtering State
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');

  // Debounce search input by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load available genres once on mount
  useEffect(() => {
    async function loadGenres() {
      const res = await fetchGenres();
      if (res.success) {
        setGenres(res.genres);
      }
    }
    loadGenres();
  }, []);

  // Fetch books whenever debounced search or selected genre changes
  useEffect(() => {
    let isMounted = true;
    async function loadBooks() {
      setLoading(true);
      const res = await fetchBooks({
        search: debouncedSearch,
        genre: selectedGenre === 'All' ? '' : selectedGenre,
        sort: 'popular',
        limit: 24,
      });

      if (isMounted) {
        if (res.success) {
          setBooks(res.books);
          setError(null);
        } else {
          setError(res.error);
          setBooks([]);
        }
        setLoading(false);
      }
    }

    loadBooks();
    return () => {
      isMounted = false;
    };
  }, [debouncedSearch, selectedGenre]);

  const isFiltering = debouncedSearch.trim() !== '' || selectedGenre !== 'All';

  // Catalog Partitioning: 0% Book Duplication
  // 1. Lead Book: Curated public-domain literary classic
  const leadBook = useMemo(() => {
    if (!books.length) return null;
    return books.find((b) => b.title.includes('Alice')) || books[0];
  }, [books]);

  // 2. Companion Books: Remaining books not selected as the lead feature
  const companionBooks = useMemo(() => {
    if (!leadBook) return [];
    return books.filter((b) => b._id !== leadBook._id).slice(0, 2);
  }, [books, leadBook]);

  // 3. Overflow Books: Books beyond the lead and companion set (displayed in Fresh from Shelves)
  const overflowBooks = useMemo(() => {
    if (!leadBook) return [];
    const featuredIds = new Set([leadBook._id, ...companionBooks.map((b) => b._id)]);
    return books.filter((b) => !featuredIds.has(b._id));
  }, [books, leadBook, companionBooks]);

  // 3 literary works for layered hero composition (Pride & Prejudice, Alice in Wonderland, Frankenstein)
  const heroLeftBook = books.find((b) => b.title.includes('Pride')) || books[0];
  const heroCenterBook = leadBook;
  const heroRightBook = books.find((b) => b.title.includes('Frankenstein')) || books[1];

  const scrollToAnchor = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-16 sm:space-y-20 pb-20 overflow-x-hidden">
      {/* ────────────────────────────────────────────────────────────
          SECTION 2: EDITORIAL HERO WITH LAYERED BOOK COVERS
          ──────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-10 pb-16 md:pt-16 md:pb-20 border-b border-pink-dusty/35 bg-gradient-to-b from-cream-light via-cream to-cream-soft/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            
            {/* Left Column: Editorial Typography & Dual CTAs */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold clay-pill bg-pink-blush/60 border border-pink-dusty/50 text-burgundy shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-burgundy" />
                <span>Curated Library & Independent Serials</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold text-burgundy-dark tracking-tight leading-[1.15]">
                Find a story that <br className="hidden sm:inline" />
                stays with you.
              </h1>

              <p className="text-base sm:text-lg text-mainText/80 max-w-xl mx-auto lg:mx-0 font-normal leading-relaxed">
                Step into a tactile sanctuary of public-domain classics and original serials. Read without distraction, discover independent voices, and immerse yourself in literature.
              </p>

              {/* Dual CTAs */}
              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4">
                <button
                  onClick={() => scrollToAnchor('curated')}
                  className="clay-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold shadow-md"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Explore the Library</span>
                </button>

                <button
                  onClick={() => scrollToAnchor('spotlight')}
                  className="clay-btn-secondary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold"
                >
                  <Feather className="w-4 h-4 text-burgundy" />
                  <span>Meet the Author</span>
                </button>
              </div>

              {/* Verified Editorial Quality Note */}
              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-mutedText">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-burgundy" />
                  <span>Verified Public Domain & Original Serials</span>
                </span>
                <span>&middot;</span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-burgundy" />
                  <span>Distraction-Free Reading</span>
                </span>
              </div>
            </div>

            {/* Right Column: Layered Book Covers Showcase */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-[340px] sm:max-w-[380px] h-[340px] sm:h-[400px] flex items-center justify-center select-none">
                
                {/* Left Book (Midground, tilted -4deg, slightly behind) */}
                {heroLeftBook && (
                  <Link
                    to={`/books/${heroLeftBook._id}`}
                    className="absolute left-2 sm:left-4 bottom-6 w-[150px] sm:w-[175px] aspect-[2/3] rounded-xl overflow-hidden shadow-clay-card border-2 border-pink-dusty/40 bg-cream-soft hero-book-left z-10 group"
                    title={`View ${heroLeftBook.title}`}
                  >
                    {heroLeftBook.coverImageUrl ? (
                      <img
                        src={heroLeftBook.coverImageUrl}
                        alt={`Cover of ${heroLeftBook.title}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full p-3 flex flex-col justify-between bg-cream text-center">
                        <span className="font-serif text-[11px] font-bold text-burgundy line-clamp-2">
                          {heroLeftBook.title}
                        </span>
                        <span className="text-[9px] text-mutedText">{heroLeftBook.authorName}</span>
                      </div>
                    )}
                  </Link>
                )}

                {/* Right Book (Midground, tilted +4deg, slightly behind) */}
                {heroRightBook && (
                  <Link
                    to={`/books/${heroRightBook._id}`}
                    className="absolute right-2 sm:right-4 bottom-6 w-[150px] sm:w-[175px] aspect-[2/3] rounded-xl overflow-hidden shadow-clay-card border-2 border-pink-dusty/40 bg-cream-soft hero-book-right z-10 group"
                    title={`View ${heroRightBook.title}`}
                  >
                    {heroRightBook.coverImageUrl ? (
                      <img
                        src={heroRightBook.coverImageUrl}
                        alt={`Cover of ${heroRightBook.title}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full p-3 flex flex-col justify-between bg-cream text-center">
                        <span className="font-serif text-[11px] font-bold text-burgundy line-clamp-2">
                          {heroRightBook.title}
                        </span>
                        <span className="text-[9px] text-mutedText">{heroRightBook.authorName}</span>
                      </div>
                    )}
                  </Link>
                )}

                {/* Center Book (Foreground, upright, prominent) */}
                {heroCenterBook && (
                  <Link
                    to={`/books/${heroCenterBook._id}`}
                    className="relative w-[170px] sm:w-[200px] aspect-[2/3] rounded-2xl overflow-hidden shadow-clay-card-floating border-2 border-pink-dusty/60 bg-cream-soft hero-book-center z-20 group"
                    title={`Featured: ${heroCenterBook.title}`}
                  >
                    {heroCenterBook.coverImageUrl ? (
                      <img
                        src={heroCenterBook.coverImageUrl}
                        alt={`Cover of ${heroCenterBook.title}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-cream via-pink-blush/30 to-cream text-center">
                        <span className="font-serif text-xs font-bold text-burgundy">
                          {heroCenterBook.title}
                        </span>
                        <span className="text-[10px] text-mutedText">{heroCenterBook.authorName}</span>
                      </div>
                    )}

                    {/* Bookmark Ribbon on Center Book */}
                    <div className="absolute top-0 right-3 w-5 h-8 bg-burgundy rounded-b shadow-sm z-30" />
                  </Link>
                )}

                {/* Floating Editorial Badge (Unobscuring Anchor) */}
                {heroCenterBook && (
                  <Link
                    to={`/books/${heroCenterBook._id}`}
                    className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full clay-surface-floating bg-cream-light border border-pink-dusty/60 text-[11px] font-semibold text-burgundy shadow-md hover:bg-pink-blush/40 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3 h-3 text-burgundy shrink-0" />
                    <span>Featured Work: {heroCenterBook.title}</span>
                  </Link>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────────────────
          SECTION 3: SEARCH & COMPACT GENRE SHORTCUTS
          ──────────────────────────────────────────────────────────── */}
      <section id="search" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Prominent Search Bar */}
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-center">
            <div className="absolute left-4.5 pointer-events-none text-burgundy/60">
              <Search className="w-5 h-5" />
            </div>
            <input
              id="search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search library by title, author, or keyword (e.g., Jane Austen, Gothic Horror)..."
              className="w-full clay-input pl-12 pr-11 py-3.5 text-sm sm:text-base placeholder:text-mutedText/70 bg-cream-light/95 border-pink-dusty/50 focus:border-burgundy focus:ring-2 focus:ring-burgundy/20 rounded-2xl shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 p-1.5 rounded-full text-mutedText hover:text-burgundy hover:bg-pink-blush/60 transition-colors"
                aria-label="Clear search query"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Compact Genre Filter Chips */}
        <div id="genres" className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-burgundy" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-mutedText">
                Browse by Genre
              </h2>
            </div>
            {isFiltering && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedGenre('All');
                }}
                className="text-xs font-semibold text-burgundy hover:underline inline-flex items-center gap-1"
              >
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => setSelectedGenre('All')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                selectedGenre === 'All'
                  ? 'clay-btn-primary bg-burgundy text-white shadow-xs'
                  : 'clay-pill bg-cream-light hover:bg-pink-blush/50 text-mainText/80 border border-pink-dusty/40'
              }`}
            >
              All Works
            </button>
            {genres.map((genre) => (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  selectedGenre === genre
                    ? 'clay-btn-primary bg-burgundy text-white shadow-xs'
                    : 'clay-pill bg-cream-light hover:bg-pink-blush/50 text-mainText/80 border border-pink-dusty/40'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ────────────────────────────────────────────────────────────
          CONDITIONAL CATALOG VIEW:
          When searching/filtering -> Renders Catalog Results
          When default -> Renders Curated Section + Chronological Archive
          ──────────────────────────────────────────────────────────── */}
      {isFiltering ? (
        /* Catalog Results View */
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-pink-dusty/35">
            <div>
              <h2 className="font-serif text-2xl font-bold text-burgundy">
                Catalog Results
              </h2>
              <p className="text-xs text-mutedText mt-0.5">
                {loading
                  ? 'Searching library archives...'
                  : `Showing ${books.length} ${books.length === 1 ? 'volume' : 'volumes'} ${
                      selectedGenre !== 'All' ? `in "${selectedGenre}"` : ''
                    } ${debouncedSearch ? `matching "${debouncedSearch}"` : ''}`}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <BookCardSkeleton key={i} />
              ))}
            </div>
          ) : books.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {books.map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          ) : (
            /* Friendly Literary Empty State */
            <div className="max-w-md mx-auto my-12 p-8 text-center clay-surface-floating bg-cream-light border border-pink-dusty/40 rounded-3xl space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-blush to-pink-dusty/40 flex items-center justify-center text-burgundy shadow-clay-badge border border-pink-dusty/50">
                <Library className="w-7 h-7 text-burgundy" />
              </div>
              <h3 className="font-serif text-xl font-bold text-burgundy">
                No Volumes Found
              </h3>
              <p className="text-xs text-mutedText leading-relaxed">
                We could not find any cataloged books matching your search. Try adjusting your query or exploring another literary genre.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedGenre('All');
                }}
                className="clay-btn-secondary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5 text-burgundy" />
                <span>Reset Search & Filters</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        /* Default Editorial Flow: Curated Feature + Companions + Archive */
        <div className="space-y-16 sm:space-y-20">
          
          {/* ────────────────────────────────────────────────────────────
              SECTION 4: ONE CURATED EDITORIAL BOOK FEATURE + COMPANIONS
              ──────────────────────────────────────────────────────────── */}
          <section id="curated" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="pb-3 border-b border-pink-dusty/35">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-burgundy">
                Picked for Your Next Read
              </h2>
              <p className="text-xs text-mutedText mt-0.5">
                Handpicked by our curators for their timeless prose and captivating worlds.
              </p>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2">
                  <BookCardSkeleton />
                </div>
                <div>
                  <BookCardSkeleton />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* Lead Editorial Feature (Expanded Spotlight) */}
                {leadBook && (
                  <div className="lg:col-span-7 clay-surface-floating bg-cream-light/95 border border-pink-dusty/40 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6 shadow-clay-card">
                    {/* Cover Image */}
                    <div className="w-full sm:w-[200px] shrink-0">
                      <div className="relative aspect-[2/3] rounded-2xl overflow-hidden shadow-inner border border-pink-dusty/40 bg-cream-soft">
                        {leadBook.coverImageUrl ? (
                          <img
                            src={leadBook.coverImageUrl}
                            alt={`Cover of ${leadBook.title}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full p-4 flex flex-col justify-between bg-cream text-center">
                            <span className="font-serif text-xs font-bold text-burgundy">
                              {leadBook.title}
                            </span>
                            <span className="text-[10px] text-mutedText">{leadBook.authorName}</span>
                          </div>
                        )}
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-burgundy text-white border border-burgundy shadow-xs">
                          <Feather className="w-2.5 h-2.5" />
                          <span>Curator's Pick</span>
                        </span>
                      </div>
                    </div>

                    {/* Metadata & Curated Excerpt */}
                    <div className="flex flex-col justify-between space-y-4 flex-1">
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {leadBook.genres?.slice(0, 2).map((genre) => (
                            <span
                              key={genre}
                              className="text-[11px] font-medium text-burgundy bg-pink-blush/60 px-2.5 py-0.5 rounded-md border border-pink-dusty/40"
                            >
                              {genre}
                            </span>
                          ))}
                        </div>

                        <h3 className="font-serif text-2xl font-bold text-burgundy-dark leading-tight">
                          {leadBook.title}
                        </h3>

                        {leadBook.subtitle && (
                          <p className="text-xs font-serif italic text-mutedText">
                            {leadBook.subtitle}
                          </p>
                        )}

                        <p className="text-xs text-mainText/80">
                          by <span className="font-semibold text-burgundy">{leadBook.authorName}</span>
                        </p>

                        <p className="text-xs text-mutedText line-clamp-3 leading-relaxed mt-2">
                          {leadBook.description}
                        </p>
                      </div>

                      <div className="pt-2 flex items-center justify-between">
                        <span className="text-[11px] text-mutedText font-medium">
                          {leadBook.stats?.chapterCount > 0
                            ? `${leadBook.stats.chapterCount} Chapter Available`
                            : 'Complete Unabridged Edition'}
                        </span>
                        <Link
                          to={`/books/${leadBook._id}`}
                          className="clay-btn-primary px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <span>Read Book</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}

                {/* Companion Shelf (Remaining Seed Books — Zero Duplication) */}
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6">
                  {companionBooks.map((book) => (
                    <BookCard key={book._id} book={book} />
                  ))}
                </div>

              </div>
            )}
          </section>

          {/* ────────────────────────────────────────────────────────────
              SECTION 5: RECENTLY ADDED / CHRONOLOGICAL ARCHIVE STATE
              ──────────────────────────────────────────────────────────── */}
          <section id="recent" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="pb-3 border-b border-pink-dusty/35 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-burgundy">
                  Fresh from the Shelves
                </h2>
                <p className="text-xs text-mutedText mt-0.5">
                  Chronologically cataloged editions and newly inscribed serials.
                </p>
              </div>
            </div>

            {overflowBooks.length > 0 ? (
              /* When more books exist in the database (N > 3), display them here */
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {overflowBooks.map((book) => (
                  <BookCard key={book._id} book={book} />
                ))}
              </div>
            ) : (
              /* Small-Catalog Chronological Archive View (0% Book Duplication) */
              <div className="clay-surface bg-cream-light/80 border border-pink-dusty/35 rounded-3xl p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {books.map((b) => {
                    const pubYear = b.publishedAt ? new Date(b.publishedAt).getFullYear() : '2026';
                    return (
                      <div
                        key={b._id}
                        className="p-4 rounded-2xl bg-cream-soft/60 border border-pink-dusty/30 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy bg-pink-blush/60 px-2 py-0.5 rounded border border-pink-dusty/40 inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            <span>{pubYear}</span>
                          </span>
                          <h4 className="font-serif font-bold text-burgundy-dark text-sm line-clamp-1">
                            {b.title}
                          </h4>
                          <p className="text-xs text-mutedText">{b.authorName}</p>
                          <p className="text-[11px] text-mutedText/80 italic line-clamp-1">
                            {b.license}
                          </p>
                        </div>
                        <Link
                          to={`/books/${b._id}`}
                          className="shrink-0 p-2 rounded-xl text-burgundy hover:bg-pink-blush/40 transition-colors"
                          title="Open volume"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-2 text-center text-xs text-mutedText space-y-1">
                  <p>Our curators are continually verifying and digitizing further public-domain volumes.</p>
                  <p className="text-[11px] text-burgundy font-medium">
                    Have an original story to tell? Join as an author to serialize your work on BookHive.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* ────────────────────────────────────────────────────────────
              SECTION 6: COMPACT AUTHOR / STORY SPOTLIGHT
              ──────────────────────────────────────────────────────────── */}
          <section id="spotlight" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="pb-3 border-b border-pink-dusty/35">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-burgundy">
                Author Spotlight
              </h2>
              <p className="text-xs text-mutedText mt-0.5">
                Celebrating master writers and storytellers whose timeless works live in the public domain.
              </p>
            </div>

            <div className="clay-surface-floating bg-cream-light/95 border border-pink-dusty/40 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-clay-card">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
                {/* Monogram Author Initial */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-burgundy-wine to-burgundy-dark flex items-center justify-center text-white font-serif text-2xl font-bold shadow-clay-btn border border-burgundy-wine/40 shrink-0">
                  M
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h3 className="font-serif text-xl font-bold text-burgundy">Mary Wollstonecraft Shelley</h3>
                    <span className="text-[10px] font-semibold text-burgundy bg-pink-blush px-2 py-0.5 rounded-full border border-pink-dusty/40">
                      Gothic Literature Pioneer
                    </span>
                  </div>

                  <p className="text-xs text-mainText/80 max-w-xl leading-relaxed">
                    Visionary English novelist best known for her landmark Gothic masterpiece <span className="font-serif font-bold text-burgundy">Frankenstein; or, The Modern Prometheus</span> (1818), widely celebrated as one of literature's earliest and most enduring science fiction works.
                  </p>

                  <p className="text-[11px] text-mutedText italic">
                    Cataloged from official Project Gutenberg archives in full-text and standard EPUB format.
                  </p>
                </div>
              </div>

              {heroRightBook && (
                <Link
                  to={`/books/${heroRightBook._id}`}
                  className="clay-btn-secondary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2 shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5 text-burgundy" />
                  <span>Explore Her Work</span>
                </Link>
              )}
            </div>
          </section>

          {/* ────────────────────────────────────────────────────────────
              SECTION 7: READER SIGNUP INVITATION FOR GUESTS
              ──────────────────────────────────────────────────────────── */}
          {!user && (
            <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="clay-surface bg-gradient-to-r from-cream-light via-cream to-pink-blush/30 border border-pink-dusty/40 rounded-3xl p-8 sm:p-10 text-center space-y-4 shadow-clay-card">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold clay-pill bg-pink-blush/60 border border-pink-dusty/50 text-burgundy">
                  <BookOpen className="w-3.5 h-3.5 text-burgundy" />
                  <span>Begin Your Reading Journey</span>
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-burgundy-dark">
                  Keep track of every chapter.
                </h3>

                <p className="text-sm text-mainText/80 max-w-lg mx-auto leading-relaxed">
                  Join BookHive to bookmark your place between pages, follow independent authors, and immerse yourself in literature.
                </p>

                <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to="/register"
                    className="clay-btn-primary px-6 py-3 text-sm font-semibold shadow-md"
                  >
                    Create Free Account
                  </Link>
                  <Link
                    to="/login"
                    className="clay-btn-secondary px-5 py-3 text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                </div>
              </div>
            </section>
          )}

        </div>
      )}
    </div>
  );
}
