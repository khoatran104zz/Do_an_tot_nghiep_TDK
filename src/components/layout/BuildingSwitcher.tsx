'use client';

import React from 'react';
import { useSession } from 'next-auth/react';
import { useBuildingContext } from '@/context/BuildingContext';
import { Building2 } from 'lucide-react';

/**
 * Single-complex architecture: displays a clean read-only badge of the apartment complex.
 * No multi-building dropdown or tenant switching.
 */
export function BuildingSwitcher() {
  const { data: session } = useSession();
  const user = session?.user;
  const { activeBuilding, isLoading } = useBuildingContext();

  if (!user || user.role === 'RESIDENT') return null;

  const isMgr = user.role === 'MANAGER';
  const scopeTitle = isMgr ? 'Ban Quản Lý' : 'Khu vực làm việc';

  return (
    <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 text-xs font-semibold select-none">
      <div className="flex h-5 w-5 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/60 text-blue-600 dark:text-blue-300 text-xs">
        <Building2 className="h-3 w-3" />
      </div>
      <div className="flex flex-col text-left max-w-[200px] truncate">
        <span className="text-[10px] text-slate-400 font-medium leading-tight">
          {scopeTitle}
        </span>
        <span className="font-bold text-slate-900 dark:text-slate-100 truncate text-[11px]">
          {activeBuilding
            ? activeBuilding.name
            : isLoading
            ? 'Đang tải...'
            : 'Chung cư SmartCity Landmark'}
        </span>
      </div>
    </div>
  );
}
