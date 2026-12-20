import React from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import Footer from './components/Footer';
import Header from './components/Header';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import EventDetailPage from './pages/EventDetailPage';
import EventFormPage from './pages/EventFormPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import MyEventsPage from './pages/MyEventsPage';
import MyFavoritesPage from './pages/MyFavoritesPage';
import MyRegistrationsPage from './pages/MyRegistrationsPage';
import NotFoundPage from './pages/NotFoundPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

function EventFormRoute() {
  const { id } = useParams();
  return <EventFormPage key={id || 'new'} />;
}

export default function App() {
  return (
    <AuthProvider>
      <div className="app-shell">
        <Header />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/events/new" element={<Protected><EventFormRoute /></Protected>} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/edit" element={<Protected><EventFormRoute /></Protected>} />
            <Route
              path="/me/registrations"
              element={
                <Protected>
                  <MyRegistrationsPage />
                </Protected>
              }
            />
            <Route
              path="/me/events"
              element={
                <Protected>
                  <MyEventsPage />
                </Protected>
              }
            />
            <Route
              path="/me/favorites"
              element={
                <Protected>
                  <MyFavoritesPage />
                </Protected>
              }
            />
            <Route
              path="/profile"
              element={
                <Protected>
                  <ProfilePage />
                </Protected>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </AuthProvider>
  );
}
