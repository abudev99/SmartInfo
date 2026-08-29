import React from 'react';
import { redirect } from 'next/navigation';
import { getSessionUser, toPublicUser } from '@/lib/auth';
import CabinetShell from './cabinet-shell';

export default async function CabinetLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();

  if (!user) {
    redirect('/auth/kirish');
  }

  return <CabinetShell user={toPublicUser(user)}>{children}</CabinetShell>;
}
