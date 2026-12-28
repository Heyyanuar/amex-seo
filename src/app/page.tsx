'use client';

import { Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BentoDashboard } from '@/components/BentoDashboard';
import { LandingPage } from '@/components/LandingPage';
import { useApp } from '@/components/AppProvider';

export default function HomePage() {
  const { user, authReady } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 rounded-2xl bg-[#0071e3] flex items-center justify-center text-white shadow-lg">
          <Sparkles className="w-5 h-5" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <AppShell>
      <BentoDashboard />
    </AppShell>
  );
}
