'use client';

import React, { useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  Car,
  Compass,
  FileClock,
  BarChart3,
  ListFilter,
  CheckCircle2,
  XCircle,
  Clock,
  Shield,
  Plus,
  Layers,
  Wrench,
  Lock,
  Search,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { FormDialog } from '@/components/shared/FormDialog';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ParkingLotMap } from '@/components/parking/ParkingLotMap';
import { ParkingSlotDrawer } from '@/components/parking/ParkingSlotDrawer';
import { ParkingAnalyticsChart } from '@/components/parking/ParkingAnalyticsChart';
import {
  useParkingAreas,
  useParkingArea,
  useParkingSlots,
  useParkingOccupancy,
  useParkingRequests,
  useReviewParkingRequest,
  useUpdateSlotStatus,
  useReleaseSlot,
} from '@/hooks/use-parking';
import { useBuildingContext } from '@/context/BuildingContext';
import { formatDate } from '@/lib/utils';
import { ParkingSlotStatus } from '@prisma/client';
import { toast } from 'sonner';

export default function ManagementParkingPage() {
  const { data: session } = useSession();
  const { selectedBuildingId, buildings } = useBuildingContext();
  const [activeTab, setActiveTab] = useState<'MAP' | 'REQUESTS' | 'LIST' | 'ANALYTICS'>('MAP');

  // Single-complex architecture: always lock parking view to the primary complex
  const effectiveBuildingId = useMemo(() => {
    if (buildings.length === 0) return undefined;
    if (selectedBuildingId && buildings.some((b) => b.id === selectedBuildingId)) {
      return selectedBuildingId;
    }
    return buildings[0]?.id;
  }, [selectedBuildingId, buildings]);

  const currentBuilding = useMemo(
    () => buildings.find((b) => b.id === effectiveBuildingId) || buildings[0] || null,
    [buildings, effectiveBuildingId]
  );

  // Queries scoped strictly to effectiveBuildingId
  const { data: areasRes } = useParkingAreas({ buildingId: effectiveBuildingId });
  const areas = areasRes?.data || [];

  const [selectedAreaId, setSelectedAreaId] = useState<string>('');
  const activeAreaId = useMemo(() => {
    if (selectedAreaId && areas.some((a: any) => a.id === selectedAreaId)) {
      return selectedAreaId;
    }
    return areas.length > 0 ? areas[0].id : '';
  }, [areas, selectedAreaId]);

  const { data: areaDetailRes } = useParkingArea(activeAreaId);
  const activeArea = areaDetailRes?.data;

  const { data: occupancyRes } = useParkingOccupancy(effectiveBuildingId);
  const occupancy = occupancyRes?.data;

  const { data: requestsRes, refetch: refetchRequests } = useParkingRequests({
    buildingId: effectiveBuildingId,
  });
  const requests = requestsRes?.data || [];

  // Slot Filter for List View (independent from Map's activeAreaId so all slots show by default)
  const [slotSearch, setSlotSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [listAreaFilter, setListAreaFilter] = useState('');
  const { data: slotsRes, isLoading: isSlotsLoading } = useParkingSlots({
    buildingId: effectiveBuildingId,
    areaId: listAreaFilter || undefined,
    status: (statusFilter as any) || undefined,
    search: slotSearch || undefined,
    limit: 200,
  });
  const slotsList = slotsRes?.data || [];

  const getSlotStatusLabel = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return 'Còn trống';
      case 'OCCUPIED':
        return 'Đang có xe đỗ';
      case 'RESERVED':
        return 'Đã đặt chỗ';
      case 'MAINTENANCE':
        return 'Đang bảo trì';
      case 'BLOCKED':
        return 'Tạm khóa';
      default:
        return status;
    }
  };

  // Mutations
  const reviewMutation = useReviewParkingRequest();
  const updateStatusMutation = useUpdateSlotStatus();
  const releaseMutation = useReleaseSlot();

  // Drawer and Modal States
  const [inspectingSlot, setInspectingSlot] = useState<any | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);

  // Approval Modal States
  const [selectedRequestForReview, setSelectedRequestForReview] = useState<any | null>(null);
  const [isApproveOpen, setIsApproveOpen] = useState<boolean>(false);
  const [isRejectOpen, setIsRejectOpen] = useState<boolean>(false);
  const [rejectReason, setRejectReason] = useState<string>('');
  const [approvedSlotId, setApprovedSlotId] = useState<string>('');

  // Flatten slots for map
  const currentSlots = useMemo(() => {
    if (!activeArea?.zones) return [];
    return activeArea.zones.flatMap((z: any) => z.slots || []);
  }, [activeArea]);

  // Available slots for assignment picker
  const availableSlots = useMemo(() => {
    return currentSlots.filter((s: any) => s.status === 'AVAILABLE');
  }, [currentSlots]);

  const handleSelectSlot = (slot: any) => {
    setInspectingSlot(slot);
    // On desktop (>= 1280px), ParkingLotMap embeds ParkingDetailPanel on the right side.
    // Only open the slide-in drawer on mobile/tablet (< 1280px) where the detail panel is pushed down.
    if (typeof window !== 'undefined' && window.innerWidth < 1280) {
      setIsDrawerOpen(true);
    }
  };

  const handleStatusChange = async (slotId: string, status: ParkingSlotStatus) => {
    await updateStatusMutation.mutateAsync({ id: slotId, status });
    setIsDrawerOpen(false);
  };

  const handleReleaseSlot = async (slotId: string) => {
    await releaseMutation.mutateAsync(slotId);
    setIsDrawerOpen(false);
  };

  const handleOpenApprove = (req: any) => {
    setSelectedRequestForReview(req);
    setApprovedSlotId(req.slotId || (availableSlots[0]?.id || ''));
    setIsApproveOpen(true);
  };

  const handleConfirmApprove = async () => {
    if (!selectedRequestForReview) return;
    if (!approvedSlotId) {
      toast.error('Vui lòng chọn vị trí đỗ cần cấp phát');
      return;
    }

    try {
      await reviewMutation.mutateAsync({
        id: selectedRequestForReview.id,
        data: {
          action: 'APPROVE',
          slotId: approvedSlotId,
        },
      });
      setIsApproveOpen(false);
      setSelectedRequestForReview(null);
      refetchRequests();
    } catch (err) {
      // Handled in hook
    }
  };

  const handleOpenReject = (req: any) => {
    setSelectedRequestForReview(req);
    setRejectReason('');
    setIsRejectOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!selectedRequestForReview) return;
    if (!rejectReason.trim()) {
      toast.error('Vui lòng nhập lý do từ chối');
      return;
    }

    try {
      await reviewMutation.mutateAsync({
        id: selectedRequestForReview.id,
        data: {
          action: 'REJECT',
          rejectionReason: rejectReason.trim(),
        },
      });
      setIsRejectOpen(false);
      setSelectedRequestForReview(null);
      refetchRequests();
    } catch (err) {
      // Handled in hook
    }
  };

  const pendingRequests = requests.filter((r: any) => r.status === 'PENDING');

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <PageHeader
        title="Quản Lý Vận Hành Bãi Đỗ Xe Thông Minh"
        description="Giám sát công suất bãi đỗ thời gian thực, điều phối ô đỗ xe và duyệt yêu cầu cư dân"
      />

      {/* Navigation Tabs & Building Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          <button
            onClick={() => setActiveTab('MAP')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'MAP'
                ? 'bg-[#0F6B4F] text-white font-semibold shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Sơ Đồ Vận Hành</span>
          </button>

          <button
            onClick={() => setActiveTab('REQUESTS')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'REQUESTS'
                ? 'bg-[#0F6B4F] text-white font-semibold shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <FileClock className="w-4 h-4" />
            <span>Duyệt Đăng Ký</span>
            {pendingRequests.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-500 text-white">
                {pendingRequests.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('LIST')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'LIST'
                ? 'bg-[#0F6B4F] text-white font-semibold shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <ListFilter className="w-4 h-4" />
            <span>Danh Sách Chỗ Đỗ</span>
          </button>

          <button
            onClick={() => setActiveTab('ANALYTICS')}
            className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'ANALYTICS'
                ? 'bg-[#0F6B4F] text-white font-semibold shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Báo Cáo & Phân Tích</span>
          </button>
        </div>

        {/* Read-only Complex Badge (Single-complex architecture) */}
        {currentBuilding && (
          <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-1.5 shrink-0">
            <span className="text-xs font-semibold text-muted-foreground whitespace-nowrap">
              🏢 Khu chung cư:
            </span>
            <span className="text-xs font-bold text-foreground whitespace-nowrap">
              {currentBuilding.name}
            </span>
          </div>
        )}
      </div>

      {/* TAB 1: MANAGER PARKING MAP */}
      {activeTab === 'MAP' && (
        <div className="space-y-4">
          <ParkingLotMap
            areaName={
              activeArea?.name ||
              (currentBuilding ? `Bãi xe ${currentBuilding.name}` : 'Tầng hầm B1')
            }
            areaCode={activeArea?.code || 'B1'}
            floor={activeArea?.floor ?? -1}
            slots={currentSlots}
            zones={activeArea?.zones || []}
            allAreas={areas}
            selectedSlotId={inspectingSlot?.id}
            onSelectSlot={handleSelectSlot}
            isManager={true}
            occupancy={occupancy}
            onFloorChange={(floorCode) => {
              const matched = areas.find(
                (a: any) =>
                  a.code === floorCode ||
                  a.code.toUpperCase() === floorCode.toUpperCase()
              );
              if (matched) {
                setSelectedAreaId(matched.id);
              }
            }}
            onStatusChange={handleStatusChange}
            onReleaseSlot={handleReleaseSlot}
          />
        </div>
      )}

      {/* TAB 2: REGISTRATION REQUESTS APPROVAL */}
      {activeTab === 'REQUESTS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Danh sách yêu cầu xin cấp chỗ đỗ xe
              </h3>
              <p className="text-xs text-muted-foreground">
                Xem xét hồ sơ cư dân, phương tiện và phân bổ vị trí đỗ phù hợp
              </p>
            </div>
          </div>

          {requests.length === 0 ? (
            <div className="text-center py-12 bg-card rounded-2xl border border-border p-6 text-xs text-muted-foreground">
              Không có yêu cầu đăng ký chỗ đỗ nào.
            </div>
          ) : (
            <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
              <div className="divide-y divide-border">
                {requests.map((req: any) => (
                  <div key={req.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-foreground">
                          {req.requestCode}
                        </span>
                        <Badge
                          variant={
                            req.status === 'APPROVED'
                              ? 'default'
                              : req.status === 'REJECTED'
                              ? 'destructive'
                              : 'secondary'
                          }
                          className="text-[10px]"
                        >
                          {req.status === 'APPROVED'
                            ? 'Đã duyệt'
                            : req.status === 'REJECTED'
                            ? 'Đã từ chối'
                            : 'Chờ phê duyệt'}
                        </Badge>
                      </div>

                      <div className="text-xs text-foreground font-medium flex flex-wrap items-center gap-4 pt-0.5">
                        <span>Cư dân: <strong>{req.resident?.fullName}</strong> ({req.resident?.phone})</span>
                        <span>Căn hộ: <strong className="text-primary">{req.apartment?.code}</strong></span>
                        <span>Biển số xe: <strong className="font-mono">{req.vehicle?.licensePlate}</strong> ({req.vehicle?.brand} {req.vehicle?.model})</span>
                      </div>

                      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-4">
                        <span>Chỗ đề xuất: <strong>{req.slot?.code || 'Chưa chỉ định (BQL chọn)'}</strong></span>
                        <span>Ngày yêu cầu: {formatDate(req.createdAt)}</span>
                        {req.notes && <span className="italic">Ghi chú: &ldquo;{req.notes}&rdquo;</span>}
                      </div>

                      {req.rejectionReason && (
                        <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 p-2 rounded-md mt-1">
                          Lý do từ chối: {req.rejectionReason}
                        </div>
                      )}
                    </div>

                    {req.status === 'PENDING' && (
                      <div className="flex items-center gap-2 self-end md:self-center">
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          onClick={() => handleOpenApprove(req)}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                          <span>Phê duyệt</span>
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs border-rose-500/50 text-rose-600 hover:bg-rose-50"
                          onClick={() => handleOpenReject(req)}
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1" />
                          <span>Từ chối</span>
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DATA LIST VIEW */}
      {activeTab === 'LIST' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Tìm mã chỗ (VD: B1-A01)..."
                value={slotSearch}
                onChange={(e) => setSlotSearch(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <select
                value={listAreaFilter}
                onChange={(e) => setListAreaFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-background border border-border rounded-md text-foreground"
              >
                <option value="">Tất cả khu vực</option>
                {areas.map((a: any) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-3 text-xs bg-background border border-border rounded-md text-foreground"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="AVAILABLE">Còn trống</option>
                <option value="OCCUPIED">Đang có xe đỗ</option>
                <option value="RESERVED">Đã đặt chỗ</option>
                <option value="MAINTENANCE">Đang bảo trì</option>
                <option value="BLOCKED">Tạm khóa</option>
              </select>
            </div>
          </div>

          <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/50 text-muted-foreground font-semibold uppercase tracking-wider border-b border-border">
                <tr>
                  <th className="p-3">Mã ô đỗ</th>
                  <th className="p-3">Khu vực / Tầng</th>
                  <th className="p-3">Phân khu</th>
                  <th className="p-3">Loại xe</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Xe đang sử dụng</th>
                  <th className="p-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isSlotsLoading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      Đang tải danh sách chỗ đỗ...
                    </td>
                  </tr>
                ) : slotsList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-muted-foreground">
                      Không có dữ liệu chỗ đỗ phù hợp với bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  slotsList.map((slot: any) => (
                    <tr key={slot.id} className="hover:bg-muted/20">
                      <td className="p-3 font-mono font-bold text-foreground">
                        {slot.code}
                      </td>
                      <td className="p-3 text-muted-foreground">
                        {slot.area?.name} (Tầng {slot.floor})
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-muted font-medium">
                          {slot.zone?.name || '-'}
                        </span>
                      </td>
                      <td className="p-3">
                        {slot.type === 'CAR' ? 'Ô tô' : slot.type === 'MOTORBIKE' ? 'Xe máy' : slot.type}
                      </td>
                      <td className="p-3">
                        <Badge
                          variant={
                            slot.status === 'AVAILABLE'
                              ? 'default'
                              : slot.status === 'OCCUPIED'
                              ? 'destructive'
                              : 'secondary'
                          }
                          className="text-[10px]"
                        >
                          {getSlotStatusLabel(slot.status)}
                        </Badge>
                      </td>
                      <td className="p-3 font-mono font-semibold">
                        {slot.assignments?.[0]?.vehicle?.licensePlate || '-'}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs h-7 px-2"
                          onClick={() => {
                            setInspectingSlot(slot);
                            setIsDrawerOpen(true);
                          }}
                        >
                          Chi tiết
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS & REPORTS */}
      {activeTab === 'ANALYTICS' && (
        <ParkingAnalyticsChart
          areas={occupancy?.areas || []}
          byVehicleType={occupancy?.byVehicleType || {}}
        />
      )}

      {/* Slot Inspection Drawer */}
      <ParkingSlotDrawer
        slot={inspectingSlot}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onStatusChange={handleStatusChange}
        onReleaseSlot={handleReleaseSlot}
        isManager={true}
      />

      {/* Modal Approve Request */}
      <FormDialog
        open={isApproveOpen}
        onOpenChange={(open) => !open && setIsApproveOpen(false)}
        title="Phê duyệt cấp phát chỗ đỗ"
        description={`Cấp phát chỗ đỗ cho xe ${selectedRequestForReview?.vehicle?.licensePlate} (Căn hộ ${selectedRequestForReview?.apartment?.code})`}
        submitText="Xác nhận cấp chỗ"
        onSubmit={(e) => {
          e.preventDefault();
          handleConfirmApprove();
        }}
        isLoading={reviewMutation.isPending}
      >
        <div className="space-y-4 py-2 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Chọn vị trí đỗ cấp phát *</label>
            <select
              value={approvedSlotId}
              onChange={(e) => setApprovedSlotId(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-background border border-border rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              {availableSlots.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.code} - {s.zone?.name} ({s.type === 'CAR' ? 'Ô tô' : 'Xe máy'})
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Hệ thống sẽ tạo thẻ đỗ xe điện tử kèm mã QR an toàn cho cư dân và cập nhật trạng thái ô đỗ thành ĐÃ CÓ XE ĐỖ.
          </p>
        </div>
      </FormDialog>

      {/* Modal Reject Request */}
      <FormDialog
        open={isRejectOpen}
        onOpenChange={(open) => !open && setIsRejectOpen(false)}
        title="Từ chối yêu cầu đăng ký chỗ đỗ"
        description={`Gửi lý do từ chối cho xe ${selectedRequestForReview?.vehicle?.licensePlate}`}
        submitText="Xác nhận từ chối"
        onSubmit={(e) => {
          e.preventDefault();
          handleConfirmReject();
        }}
        isLoading={reviewMutation.isPending}
      >
        <div className="space-y-3 py-2 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Lý do từ chối *</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="VD: Khu vực hiện đã hết chỗ đỗ cho loại xe này, hồ sơ xe chưa đầy đủ..."
              rows={3}
              className="w-full p-2.5 text-xs bg-background border border-border rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
      </FormDialog>
    </div>
  );
}
