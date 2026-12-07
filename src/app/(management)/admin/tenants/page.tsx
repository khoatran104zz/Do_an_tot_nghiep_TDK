'use client';

import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function RemovedAdminTenantsPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border border-border rounded-2xl p-6 text-center space-y-4 shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-foreground">
          Phân hệ Quản trị Nền tảng đã được loại bỏ
        </h1>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Hệ thống K-Home hiện vận hành theo mô hình 5 vai trò chuẩn mực (MANAGER, STAFF_TECHNICIAN, STAFF_SECURITY, STAFF_RECEPTIONIST, RESIDENT).
        </p>
        <Link href="/dashboard" className="inline-block">
          <Button className="bg-[#0F6B4F] hover:bg-[#0d5941] text-white gap-2 text-xs">
            <ArrowLeft className="w-4 h-4" />
            Quay về Bàn làm việc
          </Button>
        </Link>
      </div>
    </div>
  );
}
