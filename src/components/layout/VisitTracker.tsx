'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { recordVisit } from '@/app/visits';
import { trackEvent } from '@/lib/analytics';
import * as gtag from '@/lib/gtag';

export default function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // Existing daily visit counter
    recordVisit();
  }, []);

  useEffect(() => {
    if (pathname) {
      trackEvent('page_view', { page: pathname });
      // GA4 pageview
      try {
        gtag.pageview({});
      } catch {}
    }
  }, [pathname]);

  return null;
}