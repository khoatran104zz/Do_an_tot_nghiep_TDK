/**
 * Multi-tenant module disabled in single-complex architecture.
 */
export class TenantService {
  async getAllTenants() {
    throw new Error('Mô hình Multi-tenant đã được tắt trong phiên bản 1 khu chung cư duy nhất');
  }
  async getTenantById(_id: string) {
    throw new Error('Mô hình Multi-tenant đã được tắt trong phiên bản 1 khu chung cư duy nhất');
  }
  async createTenant(_data: any, _actor?: any) {
    throw new Error('Mô hình Multi-tenant đã được tắt trong phiên bản 1 khu chung cư duy nhất');
  }
  async updateTenant(_id: string, _data: any, _actor?: any) {
    throw new Error('Mô hình Multi-tenant đã được tắt trong phiên bản 1 khu chung cư duy nhất');
  }
  async createTenantAdmin(_tenantId: string, _data: any, _actor?: any) {
    throw new Error('Mô hình Multi-tenant đã được tắt trong phiên bản 1 khu chung cư duy nhất');
  }
}
export const tenantService = new TenantService();
