import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { apiUnauthorized, apiForbidden } from '@/lib/api-response';

export async function POST(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return apiUnauthorized();

  return apiForbidden('Chức năng cấp tài khoản ADMIN đã bị loại bỏ trong mô hình 5 vai trò');
}
