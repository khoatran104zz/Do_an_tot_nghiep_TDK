'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  CalendarClock,
  Search,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useFeedbacks } from '@/hooks/use-feedbacks';
import { useMaintenanceSchedules } from '@/hooks/use-assets';
import { formatDate, formatDateTime } from '@/lib/utils';

type TaskFilter = 'ACTIVE' | 'PENDING' | 'PROCESSING' | 'RESOLVED' | 'ALL';

export default function TechnicianTasksPage() {
  const [filter, setFilter] = useState<TaskFilter>('ACTIVE');
  const [search, setSearch] = useState('');

  const {
    data: feedbacksRes,
    isLoading: isTicketsLoading,
    isFetching,
    refetch,
  } = useFeedbacks({ limit: 100 });
  const { data: schedulesRes, isLoading: isSchedulesLoading } = useMaintenanceSchedules({
    limit: 20,
  });

  const tickets: any[] = feedbacksRes?.data || [];
  const schedules: any[] = schedulesRes?.data || [];

  const counts = useMemo(() => {
    const pending = tickets.filter((t) => t.status === 'NEW' || t.status === 'ASSIGNED').length;
    const processing = tickets.filter((t) => t.status === 'PROCESSING').length;
    const resolved = tickets.filter((t) => t.status === 'RESOLVED' || t.status === 'CLOSED').length;
    const active = pending + processing;
    return { pending, processing, resolved, active, all: tickets.length };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (filter === 'ACTIVE' && !['NEW', 'ASSIGNED', 'PROCESSING'].includes(t.status)) return false;
      if (filter === 'PENDING' && !['NEW', 'ASSIGNED'].includes(t.status)) return false;
      if (filter === 'PROCESSING' && t.status !== 'PROCESSING') return false;
      if (filter === 'RESOLVED' && !['RESOLVED', 'CLOSED'].includes(t.status)) return false;

      if (q) {
        const hitTitle = t.title?.toLowerCase().includes(q);
        const hitCode = t.code?.toLowerCase().includes(q);
        const hitApt = t.apartment?.code?.toLowerCase().includes(q);
        if (!hitTitle && !hitCode && !hitApt) return false;
      }
      return true;
    });
  }, [tickets, filter, search]);

  const pendingSchedules = schedules.filter((s) => s.status !== 'COMPLETED').slice(0, 5);

  const priorityLabel = (p?: string) => {
    if (p === 'CRITICAL' || p === 'URGENT') return 'Khẩn cấp';
    if (p === 'HIGH') return 'Cao';
    if (p === 'MEDIUM') return 'Trung bình';
    return 'Thấp';
  };

  const priorityClass = (p?: string) => {
    if (p === 'CRITICAL' || p === 'URGENT') {
      return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300';
    }
    if (p === 'HIGH') {
      return 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300';
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="Nhiệm vụ của tôi"
        description="Danh sách sự cố kỹ thuật và lịch bảo trì định kỳ thực tế từ hệ thống."
      >
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="text-xs gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
          <Link href="/maintenance-schedules">
            <Button size="sm" className="text-xs gap-1.5 bg-[#0F6B4F] hover:bg-[#0c5942] text-white">
              <CalendarClock className="h-3.5 w-3.5" />
              Lịch bảo trì
            </Button>
          </Link>
        </div>
      </PageHeader>

      {/* Real KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Chờ tiếp nhận</span>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-black mt-1">{counts.pending}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Đang xử lý</span>
              <Wrench className="h-4 w-4 text-blue-500" />
            </div>
            <div className="text-2xl font-black mt-1">{counts.processing}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Đã hoàn thành</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-black mt-1">{counts.resolved}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Lịch bảo trì mở</span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            </div>
            <div className="text-2xl font-black mt-1">{pendingSchedules.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ACTIVE' as TaskFilter, label: `Cần làm (${counts.active})` },
            { id: 'PENDING' as TaskFilter, label: `Chờ tiếp nhận (${counts.pending})` },
            { id: 'PROCESSING' as TaskFilter, label: `Đang xử lý (${counts.processing})` },
            { id: 'RESOLVED' as TaskFilter, label: `Đã xong (${counts.resolved})` },
            { id: 'ALL' as TaskFilter, label: `Tất cả (${counts.all})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#0F6B4F] text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <Input
            placeholder="Tìm mã phiếu, tiêu đề, căn hộ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8.5 h-9 text-xs"
          />
        </div>
      </div>

      {/* Tickets List */}
      <Card className="border-slate-200/80 dark:border-slate-800">
        <CardContent className="p-0">
          {isTicketsLoading ? (
            <div className="p-8 space-y-3 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Không có nhiệm vụ phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTickets.map((t) => (
                <div
                  key={t.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {t.code && (
                        <span className="font-mono text-[11px] font-bold text-slate-500">
                          {t.code}
                        </span>
                      )}
                      <StatusBadge type="ticketStatus" status={t.status} />
                      <Badge variant="outline" className={`text-[10px] ${priorityClass(t.priority)}`}>
                        {priorityLabel(t.priority)}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {t.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Căn hộ: <strong>{t.apartment?.code || 'Khu vực chung'}</strong> • Tạo lúc:{' '}
                      {formatDateTime(t.createdAt)}
                      {t.slaDueAt && (
                        <>
                          {' '}
                          • Hạn SLA: <strong>{formatDateTime(t.slaDueAt)}</strong>
                        </>
                      )}
                    </p>
                  </div>
                  <Link href={`/feedbacks/${t.id}`} className="shrink-0">
                    <Button size="sm" variant="outline" className="text-xs gap-1">
                      Mở chi tiết <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Maintenance Schedules */}
      {!isSchedulesLoading && pendingSchedules.length > 0 && (
        <Card className="border-slate-200/80 dark:border-slate-800">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Lịch bảo trì định kỳ cần thực hiện
              </h3>
              <Link href="/maintenance-schedules" className="text-xs font-semibold text-[#0F6B4F] hover:underline">
                Xem tất cả
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingSchedules.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">{s.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {s.asset?.name || s.asset?.code || 'Thiết bị'} • Hạn:{' '}
                      {s.nextDueDate ? formatDate(s.nextDueDate) : 'Chưa đặt'}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {s.status === 'OVERDUE' ? 'Quá hạn' : 'Đang chờ'}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
