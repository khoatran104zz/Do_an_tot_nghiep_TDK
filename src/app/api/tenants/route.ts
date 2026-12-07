import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { apiForbidden, apiUnauthorized } from '@/lib/api-response';

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return apiUnauthorized();

  return apiForbidden('Quản trị tổ hợp cấp nền tảng không khả dụng trong mô hình 5 vai trò');
}

export async function POST(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return apiUnauthorized();

  return apiForbidden('Quản lý vận hành (MANAGER) không có quyền khởi tạo tổ hợp mới ở cấp nền tảng');
}
