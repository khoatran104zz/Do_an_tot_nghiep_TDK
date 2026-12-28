'use client';

import React from 'react';
import Link from 'next/link';
import {
  Package,
  Clock,
  AlertTriangle,
  UserCheck,
  Users,
  Bell,
  ArrowRight,
  KeyRound,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BuildingSwitcher } from '@/components/layout/BuildingSwitcher';
import { useParcelStats, useParcels } from '@/hooks/use-parcels';
import { useVisitorStats, useVisitorPasses } from '@/hooks/use-visitors';
import { formatDateTime } from '@/lib/utils';

export function ReceptionistDashboardView() {
  const { data: parcelStatsRes, isLoading: isParcelStatsLoading } = useParcelStats();
  const { data: parcelsRes, isLoading: isParcelsLoading } = useParcels({ status: 'RECEIVED', limit: 6 });
  const { data: visitorStatsRes, isLoading: isVisitorStatsLoading } = useVisitorStats();
  const { data: visitorsRes, isLoading: isVisitorsLoading } = useVisitorPasses({ limit: 6 });

  const parcelStats = parcelStatsRes?.data || {
    totalPending: 0,
    receivedToday: 0,
    collectedToday: 0,
    overdueCount: 0,
  };
  const pendingParcels: any[] = parcelsRes?.data || [];
  const visitorStats = visitorStatsRes?.data || {
    activeVisitors: 0,
    todayTotal: 0,
    pendingToday: 0,
    checkedOutToday: 0,
  };
  const visitors: any[] = visitorsRes?.data || [];

  const isLoading =
    isParcelStatsLoading || isParcelsLoading || isVisitorStatsLoading || isVisitorsLoading;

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
            <Package className="h-6 w-6 text-emerald-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-white">
                Bàn làm việc Lễ tân & Sảnh
              </h1>
              <Badge className="bg-emerald-500/30 text-emerald-100 font-semibold text-[10px] border border-emerald-400/30">
                Bưu kiện & Đón tiếp
              </Badge>
            </div>
            <p className="text-xs text-emerald-100/80 mt-1">
              Tiếp nhận bưu kiện, bàn giao bằng mã PIN, tra cứu danh bạ cư dân và hỗ trợ khách ra vào sảnh.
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
              <span className="text-xs font-bold text-slate-400 uppercase">Chờ cư dân nhận</span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {parcelStats.totalPending ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Bưu kiện lưu kho tại sảnh</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Đã nhận hôm nay</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {parcelStats.receivedToday ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Đã bàn giao hôm nay: {parcelStats.collectedToday ?? 0}
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Bưu kiện tồn đọng</span>
              <div className="h-8 w-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
              {parcelStats.overdueCount ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Cần nhắc cư dân đến nhận</p>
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
              Chờ đến hôm nay: {visitorStats.pendingToday ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Parcels */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <CardTitle className="text-sm font-bold">Bưu kiện chờ bàn giao</CardTitle>
              <CardDescription className="text-xs">Kiểm tra mã PIN trước khi giao cho cư dân</CardDescription>
            </div>
            <Link href="/parcels">
              <Button size="sm" variant="ghost" className="text-xs gap-1">
                Quản lý bưu kiện <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {pendingParcels.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Hiện không có bưu kiện nào đang chờ nhận.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendingParcels.map((p) => (
                  <div key={p.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-slate-900 dark:text-slate-100">
                          {p.trackingCode || p.code}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {p.carrier || 'Đơn vị vận chuyển'}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        Căn hộ: <strong>{p.apartment?.code || 'N/A'}</strong> • Người nhận: {p.recipientName || 'Cư dân'} • {formatDateTime(p.receivedAt || p.createdAt)}
                      </p>
                    </div>
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 text-[10px] shrink-0">
                      Chờ nhận
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Visitors */}
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <CardTitle className="text-sm font-bold">Khách ra vào gần đây</CardTitle>
              <CardDescription className="text-xs">Hỗ trợ tra cứu thông tin khách đến thăm</CardDescription>
            </div>
            <Link href="/visitors">
              <Button size="sm" variant="ghost" className="text-xs gap-1">
                Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {visitors.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Chưa có lượt khách nào gần đây.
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
        <Link href="/parcels">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <KeyRound className="h-4 w-4 text-[#0F6B4F]" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Tiếp nhận / Bàn giao</span>
          </div>
        </Link>
        <Link href="/residents">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Users className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Danh bạ cư dân</span>
          </div>
        </Link>
        <Link href="/visitors">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <UserCheck className="h-4 w-4 text-purple-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Khách ra vào</span>
          </div>
        </Link>
        <Link href="/notifications">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-[#0F6B4F] bg-white dark:bg-slate-900 flex items-center gap-3 transition-colors cursor-pointer">
            <Bell className="h-4 w-4 text-amber-600" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Thông báo</span>
          </div>
        </Link>
      </div>
    </div>
  );
}
