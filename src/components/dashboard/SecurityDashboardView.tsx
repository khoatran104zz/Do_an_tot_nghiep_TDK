'use client';

import React from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  ArrowDownRight,
  ArrowUpRight,
  UserCheck,
  Clock,
  QrCode,
  Compass,
  KeyRound,
  ArrowRight,
  Car,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BuildingSwitcher } from '@/components/layout/BuildingSwitcher';
import { useParkingOccupancy, useGateLogs } from '@/hooks/use-parking';
import { useVisitorStats, useVisitorPasses } from '@/hooks/use-visitors';
import { formatDateTime } from '@/lib/utils';

export function SecurityDashboardView() {
  const { data: occupancyRes, isLoading: isOccLoading } = useParkingOccupancy();
  const { data: gateLogsRes, isLoading: isLogsLoading } = useGateLogs({ limit: 6 });
  const { data: visitorStatsRes, isLoading: isVisitorStatsLoading } = useVisitorStats();
  const { data: visitorsRes, isLoading: isVisitorsLoading } = useVisitorPasses({ limit: 6 });

  const occupancy = occupancyRes?.data;
  const gateLogs: any[] = gateLogsRes?.data || [];
  const visitorStats = visitorStatsRes?.data || {
    activeVisitors: 0,
    todayTotal: 0,
    pendingToday: 0,
    checkedOutToday: 0,
  };
  const visitors: any[] = visitorsRes?.data || [];

  const isLoading = isOccLoading || isLogsLoading || isVisitorStatsLoading || isVisitorsLoading;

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
            <ShieldCheck className="h-6 w-6 text-emerald-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-white">
                Bàn làm việc An ninh & Cổng vào
              </h1>
              <Badge className="bg-emerald-500/30 text-emerald-100 font-semibold text-[10px] border border-emerald-400/30">
                Kiểm soát ra vào
              </Badge>
            </div>
            <p className="text-xs text-emerald-100/80 mt-1">
              Giám sát lượt xe vào/ra, thẻ gửi xe RFID, bãi đỗ và xác minh mã QR khách vãng lai.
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
              <span className="text-xs font-bold text-slate-400 uppercase">Lượt xe vào hôm nay</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <ArrowDownRight className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {occupancy?.todayEntries ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Thẻ xe đang hiệu lực: {occupancy?.activePassesCount ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Lượt xe ra hôm nay</span>
              <div className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {occupancy?.todayExits ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Tổng vị trí bãi: {occupancy?.summary?.total ?? 0} ô
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Khách đang trong khu</span>
              <div className="h-8 w-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                <UserCheck className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {visitorStats.activeVisitors ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Đã ra về hôm nay: {visitorStats.checkedOutToday ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Khách chờ đến</span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {visitorStats.pendingToday ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Tổng lượt đăng ký hôm nay: {visitorStats.todayTotal ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Gate Logs */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <CardTitle className="text-sm font-bold">Nhật ký xe ra vào gần nhất</CardTitle>
              <CardDescription className="text-xs">Dữ liệu kiểm soát từ cổng an ninh</CardDescription>
            </div>
            <Link href="/parking-logs">
              <Button size="sm" variant="ghost" className="text-xs gap-1">
                Kiểm soát cổng <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {gateLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Chưa có lượt xe vào/ra nào được ghi nhận.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {gateLogs.map((log) => (
                  <div key={log.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">
                          {log.licensePlate || 'Không rõ biển số'}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {log.direction === 'IN' ? 'Vào' : 'Ra'}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {log.gateName || 'Cổng chính'} • {formatDateTime(log.timestamp || log.createdAt)}
                      </p>
                    </div>
                    <Badge
                      className={
                        log.status === 'ALLOWED'
                          ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-[10px]'
                          : 'bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-100 text-[10px]'
                      }
                    >
                      {log.status === 'ALLOWED' ? 'Hợp lệ' : 'Từ chối'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Visitor Passes */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <CardTitle className="text-sm font-bold">Khách vãng lai gần đây</CardTitle>
              <CardDescription className="text-xs">Theo dõi check-in / check-out khách đến thăm</CardDescription>
            </div>
            <Link href="/visitors/check-in">
              <Button size="sm" variant="ghost" className="text-xs gap-1">
                Quét mã QR <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {visitors.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Chưa có lượt đăng ký khách nào.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {visitors.map((v) => (
                  <div key={v.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <div className="space-y-1 min-w-0">
                      <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                        {v.visitorName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Căn hộ: <strong>{v.apartment?.code || 'N/A'}</strong> • {v.visitorPhone || 'Không có SĐT'}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {v.status === 'CHECKED_IN'
                        ? 'Đang ở trong'
                        : v.status === 'CHECKED_OUT'
                        ? 'Đã về'
                        : v.status === 'CANCELLED'
                        ? 'Đã hủy'
                        : 'Chờ đến'}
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
        <Link href="/parking-logs">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Car className="h-4 w-4 text-[#0F6B4F]" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Kiểm soát vào/ra xe</span>
          </div>
        </Link>
        <Link href="/visitors/check-in">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <QrCode className="h-4 w-4 text-purple-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Đón tiếp khách</span>
          </div>
        </Link>
        <Link href="/parking">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Compass className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Sơ đồ bãi xe</span>
          </div>
        </Link>
        <Link href="/parking-cards">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <KeyRound className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Thẻ gửi xe</span>
          </div>
        </Link>
      </div>
    </div>
  );
}
