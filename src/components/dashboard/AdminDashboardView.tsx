'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

/**
 * Deprecated in the 5-role model (ADMIN role removed).
 * Kept as a safe stub if referenced by legacy imports.
 */
export function AdminDashboardView() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
        Chế độ quản trị nền tảng không còn khả dụng
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        Hệ thống sử dụng mô hình 5 vai trò với bảng điều khiển Quản lý tòa nhà theo phạm vi được phân công.
      </p>
      <div className="mt-4">
        <Button asChild>
          <Link href="/dashboard">Về Bảng điều khiển</Link>
        </Button>
      </div>
    </div>
  );
}
