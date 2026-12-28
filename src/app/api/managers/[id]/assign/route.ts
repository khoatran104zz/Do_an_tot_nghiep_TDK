import { apiSuccess } from '@/lib/api-response';

/**
 * Single-complex architecture: manager building assignment is no longer needed.
 */
export async function POST() {
  return apiSuccess(
    { singleBuildingMode: true },
    'Hệ thống vận hành theo mô hình 1 khu chung cư duy nhất, không cần phân công tòa nhà'
  );
}
