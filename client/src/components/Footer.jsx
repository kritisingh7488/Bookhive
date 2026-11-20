import React from 'react';
import { ShieldCheck, Heart, BookOpen, Compass, Clock, Feather } from 'lucide-react';

export default function Footer() {
  const scrollToAnchor = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="bg-cream-soft/80 border-t border-pink-dusty/40 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand & Mission */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center space-x-2.5">
              <span className="text-xl">🐝</span>
              <span className="font-serif text-2xl font-bold text-burgundy">BookHive</span>
            </div>
            <p className="text-sm text-mainText/80 max-w-sm leading-relaxed">
              A serene digital library and author sanctuary. Read timeless literature freely, support original independent serials, and discover stories that stay with you.
            </p>
            <div className="flex items-center gap-2 text-xs text-burgundy font-medium pt-1">
              <ShieldCheck className="w-4 h-4 text-burgundy shrink-0" />
              <span>Dedicated to transparent copyright compliance & public domain preservation</span>
            </div>
          </div>

          {/* Library Directory */}
          <div>
            <h4 className="font-serif text-sm font-semibold text-burgundy uppercase tracking-wider mb-3">
              Library Directory
            </h4>
            <ul className="space-y-2.5 text-xs text-mutedText">
              <li>
                <button
                  onClick={() => scrollToAnchor('curated')}
                  className="hover:text-burgundy transition-colors text-left flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-pink-dusty" />
                  <span>Curated Selection</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToAnchor('genres')}
                  className="hover:text-burgundy transition-colors text-left flex items-center gap-1.5"
                >
                  <Compass className="w-3.5 h-3.5 text-pink-dusty" />
                  <span>Browse by Genre</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToAnchor('recent')}
                  className="hover:text-burgundy transition-colors text-left flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5 text-pink-dusty" />
                  <span>Library Archive</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => scrollToAnchor('spotlight')}
                  className="hover:text-burgundy transition-colors text-left flex items-center gap-1.5"
                >
                  <Feather className="w-3.5 h-3.5 text-pink-dusty" />
                  <span>Author Spotlight</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Licensing & Public Domain Information */}
          <div>
            <h4 className="font-serif text-sm font-semibold text-burgundy uppercase tracking-wider mb-3">
              Licensing & Rights
            </h4>
            <p className="text-xs text-mutedText leading-relaxed">
              All classic volumes in the BookHive archives are verified public-domain editions published prior to 1928. Original serialized works are protected under Creative Commons or All Rights Reserved by their inscribed authors.
            </p>
          </div>
        </div>

        {/* Bottom Bar with Discreet Status Link */}
        <div className="pt-6 border-t border-pink-dusty/35 flex flex-col sm:flex-row items-center justify-between text-xs text-mutedText gap-4">
          <p>© {new Date().getFullYear()} BookHive. Built with the JavaScript MERN stack.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              Crafted for book lovers
            </span>
            <span>&middot;</span>
            <a
              href="/api/health"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-mutedText/70 hover:text-burgundy transition-colors underline decoration-dotted"
              title="System Diagnostics & API Connectivity"
            >
              System Diagnostics
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
