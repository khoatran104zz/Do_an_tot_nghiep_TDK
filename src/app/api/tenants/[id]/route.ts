import { apiForbidden } from '@/lib/api-response';

export async function GET() {
  return apiForbidden('Mô hình Multi-tenant đã được loại bỏ trong phiên bản 1 khu chung cư duy nhất');
}

export async function PATCH() {
  return apiForbidden('Mô hình Multi-tenant đã được loại bỏ trong phiên bản 1 khu chung cư duy nhất');
}

export async function DELETE() {
  return apiForbidden('Mô hình Multi-tenant đã được loại bỏ trong phiên bản 1 khu chung cư duy nhất');
}
