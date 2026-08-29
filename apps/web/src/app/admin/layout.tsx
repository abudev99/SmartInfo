import React from 'react';
import { redirect } from 'next/navigation';
import { getSessionUser, toPublicUser } from '@/lib/auth';
import AdminShell from './admin-shell';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    redirect('/auth/kirish');
  }
  if (user.role !== 'ADMIN') {
    redirect('/cabinet');
  }

  return <AdminShell user={toPublicUser(user)}>{children}</AdminShell>;
}
