'use client';

import { usePathname } from 'next/navigation';
import WhatsAppButton from '@/components/ui/WhatsAppButton';
import { NetworkStatusProvider } from '@/components/providers/NetworkStatusProvider';
import VisitTracker from './VisitTracker';
import { useSession } from 'next-auth/react';
import { useEffect } from 'react';
import * as gtag from '@/lib/gtag';

interface ClientLayoutProps {
  children: React.ReactNode;
}

export default function ClientLayout({ children }: ClientLayoutProps) {
  const pathname = usePathname();
  const isAdminPage = pathname?.startsWith('/admin');
  const { status } = useSession();

  // Set GA user_type based on auth status
  useEffect(() => {
    const userType = status === 'authenticated' ? 'user' : 'guest';
    try {
      gtag.setUserType(userType as any);
    } catch {}
  }, [status]);

  return (
    <NetworkStatusProvider>
      <VisitTracker />
      {children}
      {!isAdminPage && <WhatsAppButton phoneNumber="+919034366104" />}
    </NetworkStatusProvider>
  );
}