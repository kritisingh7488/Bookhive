import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  BookOpen, 
  Star, 
  Feather, 
  Sparkles, 
  Clock, 
  ShieldCheck, 
  Calendar, 
  Eye, 
  CheckCircle2,
  Bookmark,
  Share2,
  Download,
  ExternalLink,
  FileText
} from 'lucide-react';
import { fetchBookById } from '../services/bookService';

export default function BookDetailPage() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [readingNotice, setReadingNotice] = useState(null);

  useEffect(() => {
    async function loadBook() {
      setLoading(true);
      const res = await fetchBookById(id);
      if (res.success && res.book) {
        setBook(res.book);
        setError(null);
      } else {
        setError(res.error || 'Book could not be found');
        setBook(null);
      }
      setLoading(false);
    }

    if (id) {
      loadBook();
      window.scrollTo(0, 0);
    }
  }, [id]);

  const handleStartReading = (chapterTitle = null) => {
    setReadingNotice(
      chapterTitle 
        ? `Opening "${chapterTitle}" in reading mode... (Phase 4 In-App Reader arriving in the next milestone!)`
        : `Opening book... (Phase 4 In-App Reader arriving in the next milestone!)`
    );
    setTimeout(() => {
      setReadingNotice(null);
    }, 4500);
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse space-y-8">
        <div className="h-6 w-32 bg-pink-blush/60 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="aspect-[2/3] bg-pink-blush/50 rounded-2xl" />
          <div className="md:col-span-2 space-y-4">
            <div className="h-8 w-3/4 bg-pink-blush/70 rounded" />
            <div className="h-5 w-1/2 bg-pink-blush/40 rounded" />
            <div className="h-4 w-1/3 bg-pink-blush/40 rounded" />
            <div className="h-28 bg-pink-blush/30 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 text-center clay-surface-floating bg-cream-light border border-pink-dusty/40 space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-blush to-pink-dusty/40 flex items-center justify-center text-burgundy shadow-clay-badge border border-pink-dusty/50">
          <BookOpen className="w-7 h-7 text-burgundy" />
        </div>
        <h2 className="font-serif text-2xl font-bold text-burgundy">Book Not Available</h2>
        <p className="text-sm text-mutedText leading-relaxed">
          {error || 'This book could not be located in the BookHive archives.'}
        </p>
        <Link
          to="/"
          className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Catalog</span>
        </Link>
      </div>
    );
  }

  const {
    title,
    subtitle,
    authorName,
    description,
    genres = [],
    coverImageUrl,
    sourceType,
    license,
    publishedAt,
    stats = {},
    chapters = [],
    formats = [],
    gutenbergId,
    sourceUrl,
    rights,
    subjects = [],
    locc = [],
  } = book;

  const epubFormat = formats.find((f) => f.formatType === 'epub');
  const htmlFormat = formats.find((f) => f.formatType === 'html');
  const txtFormat = formats.find((f) => f.formatType === 'txt');

  const formattedDate = publishedAt
    ? new Date(publishedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
      })
    : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-10">
      {/* Breadcrumb Navigation */}
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-burgundy hover:text-burgundy-wine transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Library Catalog</span>
        </Link>
      </div>

      {/* Reader Notice Toast */}
      {readingNotice && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md p-4 rounded-2xl clay-surface-floating bg-burgundy text-white border border-burgundy-wine shadow-2xl flex items-start gap-3 animate-fade-in">
          <Bookmark className="w-5 h-5 text-pink-blush shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-pink-blush">Reading Sanctuary</p>
            <p className="text-xs text-white/90 mt-0.5 leading-relaxed">{readingNotice}</p>
          </div>
        </div>
      )}

      {/* Hero Overview: Cover, Metadata, Synopsis */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Cover Column */}
        <div className="md:col-span-4 lg:col-span-4 flex flex-col items-center">
          <div className="relative w-full max-w-[320px] aspect-[2/3] rounded-2xl overflow-hidden shadow-clay-card-floating border-2 border-pink-dusty/40 bg-cream-soft">
            {coverImageUrl ? (
              <img
                src={coverImageUrl}
                alt={`Cover of ${title}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-cream-soft via-pink-blush/30 to-cream text-center select-none">
                <div className="w-10 h-10 mx-auto rounded-full bg-burgundy/10 flex items-center justify-center text-burgundy border border-burgundy/20">
                  <BookOpen className="w-5 h-5 text-burgundy" />
                </div>
                <div>
                  <h2 className="font-serif font-bold text-burgundy text-xl leading-tight">
                    {title}
                  </h2>
                  <div className="w-12 h-0.5 bg-pink-dusty/60 mx-auto my-3" />
                  <p className="text-sm text-mutedText italic">{authorName}</p>
                </div>
                <p className="text-[11px] text-burgundy/70 uppercase tracking-widest font-serif">
                  BookHive Folio
                </p>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="w-full max-w-[320px] mt-6 space-y-3">
            {epubFormat || chapters.length > 0 ? (
              <Link
                to={`/read/${id}`}
                className="w-full clay-btn-primary flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold shadow-md"
              >
                <BookOpen className="w-4 h-4" />
                <span>Read Book</span>
              </Link>
            ) : (
              <button
                disabled
                className="w-full clay-btn-primary flex items-center justify-center gap-2 py-3 px-6 text-sm font-semibold opacity-60 cursor-not-allowed"
              >
                <BookOpen className="w-4 h-4" />
                <span>Reading Edition Coming Soon</span>
              </button>
            )}

            {epubFormat && (
              <a
                href={epubFormat.localPath ? `/${epubFormat.localPath}` : epubFormat.sourceUrl}
                download
                className="w-full clay-btn-secondary flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5 text-burgundy" />
                <span>
                  Download EPUB {epubFormat.fileSize ? `(${(epubFormat.fileSize / 1024).toFixed(0)} KB)` : ''}
                </span>
              </a>
            )}

            <button
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href);
                setReadingNotice('Book link copied to clipboard!');
                setTimeout(() => setReadingNotice(null), 3000);
              }}
              className="w-full clay-btn-secondary flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-medium"
            >
              <Share2 className="w-3.5 h-3.5 text-burgundy" />
              <span>Share Book</span>
            </button>
          </div>
        </div>

        {/* Details Column */}
        <div className="md:col-span-8 lg:col-span-8 space-y-6">
          {/* Badges row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold clay-pill bg-pink-blush/70 border border-pink-dusty/60 text-burgundy shadow-xs">
              {sourceType === 'bookhive_original' ? (
                <>
                  <Feather className="w-3.5 h-3.5 text-burgundy" />
                  <span>BookHive Original</span>
                </>
              ) : sourceType === 'public_domain' ? (
                <>
                  <BookOpen className="w-3.5 h-3.5 text-burgundy" />
                  <span>Public Domain Classic</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-burgundy" />
                  <span>Curated Work</span>
                </>
              )}
            </span>

            {formattedDate && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-cream-soft border border-pink-dusty/35 text-mutedText">
                <Calendar className="w-3 h-3 text-pink-dusty" />
                <span>First Published: {formattedDate}</span>
              </span>
            )}
          </div>

          {/* Title & Subtitle */}
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-burgundy-dark tracking-tight leading-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-lg text-mutedText font-serif italic mt-1.5">
                {subtitle}
              </p>
            )}
            <p className="text-base text-mainText/80 mt-2">
              Authored by <span className="font-serif font-bold text-burgundy text-lg">{authorName}</span>
            </p>
          </div>

          {/* Stats Summary Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 px-4 rounded-2xl clay-surface-soft bg-cream-soft/80 border border-pink-dusty/35">
            <div className="text-center sm:text-left">
              <span className="text-[11px] uppercase tracking-wider text-mutedText block font-medium">Rating</span>
              <div className="flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span className="font-serif font-bold text-burgundy-dark text-base">
                  {stats.averageRating ? Number(stats.averageRating).toFixed(1) : 'New'}
                </span>
                {stats.ratingCount ? (
                  <span className="text-xs text-mutedText">({stats.ratingCount})</span>
                ) : null}
              </div>
            </div>

            <div className="text-center sm:text-left">
              <span className="text-[11px] uppercase tracking-wider text-mutedText block font-medium">Chapters</span>
              <p className="font-serif font-bold text-burgundy-dark text-base mt-0.5">
                {chapters.length || stats.chapterCount || 0}
              </p>
            </div>

            <div className="text-center sm:text-left">
              <span className="text-[11px] uppercase tracking-wider text-mutedText block font-medium">Readers</span>
              <p className="font-serif font-bold text-burgundy-dark text-base mt-0.5">
                {stats.readCount || 0}
              </p>
            </div>

            <div className="text-center sm:text-left">
              <span className="text-[11px] uppercase tracking-wider text-mutedText block font-medium">License</span>
              <p className="text-xs font-semibold text-burgundy line-clamp-1 mt-1" title={license}>
                {license || 'All Rights Reserved'}
              </p>
            </div>
          </div>

          {/* Genre Chips */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-mutedText mb-2">Genres</h3>
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <span
                  key={genre}
                  className="px-3 py-1 rounded-xl text-xs font-medium text-burgundy-wine bg-pink-blush/60 border border-pink-dusty/40"
                >
                  {genre}
                </span>
              ))}
            </div>
          </div>

          {/* Synopsis */}
          <div className="space-y-3 pt-2">
            <h3 className="font-serif text-xl font-bold text-burgundy">Synopsis</h3>
            <div className="text-sm sm:text-base text-mainText/90 leading-relaxed font-sans space-y-3 bg-cream-light/60 p-5 rounded-2xl border border-pink-dusty/30 clay-surface">
              {description.split('\n\n').map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chapters Table of Contents */}
      <section className="pt-8 border-t border-pink-dusty/40 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-pink-blush/70 flex items-center justify-center text-burgundy shadow-clay-badge border border-pink-dusty/50">
                <BookOpen className="w-4 h-4 text-burgundy" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-burgundy">Table of Contents</h2>
            </div>
            <p className="text-xs text-mutedText mt-1">
              {chapters.length} published {chapters.length === 1 ? 'chapter' : 'chapters'} available for reading
            </p>
          </div>
        </div>

        {chapters.length === 0 ? (
          formats.length > 0 ? (
            <div className="space-y-4">
              <div className="p-6 sm:p-8 rounded-2xl clay-surface-soft bg-cream-light/95 border border-pink-dusty/40 space-y-4">
                <div className="flex items-center gap-2 text-burgundy">
                  <ShieldCheck className="w-5 h-5 text-burgundy" />
                  <h3 className="font-serif font-bold text-lg">Complete Unabridged Public Domain Edition</h3>
                </div>
                <p className="text-xs sm:text-sm text-mainText/80 leading-relaxed">
                  This work is preserved in full in the public domain and indexed directly from Project Gutenberg archives (eBook #{gutenbergId || 'Catalog'}). Available in multiple verified formats for reading, research, and offline archiving.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {epubFormat && (
                    <a
                      href={epubFormat.localPath ? `/${epubFormat.localPath}` : epubFormat.sourceUrl}
                      download
                      className="p-3.5 rounded-xl bg-cream border border-pink-dusty/50 hover:border-burgundy/50 flex items-center justify-between group transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <Download className="w-4 h-4 text-burgundy group-hover:scale-110 transition-transform" />
                        <div>
                          <p className="text-xs font-bold text-burgundy">Standard EPUB</p>
                          <p className="text-[10px] text-mutedText">
                            {epubFormat.fileSize ? `${(epubFormat.fileSize / 1024).toFixed(0)} KB • E-reader ready` : 'E-reader ready'}
                          </p>
                        </div>
                      </div>
                    </a>
                  )}

                  {htmlFormat && (
                    <a
                      href={htmlFormat.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-xl bg-cream border border-pink-dusty/50 hover:border-burgundy/50 flex items-center justify-between group transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <ExternalLink className="w-4 h-4 text-burgundy group-hover:scale-110 transition-transform" />
                        <div>
                          <p className="text-xs font-bold text-burgundy">Web Edition</p>
                          <p className="text-[10px] text-mutedText">HTML with images</p>
                        </div>
                      </div>
                    </a>
                  )}

                  {txtFormat && (
                    <a
                      href={txtFormat.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-xl bg-cream border border-pink-dusty/50 hover:border-burgundy/50 flex items-center justify-between group transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-burgundy group-hover:scale-110 transition-transform" />
                        <div>
                          <p className="text-xs font-bold text-burgundy">Plain Text</p>
                          <p className="text-[10px] text-mutedText">UTF-8 archive</p>
                        </div>
                      </div>
                    </a>
                  )}
                </div>

                {subjects.length > 0 && (
                  <div className="pt-3 border-t border-pink-dusty/30">
                    <p className="text-[11px] font-semibold text-mutedText uppercase tracking-wider mb-1.5">
                      Library of Congress Subjects
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {subjects.map((s, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] text-mutedText bg-cream-soft px-2.5 py-0.5 rounded-md border border-pink-dusty/30"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center clay-surface bg-cream-light rounded-2xl border border-pink-dusty/30">
              <p className="text-sm text-mutedText">
                No chapters have been released for this volume yet.
              </p>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {chapters.map((chapter) => {
              const estReadTime = Math.max(1, Math.ceil((chapter.wordCount || 300) / 200));

              return (
                <div
                  key={chapter.chapterNumber}
                  className="clay-surface-soft bg-cream-light/95 border border-pink-dusty/30 hover:border-pink-dusty/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:-translate-y-0.5"
                >
                  <div className="flex items-start sm:items-center gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-pink-blush/60 border border-pink-dusty/50 flex items-center justify-center text-burgundy font-serif font-bold text-sm shrink-0">
                      {chapter.chapterNumber}
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-burgundy-dark text-base">
                        {chapter.title}
                      </h4>
                      <div className="flex items-center gap-3 text-xs text-mutedText mt-0.5">
                        {chapter.wordCount > 0 && (
                          <span>{chapter.wordCount.toLocaleString()} words</span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-pink-dusty" />
                          <span>~{estReadTime} min read</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartReading(chapter.title)}
                    className="self-start sm:self-auto clay-btn-secondary text-xs px-4 py-2 font-semibold inline-flex items-center gap-1.5"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-burgundy" />
                    <span>Read Chapter</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
