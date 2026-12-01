/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ProgrammePage } from './pages/ProgrammePage';
import { SpeakersPage } from './pages/SpeakersPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { VenuePage } from './pages/VenuePage';
import { LivePage } from './pages/LivePage';
import { GalleryPage } from './pages/GalleryPage';
import { NewsPage } from './pages/NewsPage';
import { VolunteerPage } from './pages/VolunteerPage';
import { ContactPage } from './pages/ContactPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';

function PlatformShell() {
  const { currentPath, loading, error, refreshBootstrap } = usePlatform();

  if (currentPath.startsWith('/admin')) {
    return <AdminDashboard />;
  }

  const renderPage = () => {
    switch (currentPath) {
      case '/':
        return <HomePage />;
      case '/about':
        return <AboutPage />;
      case '/programme':
        return <ProgrammePage />;
      case '/speakers':
        return <SpeakersPage />;
      case '/registration':
        return <RegistrationPage />;
      case '/venue':
        return <VenuePage />;
      case '/live':
        return <LivePage />;
      case '/gallery':
        return <GalleryPage />;
      case '/news':
        return <NewsPage />;
      case '/volunteer':
        return <VolunteerPage />;
      case '/contact':
        return <ContactPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EA] text-[#172A26]">
      <Navbar />
      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 space-y-6">
            <div className="h-80 bg-[#063C30]/10 rounded-2xl animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-40 bg-white rounded-2xl animate-pulse" />
              <div className="h-40 bg-white rounded-2xl animate-pulse" />
              <div className="h-40 bg-white rounded-2xl animate-pulse" />
            </div>
          </div>
        ) : error ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#063C30]">
              Unable to Load Platform Data
            </h1>
            <p className="text-sm text-[#172A26]/75">{error}</p>
            <button
              onClick={refreshBootstrap}
              className="px-5 py-2.5 bg-[#063C30] text-[#F7F4EA] text-xs font-semibold rounded-lg cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          renderPage()
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PlatformProvider>
        <PlatformShell />
      </PlatformProvider>
    </AuthProvider>
  );
}
