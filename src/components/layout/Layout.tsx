'use client';

import { useState } from 'react';
import Header from './Header';
import Footer from './Footer';
import MobileMenu from './MobileMenu';

interface LayoutProps {
  children: React.ReactNode;
  /** Show the horizontal nav bar under the logo on mobile (hidden from md up). */
  showMobileNav?: boolean;
}

export default function Layout({ children, showMobileNav = false }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col">
      <Header onMobileMenuClick={() => setIsMobileMenuOpen(true)} showMobileNav={showMobileNav} />
      <MobileMenu 
        isOpen={isMobileMenuOpen} 
        onClose={() => setIsMobileMenuOpen(false)} 
      />
      <main className={`flex-1 ${showMobileNav ? 'pt-[7rem] md:pt-16' : 'pt-16'}`}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
