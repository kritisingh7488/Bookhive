import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, BookOpen, Feather, Sparkles } from 'lucide-react';

export default function BookCard({ book }) {
  const [imageError, setImageError] = useState(false);

  if (!book) return null;

  const {
    _id,
    title,
    subtitle,
    authorName,
    description,
    genres = [],
    coverImageUrl,
    sourceType,
    stats = {},
  } = book;

  // Source tag styling and label
  const getSourceBadge = () => {
    switch (sourceType) {
      case 'bookhive_original':
        return {
          label: 'Original',
          className: 'bg-burgundy text-white border-burgundy shadow-xs',
          icon: Feather,
        };
      case 'public_domain':
        return {
          label: 'Classic',
          className: 'bg-pink-blush text-burgundy-dark border-pink-dusty/60 shadow-xs',
          icon: BookOpen,
        };
      case 'licensed':
        return {
          label: 'Licensed',
          className: 'bg-cream-soft text-burgundy-wine border-pink-dusty/50 shadow-xs',
          icon: Sparkles,
        };
      default:
        return {
          label: 'Book',
          className: 'bg-cream-soft text-mutedText border-pink-dusty/30',
          icon: BookOpen,
        };
    }
  };

  const badge = getSourceBadge();
  const BadgeIcon = badge.icon;
  const rating = stats.averageRating ? Number(stats.averageRating).toFixed(1) : null;
  const chapterCount = stats.chapterCount || (book.chapters ? book.chapters.length : 0);

  return (
    <Link
      to={`/books/${_id}`}
      className="group flex flex-col h-full clay-surface-floating bg-cream-light/90 border border-pink-dusty/35 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-clay-card-floating hover:border-pink-dusty/70 focus:outline-none focus:ring-2 focus:ring-burgundy/40"
    >
      {/* Book Cover Container with 2:3 aspect ratio */}
      <div className="relative w-full aspect-[2/3] rounded-xl overflow-hidden mb-4 bg-cream-soft border border-pink-dusty/30 shadow-inner group-hover:shadow-md transition-shadow">
        {coverImageUrl && !imageError ? (
          <img
            src={coverImageUrl}
            alt={`Cover of ${title}`}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        ) : (
          /* Fallback Parchment / Leather Book Cover */
          <div className="w-full h-full flex flex-col justify-between p-4 bg-gradient-to-br from-cream-soft via-pink-blush/40 to-cream border border-pink-dusty/40 text-center select-none">
            <div className="flex justify-center">
              <div className="w-8 h-8 rounded-full bg-burgundy/10 flex items-center justify-center text-burgundy border border-burgundy/20">
                <BookOpen className="w-4 h-4 text-burgundy" />
              </div>
            </div>
            <div>
              <p className="font-serif font-bold text-burgundy text-sm line-clamp-3 leading-tight">
                {title}
              </p>
              <div className="w-8 h-0.5 bg-pink-dusty/50 mx-auto my-2" />
              <p className="text-[11px] text-mutedText font-medium italic line-clamp-1">
                {authorName}
              </p>
            </div>
            <div className="text-[10px] text-burgundy/60 uppercase tracking-widest font-serif">
              BookHive Edition
            </div>
          </div>
        )}

        {/* Source Badge overlay */}
        <div className="absolute top-2.5 right-2.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border ${badge.className}`}
          >
            <BadgeIcon className="w-2.5 h-2.5" />
            <span>{badge.label}</span>
          </span>
        </div>
      </div>

      {/* Book Metadata */}
      <div className="flex flex-col flex-1 justify-between space-y-3">
        <div>
          {/* Genre Chips (Up to 2) */}
          <div className="flex flex-wrap gap-1.5 mb-2">
            {genres.slice(0, 2).map((genre) => (
              <span
                key={genre}
                className="text-[11px] font-medium text-burgundy-wine bg-pink-blush/50 px-2 py-0.5 rounded-md border border-pink-dusty/40"
              >
                {genre}
              </span>
            ))}
            {genres.length > 2 && (
              <span className="text-[10px] text-mutedText self-center">
                +{genres.length - 2}
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="font-serif text-lg font-bold text-burgundy-dark group-hover:text-burgundy transition-colors line-clamp-2 leading-snug">
            {title}
          </h3>

          {/* Subtitle if available */}
          {subtitle && (
            <p className="text-xs text-mutedText italic line-clamp-1 mt-0.5">
              {subtitle}
            </p>
          )}

          {/* Author */}
          <p className="text-xs font-medium text-mainText/80 mt-1">
            by <span className="text-burgundy font-semibold">{authorName}</span>
          </p>

          {/* Short Synopsis */}
          <p className="text-xs text-mutedText mt-2 line-clamp-2 leading-relaxed">
            {description}
          </p>
        </div>

        {/* Card Footer: Rating & Chapter stats */}
        <div className="pt-3 border-t border-pink-dusty/30 flex items-center justify-between text-xs text-mutedText font-medium">
          <div className="flex items-center gap-1">
            {rating ? (
              <>
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span className="font-bold text-burgundy-dark">{rating}</span>
                {stats.ratingCount ? (
                  <span className="text-[11px] text-mutedText">({stats.ratingCount})</span>
                ) : null}
              </>
            ) : (
              <span className="text-[11px] text-burgundy-wine/80 italic font-serif">
                Unrated
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[11px] text-mutedText">
            <BookOpen className="w-3 h-3 text-pink-dusty" />
            <span>
              {chapterCount > 0 ? `${chapterCount} ${chapterCount === 1 ? 'Chapter' : 'Chapters'}` : 'Tome'}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
