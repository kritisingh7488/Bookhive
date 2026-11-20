import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Outlet } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import BookDetailPage from './pages/BookDetailPage';
import ReaderPage from './pages/ReaderPage';
import MyLibraryPage from './pages/MyLibraryPage';
import AuthorStudioPage from './pages/AuthorStudioPage';
import WritingStudioPage from './pages/WritingStudioPage';
import AuthPage from './pages/AuthPage';
import { AuthProvider } from './context/AuthContext';
import { BookX, ArrowLeft } from 'lucide-react';

function MainLayout() {
  return (
    <div className="flex flex-col min-h-screen bg-cream text-mainText selection:bg-pink-dusty/40 selection:text-burgundy-dark">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto my-24 p-8 text-center clay-surface-floating bg-cream-light border border-pink-dusty/40 space-y-5">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-pink-blush to-pink-dusty/40 flex items-center justify-center text-burgundy shadow-clay-badge border border-pink-dusty/50">
        <BookX className="w-7 h-7 text-burgundy" />
      </div>
      <h2 className="font-serif text-2xl font-bold text-burgundy">Chapter Not Found</h2>
      <p className="text-sm text-mutedText leading-relaxed">
        The page you are looking for has either been moved, uncataloged, or is scheduled for a future development phase.
      </p>
      <Link
        to="/"
        className="clay-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Reading Hall</span>
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Dedicated full-page Auth routes */}
          <Route path="/login" element={<AuthPage defaultMode="login" />} />
          <Route path="/register" element={<AuthPage defaultMode="register" />} />
          <Route path="/signup" element={<AuthPage defaultMode="register" />} />

          {/* Dedicated full-page In-App EPUB Reader */}
          <Route path="/read/:id" element={<ReaderPage />} />

          {/* Dedicated full-page My Library Dashboard */}
          <Route path="/library" element={<MyLibraryPage />} />

          {/* Dedicated full-page Author Studio */}
          <Route path="/studio" element={<AuthorStudioPage />} />
          <Route path="/studio/write/:bookId" element={<WritingStudioPage />} />
          <Route path="/studio/write/:bookId/:chapterId" element={<WritingStudioPage />} />

          {/* Standard Library Layout */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/books/:id" element={<BookDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
