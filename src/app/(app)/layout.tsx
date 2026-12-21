import type { ReactNode } from 'react';
import { requireUser } from '../_lib/session';
import { AppNav } from './_components/AppNav';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="desk:pl-60 min-h-dvh">
      <AppNav username={user.username} />
      <main className="desk:px-8 desk:pt-8 desk:pb-12 mx-auto w-full max-w-3xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  );
}
