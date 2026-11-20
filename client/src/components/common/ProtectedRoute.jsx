import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, Loader2, BookOpen } from 'lucide-react';

export default function ProtectedRoute({ children, requiredRoles = [] }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-8 h-8 text-burgundy animate-spin" />
        <p className="font-serif text-sm text-mutedText">Opening BookHive archives...</p>
      </div>
    );
  }

  // If not authenticated, prompt login
  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 clay-surface-floating text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-blush to-cream-soft flex items-center justify-center text-burgundy shadow-clay-card border border-clayBorder">
          <BookOpen className="w-7 h-7" />
        </div>
        <h3 className="font-serif text-2xl font-bold text-mainText">Reader Sign-In Required</h3>
        <p className="text-xs text-mutedText leading-relaxed">
          This chapter of BookHive requires an active reading session. Please sign in or join the hive to continue.
        </p>
        <Link
          to="/login"
          state={{ from: location }}
          className="inline-block px-6 py-2.5 clay-btn-primary text-xs font-semibold"
        >
          Sign In Now
        </Link>
      </div>
    );
  }

  // If roles are specified, verify user possesses one of them
  if (requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 clay-surface-floating text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-blush to-cream-soft flex items-center justify-center text-burgundy-wine shadow-clay-card border border-pink-dusty/40">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h3 className="font-serif text-2xl font-bold text-mainText">Author Privilege Required</h3>
        <p className="text-xs text-mutedText leading-relaxed">
          You are currently signed in as a <span className="font-semibold text-burgundy uppercase">{user.role}</span>.
          This section is reserved for verified authors or platform administrators.
        </p>
        <div className="p-3 bg-cream-soft rounded-xl border border-clayBorder text-[11px] text-mutedText shadow-inner">
          Interested in publishing on BookHive? Author privileges will be requestable in Phase 5.
        </div>
      </div>
    );
  }

  return children;
}
