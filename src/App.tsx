/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { ErrorBoundary } from './components/ErrorBoundary';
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

function PlatformShell() {
  const { currentPath } = usePlatform();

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
      <main className="flex-1">{renderPage()}</main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PlatformProvider>
          <PlatformShell />
        </PlatformProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
