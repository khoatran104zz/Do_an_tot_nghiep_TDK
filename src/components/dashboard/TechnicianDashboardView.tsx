'use client';

import React from 'react';
import Link from 'next/link';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Boxes,
  CalendarClock,
  ArrowRight,
  ClipboardList,
  Bell,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BuildingSwitcher } from '@/components/layout/BuildingSwitcher';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useFeedbacks } from '@/hooks/use-feedbacks';
import { useAssetStats, useMaintenanceSchedules } from '@/hooks/use-assets';
import { formatDate, formatDateTime } from '@/lib/utils';

export function TechnicianDashboardView() {
  const { data: feedbacksRes, isLoading: isTicketsLoading } = useFeedbacks({ limit: 50 });
  const { data: assetStatsRes, isLoading: isAssetStatsLoading } = useAssetStats();
  const { data: schedulesRes, isLoading: isSchedulesLoading } = useMaintenanceSchedules({ limit: 6 });

  const tickets: any[] = feedbacksRes?.data || [];
  const schedules: any[] = schedulesRes?.data || [];
  const assetStats = assetStatsRes?.data || {
    totalAssets: 0,
    operationalCount: 0,
    maintenanceCount: 0,
    brokenCount: 0,
    upcomingMaintenanceCount: 0,
    overdueMaintenanceCount: 0,
  };

  const pendingTickets = tickets.filter((t) => t.status === 'NEW' || t.status === 'ASSIGNED');
  const processingTickets = tickets.filter((t) => t.status === 'PROCESSING');
  const resolvedTickets = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED');
  const activeTickets = tickets
    .filter((t) => t.status === 'NEW' || t.status === 'ASSIGNED' || t.status === 'PROCESSING')
    .slice(0, 6);

  const isLoading = isTicketsLoading || isAssetStatsLoading || isSchedulesLoading;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-slate-200 dark:bg-slate-800 rounded-2xl w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-[#094634] via-[#0F6B4F] to-[#0c5942] text-white shadow-md">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Wrench className="h-6 w-6 text-emerald-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-white">
                Bàn làm việc Kỹ thuật viên
              </h1>
              <Badge className="bg-emerald-500/30 text-emerald-100 font-semibold text-[10px] border border-emerald-400/30">
                Bảo trì & Sự cố
              </Badge>
            </div>
            <p className="text-xs text-emerald-100/80 mt-1">
              Theo dõi phiếu sự cố được giao, tiến độ xử lý, thiết bị và lịch bảo trì định kỳ.
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-1">
            <BuildingSwitcher />
          </div>
        </div>
      </div>

      {/* 4 Real KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Chờ tiếp nhận</span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {pendingTickets.length}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Phiếu mới / vừa phân công</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Đang xử lý</span>
              <div className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {processingTickets.length}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Đã hoàn thành: {resolvedTickets.length} phiếu</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Tài sản cần chú ý</span>
              <div className="h-8 w-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {(assetStats.maintenanceCount || 0) + (assetStats.brokenCount || 0)}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Tổng thiết bị quản lý: {assetStats.totalAssets || 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Lịch bảo trì sắp tới</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <CalendarClock className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {assetStats.upcomingMaintenanceCount || 0}
            </div>
            <p className="text-[11px] text-rose-600 font-medium mt-1">
              Quá hạn: {assetStats.overdueMaintenanceCount || 0} lịch
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Tickets */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <CardTitle className="text-sm font-bold">Sự cố kỹ thuật cần xử lý</CardTitle>
              <CardDescription className="text-xs">Ưu tiên tiếp nhận các phiếu đang mở</CardDescription>
            </div>
            <Link href="/feedbacks">
              <Button size="sm" variant="ghost" className="text-xs gap-1">
                Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {activeTickets.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                Hiện không có sự cố nào cần xử lý.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeTickets.map((t) => (
                  <div key={t.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge type="ticketStatus" status={t.status} />
                        <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                          {t.title}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Căn hộ: <strong>{t.apartment?.code || 'Khu vực chung'}</strong> • {formatDateTime(t.createdAt)}
                      </p>
                    </div>
                    <Link href={`/feedbacks/${t.id}`}>
                      <Button size="sm" variant="outline" className="text-xs shrink-0">
                        Xử lý
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Maintenance Schedules */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <CardTitle className="text-sm font-bold">Lịch bảo dưỡng định kỳ</CardTitle>
              <CardDescription className="text-xs">Theo dõi kế hoạch kiểm tra thiết bị</CardDescription>
            </div>
            <Link href="/maintenance-schedules">
              <Button size="sm" variant="ghost" className="text-xs gap-1">
                Xem lịch <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {schedules.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Chưa có lịch bảo dưỡng nào được tạo.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {schedules.map((sch) => (
                  <div key={sch.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                        {sch.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Thiết bị: <strong>{sch.asset?.name || sch.asset?.code || 'N/A'}</strong> • Hạn: {sch.nextDueDate ? formatDate(sch.nextDueDate) : 'Chưa đặt'}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {sch.status === 'COMPLETED' ? 'Hoàn thành' : sch.status === 'OVERDUE' ? 'Quá hạn' : 'Đang chờ'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link href="/tasks">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <ClipboardList className="h-4 w-4 text-[#0F6B4F]" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Nhiệm vụ của tôi</span>
          </div>
        </Link>
        <Link href="/feedbacks">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Wrench className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Bảo trì & Sự cố</span>
          </div>
        </Link>
        <Link href="/assets">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Boxes className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Tài sản</span>
          </div>
        </Link>
        <Link href="/notifications">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Bell className="h-4 w-4 text-purple-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Thông báo</span>
          </div>
        </Link>
      </div>
    </div>
  );
}
