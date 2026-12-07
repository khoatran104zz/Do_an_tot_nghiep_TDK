import { NextResponse } from 'next/server';

const jsonSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Thao tác thành công' },
    data: { type: 'object' },
  },
};

const errorSchema = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    error: {
      type: 'object',
      properties: {
        code: { type: 'string', example: 'FORBIDDEN' },
        message: { type: 'string', example: 'Bạn không có quyền thực hiện thao tác này' },
      },
    },
  },
};

function okResponse(description = 'Thành công') {
  return {
    description,
    content: {
      'application/json': {
        schema: jsonSchema,
      },
    },
  };
}

function errResponses() {
  return {
    '401': {
      description: 'Chưa đăng nhập hoặc phiên hết hạn',
      content: { 'application/json': { schema: errorSchema } },
    },
    '403': {
      description: 'Không có quyền truy cập (RBAC / IDOR)',
      content: { 'application/json': { schema: errorSchema } },
    },
  };
}

function endpoint(
  tags: string[],
  summary: string,
  options?: {
    description?: string;
    parameters?: any[];
    requestBody?: Record<string, any>;
    security?: boolean;
  }
) {
  const op: Record<string, any> = {
    tags,
    summary,
    responses: {
      '200': okResponse(),
      ...errResponses(),
    },
  };

  if (options?.description) op.description = options.description;
  if (options?.parameters) op.parameters = options.parameters;
  if (options?.security !== false) {
    op.security = [{ cookieAuth: [] }];
  }
  if (options?.requestBody) {
    op.requestBody = {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: options.requestBody,
          },
        },
      },
    };
  }
  return op;
}

const idParam = (name = 'id', description = 'ID bản ghi') => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string' },
});

const queryParam = (name: string, description: string, type = 'string') => ({
  name,
  in: 'query',
  required: false,
  description,
  schema: { type },
});

export async function GET() {
  const spec = {
    openapi: '3.0.3',
    info: {
      title: 'K-Home API',
      version: '1.0.0',
      description:
        'API Hệ thống Quản lý Vận hành Chung cư Thông minh K-Home. Mọi response đều chuẩn hóa dạng `{ success, data | error }`.\n\n' +
        '**Xác thực**: Hệ thống sử dụng NextAuth.js (JWT Cookie). Đăng nhập qua `POST /api/auth/callback/credentials` hoặc đăng nhập trên giao diện web `/login`, trình duyệt sẽ tự động đính kèm cookie phiên cho các endpoint bên dưới.',
    },
    servers: [
      {
        url: '/api',
        description: 'K-Home REST API Server',
      },
    ],
    tags: [
      { name: 'Auth & Access Control', description: 'Đăng ký, xác thực & phân quyền RBAC (5 Roles)' },
      { name: 'Managers & Staff', description: 'Quản lý nhân sự & phân công tòa nhà (MANAGER)' },
      { name: 'Property Hierarchy', description: 'Tòa nhà, Block, Tầng & Căn hộ' },
      { name: 'Residents & Contracts', description: 'Cư dân, Yêu cầu cư trú & Hợp đồng' },
      { name: 'Fees, Invoices & Payments', description: 'Biểu phí, Hóa đơn hàng loạt & Thanh toán' },
      { name: 'Smart Parking & Vehicles', description: 'Phương tiện, Thẻ từ RFID, Sơ đồ bãi xe & Cổng ANPR' },
      { name: 'Tickets, Assets & Maintenance', description: 'Sự cố kỹ thuật SLA, Tài sản & Bảo trì định kỳ' },
      { name: 'Facilities, Visitors & Parcels', description: 'Tiện ích nội khu, Khách QR & Bưu kiện' },
      { name: 'Notifications, Polls & Staff', description: 'Thông báo, Khảo sát cư dân & Nhân sự' },
      { name: 'Dashboard, Alerts & AI', description: 'Thống kê, Cảnh báo thông minh, Báo cáo & K-Home AI' },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'next-auth.session-token',
          description: 'Session Cookie do NextAuth cấp sau khi đăng nhập',
        },
      },
    },
    paths: {
      // 1. Auth & Access Control
      '/auth/register': {
        post: endpoint(['Auth & Access Control'], 'Đăng ký tài khoản cư dân mới', {
          security: false,
          requestBody: {
            fullName: { type: 'string', example: 'Nguyễn Văn A' },
            email: { type: 'string', example: 'nguyenvana@example.com' },
            password: { type: 'string', example: 'password123' },
            phone: { type: 'string', example: '0901234567' },
          },
        }),
      },
      '/access-control/matrix': {
        get: endpoint(['Auth & Access Control'], 'Lấy ma trận phân quyền RBAC & nhật ký truy cập'),
      },

      // 2. Managers
      '/managers': {
        get: endpoint(['Managers & Staff'], 'Danh sách Quản lý tòa nhà trong tổ hợp (Manager)'),
        post: endpoint(['Managers & Staff'], 'Tạo tài khoản Manager và gán tòa nhà'),
      },
      '/managers/{id}': {
        patch: endpoint(['Managers & Staff'], 'Cập nhật thông tin / trạng thái Manager', { parameters: [idParam()] }),
      },
      '/managers/{id}/assign': {
        post: endpoint(['Managers & Staff'], 'Phân công danh sách tòa nhà cho Manager', { parameters: [idParam()] }),
      },

      // 3. Property Hierarchy
      '/buildings': {
        get: endpoint(['Property Hierarchy'], 'Danh sách tòa nhà theo phạm vi quyền'),
        post: endpoint(['Property Hierarchy'], 'Tạo tòa nhà mới'),
      },
      '/buildings/{id}': {
        get: endpoint(['Property Hierarchy'], 'Chi tiết tòa nhà', { parameters: [idParam()] }),
        patch: endpoint(['Property Hierarchy'], 'Cập nhật tòa nhà', { parameters: [idParam()] }),
        delete: endpoint(['Property Hierarchy'], 'Xóa tòa nhà', { parameters: [idParam()] }),
      },
      '/blocks': {
        get: endpoint(['Property Hierarchy'], 'Danh sách Block/Tháp', { parameters: [queryParam('buildingId', 'ID tòa nhà')] }),
        post: endpoint(['Property Hierarchy'], 'Tạo Block/Tháp mới'),
      },
      '/floors': {
        get: endpoint(['Property Hierarchy'], 'Danh sách tầng', { parameters: [queryParam('blockId', 'ID Block')] }),
        post: endpoint(['Property Hierarchy'], 'Tạo tầng mới'),
      },
      '/apartments': {
        get: endpoint(['Property Hierarchy'], 'Danh sách căn hộ (có lọc, phân trang)', {
          parameters: [
            queryParam('buildingId', 'ID tòa nhà'),
            queryParam('status', 'VACANT | OCCUPIED | UNDER_MAINTENANCE'),
            queryParam('search', 'Mã căn hộ'),
          ],
        }),
        post: endpoint(['Property Hierarchy'], 'Thêm căn hộ mới'),
      },
      '/apartments/hierarchy': {
        get: endpoint(['Property Hierarchy'], 'Cây cấu trúc Building -> Block -> Floor -> Apartment'),
      },
      '/apartments/bootstrap': {
        post: endpoint(['Property Hierarchy'], 'Khởi tạo nhanh cây tòa nhà, block, tầng, căn hộ'),
      },
      '/apartments/{id}': {
        get: endpoint(['Property Hierarchy'], 'Chi tiết căn hộ', { parameters: [idParam()] }),
        patch: endpoint(['Property Hierarchy'], 'Cập nhật căn hộ', { parameters: [idParam()] }),
        delete: endpoint(['Property Hierarchy'], 'Xóa căn hộ', { parameters: [idParam()] }),
      },
      '/apartments/{id}/history': {
        get: endpoint(['Property Hierarchy'], 'Lịch sử biến động chủ hộ / cư trú', { parameters: [idParam()] }),
        post: endpoint(['Property Hierarchy'], 'Ghi nhận biến động căn hộ', { parameters: [idParam()] }),
      },

      // 4. Residents & Contracts
      '/residents': {
        get: endpoint(['Residents & Contracts'], 'Danh sách cư dân', {
          parameters: [queryParam('buildingId', 'ID tòa nhà'), queryParam('search', 'Tên, CCCD, SĐT')],
        }),
        post: endpoint(['Residents & Contracts'], 'Thêm hồ sơ cư dân mới'),
      },
      '/residents/{id}': {
        get: endpoint(['Residents & Contracts'], 'Chi tiết hồ sơ cư dân', { parameters: [idParam()] }),
        patch: endpoint(['Residents & Contracts'], 'Cập nhật hồ sơ cư dân', { parameters: [idParam()] }),
        delete: endpoint(['Residents & Contracts'], 'Xóa hồ sơ cư dân', { parameters: [idParam()] }),
      },
      '/residence-requests': {
        get: endpoint(['Residents & Contracts'], 'Danh sách yêu cầu tạm trú / tạm vắng / thêm thành viên'),
        post: endpoint(['Residents & Contracts'], 'Gửi yêu cầu cư trú mới (Cư dân)'),
      },
      '/residence-requests/{id}/review': {
        post: endpoint(['Residents & Contracts'], 'Phê duyệt hoặc từ chối yêu cầu cư trú', { parameters: [idParam()] }),
      },
      '/contracts': {
        get: endpoint(['Residents & Contracts'], 'Danh sách hợp đồng thuê / mua bán'),
        post: endpoint(['Residents & Contracts'], 'Tạo hợp đồng mới'),
      },
      '/contracts/{id}': {
        get: endpoint(['Residents & Contracts'], 'Chi tiết hợp đồng', { parameters: [idParam()] }),
        patch: endpoint(['Residents & Contracts'], 'Cập nhật hợp đồng', { parameters: [idParam()] }),
        delete: endpoint(['Residents & Contracts'], 'Xóa hợp đồng', { parameters: [idParam()] }),
      },

      // 5. Fees, Invoices & Payments
      '/fees': {
        get: endpoint(['Fees, Invoices & Payments'], 'Danh mục biểu phí dịch vụ'),
        post: endpoint(['Fees, Invoices & Payments'], 'Tạo biểu phí mới'),
      },
      '/fees/{id}': {
        patch: endpoint(['Fees, Invoices & Payments'], 'Cập nhật đơn giá biểu phí', { parameters: [idParam()] }),
        delete: endpoint(['Fees, Invoices & Payments'], 'Xóa biểu phí', { parameters: [idParam()] }),
      },
      '/invoices': {
        get: endpoint(['Fees, Invoices & Payments'], 'Danh sách hóa đơn', {
          parameters: [
            queryParam('billingMonth', 'Tháng thu phí (YYYY-MM)'),
            queryParam('status', 'UNPAID | PAID | OVERDUE | CANCELLED'),
          ],
        }),
        post: endpoint(['Fees, Invoices & Payments'], 'Tạo hóa đơn đơn lẻ'),
      },
      '/invoices/generate': {
        post: endpoint(['Fees, Invoices & Payments'], 'Phát hành hóa đơn tự động hàng loạt theo tháng (Transaction ACID)', {
          requestBody: {
            billingMonth: { type: 'string', example: '2026-12' },
            dueDate: { type: 'string', example: '2026-12-10' },
          },
        }),
      },
      '/invoices/{id}': {
        get: endpoint(['Fees, Invoices & Payments'], 'Chi tiết hóa đơn', { parameters: [idParam()] }),
        patch: endpoint(['Fees, Invoices & Payments'], 'Cập nhật hóa đơn', { parameters: [idParam()] }),
      },
      '/invoices/{id}/pay': {
        post: endpoint(['Fees, Invoices & Payments'], 'Thanh toán hóa đơn (Idempotent guard)', {
          parameters: [idParam()],
          requestBody: {
            paymentMethod: { type: 'string', example: 'VNPAY' },
          },
        }),
      },

      // 6. Smart Parking & Vehicles
      '/vehicles': {
        get: endpoint(['Smart Parking & Vehicles'], 'Danh sách phương tiện đăng ký'),
        post: endpoint(['Smart Parking & Vehicles'], 'Đăng ký phương tiện mới'),
      },
      '/vehicles/{id}/approve': {
        post: endpoint(['Smart Parking & Vehicles'], 'Duyệt phương tiện', { parameters: [idParam()] }),
      },
      '/vehicles/{id}/reject': {
        post: endpoint(['Smart Parking & Vehicles'], 'Từ chối phương tiện', { parameters: [idParam()] }),
      },
      '/parking/areas': {
        get: endpoint(['Smart Parking & Vehicles'], 'Danh sách khu vực bãi đỗ xe', {
          parameters: [queryParam('buildingId', 'ID tòa nhà')],
        }),
        post: endpoint(['Smart Parking & Vehicles'], 'Tạo khu vực bãi đỗ xe'),
      },
      '/parking/areas/{id}': {
        get: endpoint(['Smart Parking & Vehicles'], 'Chi tiết khu vực kèm danh sách zone & slot', { parameters: [idParam()] }),
      },
      '/parking/slots': {
        get: endpoint(['Smart Parking & Vehicles'], 'Danh sách ô đỗ xe'),
        post: endpoint(['Smart Parking & Vehicles'], 'Thêm ô đỗ xe mới'),
      },
      '/parking/occupancy': {
        get: endpoint(['Smart Parking & Vehicles'], 'Thống kê công suất bãi đỗ xe thời gian thực', {
          parameters: [queryParam('buildingId', 'ID tòa nhà')],
        }),
      },
      '/parking/requests': {
        get: endpoint(['Smart Parking & Vehicles'], 'Danh sách đơn đăng ký chỗ đỗ xe'),
        post: endpoint(['Smart Parking & Vehicles'], 'Gửi yêu cầu đăng ký chỗ đỗ xe'),
      },
      '/parking/requests/{id}/review': {
        post: endpoint(['Smart Parking & Vehicles'], 'Phê duyệt / từ chối đơn đăng ký chỗ đỗ', { parameters: [idParam()] }),
      },
      '/parking/gate/check-in': {
        post: endpoint(['Smart Parking & Vehicles'], 'Mô phỏng kiểm soát xe vào cổng (ANPR / RFID)', {
          requestBody: {
            licensePlate: { type: 'string', example: '30A-999.88' },
            gateName: { type: 'string', example: 'Cổng VÀO 01 (Hầm B1)' },
          },
        }),
      },
      '/parking/gate/check-out': {
        post: endpoint(['Smart Parking & Vehicles'], 'Mô phỏng kiểm soát xe ra khỏi bãi', {
          requestBody: {
            licensePlate: { type: 'string', example: '30A-999.88' },
            gateName: { type: 'string', example: 'Cổng RA 01 (Hầm B1)' },
          },
        }),
      },
      '/parking/gate/logs': {
        get: endpoint(['Smart Parking & Vehicles'], 'Nhật ký xe vào/ra tại cổng'),
      },
      '/parking-cards': {
        get: endpoint(['Smart Parking & Vehicles'], 'Danh sách thẻ từ RFID bãi xe'),
      },

      // 7. Tickets, Assets & Maintenance
      '/feedbacks': {
        get: endpoint(['Tickets, Assets & Maintenance'], 'Danh sách phản ánh / phiếu sự cố kỹ thuật'),
        post: endpoint(['Tickets, Assets & Maintenance'], 'Gửi phản ánh sự cố mới'),
      },
      '/feedbacks/{id}/workflow': {
        post: endpoint(['Tickets, Assets & Maintenance'], 'Chuyển trạng thái xử lý Ticket theo FSM & SLA', { parameters: [idParam()] }),
      },
      '/feedbacks/{id}/comments': {
        post: endpoint(['Tickets, Assets & Maintenance'], 'Thêm bình luận công khai hoặc ghi chú nội bộ', { parameters: [idParam()] }),
      },
      '/feedbacks/{id}/rate': {
        post: endpoint(['Tickets, Assets & Maintenance'], 'Cư dân đánh giá 1-5 sao sau khi xử lý', { parameters: [idParam()] }),
      },
      '/assets': {
        get: endpoint(['Tickets, Assets & Maintenance'], 'Danh sách tài sản & thiết bị kỹ thuật tòa nhà'),
        post: endpoint(['Tickets, Assets & Maintenance'], 'Thêm thiết bị mới'),
      },
      '/assets/stats': {
        get: endpoint(['Tickets, Assets & Maintenance'], 'Thống kê trạng thái thiết bị'),
      },
      '/maintenance-schedules': {
        get: endpoint(['Tickets, Assets & Maintenance'], 'Danh sách lịch bảo trì định kỳ'),
        post: endpoint(['Tickets, Assets & Maintenance'], 'Lập lịch bảo trì định kỳ mới'),
      },
      '/maintenance-schedules/{id}/complete': {
        post: endpoint(['Tickets, Assets & Maintenance'], 'Xác nhận hoàn thành bảo trì', { parameters: [idParam()] }),
      },

      // 8. Facilities, Visitors & Parcels
      '/facilities': {
        get: endpoint(['Facilities, Visitors & Parcels'], 'Danh sách tiện ích nội khu (Gym, Hồ bơi, BBQ)'),
        post: endpoint(['Facilities, Visitors & Parcels'], 'Tạo tiện ích mới'),
      },
      '/bookings': {
        get: endpoint(['Facilities, Visitors & Parcels'], 'Danh sách lượt đặt tiện ích'),
        post: endpoint(['Facilities, Visitors & Parcels'], 'Đặt khung giờ sử dụng tiện ích'),
      },
      '/bookings/my-bookings': {
        get: endpoint(['Facilities, Visitors & Parcels'], 'Lịch đặt tiện ích của cư dân hiện tại'),
      },
      '/visitors': {
        get: endpoint(['Facilities, Visitors & Parcels'], 'Danh sách khách vãng lai'),
        post: endpoint(['Facilities, Visitors & Parcels'], 'Đăng ký mã QR mời khách'),
      },
      '/visitors/scan': {
        post: endpoint(['Facilities, Visitors & Parcels'], 'Quét mã QR khách vãng lai tại cổng bảo vệ'),
      },
      '/parcels': {
        get: endpoint(['Facilities, Visitors & Parcels'], 'Danh sách bưu kiện tại quầy lễ tân'),
        post: endpoint(['Facilities, Visitors & Parcels'], 'Tiếp nhận bưu kiện mới từ shipper'),
      },
      '/parcels/verify': {
        post: endpoint(['Facilities, Visitors & Parcels'], 'Xác thực mã OTP/QR bàn giao bưu kiện cho cư dân'),
      },

      // 9. Notifications, Polls & Staff
      '/notifications': {
        get: endpoint(['Notifications, Polls & Staff'], 'Danh sách thông báo'),
        post: endpoint(['Notifications, Polls & Staff'], 'Gửi thông báo mới'),
      },
      '/notifications/unread-count': {
        get: endpoint(['Notifications, Polls & Staff'], 'Số lượng thông báo chưa đọc'),
      },
      '/notifications/mark-all-read': {
        post: endpoint(['Notifications, Polls & Staff'], 'Đánh dấu tất cả thông báo đã đọc'),
      },
      '/polls': {
        get: endpoint(['Notifications, Polls & Staff'], 'Danh sách khảo sát & biểu quyết cư dân'),
        post: endpoint(['Notifications, Polls & Staff'], 'Tạo cuộc khảo sát mới'),
      },
      '/polls/{id}/vote': {
        post: endpoint(['Notifications, Polls & Staff'], 'Bỏ phiếu biểu quyết', { parameters: [idParam()] }),
      },
      '/polls/{id}/results': {
        get: endpoint(['Notifications, Polls & Staff'], 'Kết quả thống kê biểu quyết', { parameters: [idParam()] }),
      },
      '/staff': {
        get: endpoint(['Notifications, Polls & Staff'], 'Danh sách nhân viên vận hành'),
        post: endpoint(['Notifications, Polls & Staff'], 'Thêm nhân viên mới'),
      },
      '/staff/stats': {
        get: endpoint(['Notifications, Polls & Staff'], 'Thống kê nhân sự theo bộ phận & ca trực'),
      },

      // 10. Dashboard, Alerts & AI
      '/dashboard/management': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Dữ liệu tổng hợp Dashboard Ban Quản Lý'),
      },
      '/resident/dashboard': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Dữ liệu tổng hợp Cổng Cư Dân'),
      },
      '/alerts': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Danh sách cảnh báo vận hành thông minh (Rule-based Smart Alerts)'),
      },
      '/alerts/insights': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Các chỉ số phân tích hiệu suất (Collection, Occupancy, SLA)'),
      },
      '/reports/data': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Dữ liệu báo cáo tài chính & vận hành đa chiều'),
      },
      '/reports/export': {
        post: endpoint(['Dashboard, Alerts & AI'], 'Xuất dữ liệu báo cáo'),
      },
      '/ai/chat': {
        post: endpoint(['Dashboard, Alerts & AI'], 'Hỏi đáp Trợ lý ảo K-Home AI (theo ngữ cảnh Role)', {
          requestBody: {
            message: { type: 'string', example: 'Tình hình bãi đỗ xe hôm nay còn bao nhiêu chỗ?' },
          },
        }),
      },
      '/ai/classify-incident': {
        post: endpoint(['Dashboard, Alerts & AI'], 'Phân loại tự động danh mục & mức độ khẩn cấp sự cố'),
      },
      '/search': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Tìm kiếm nhanh toàn hệ thống', {
          parameters: [queryParam('q', 'Từ khóa tìm kiếm')],
        }),
      },
      '/realtime': {
        get: endpoint(['Dashboard, Alerts & AI'], 'Kênh đồng bộ sự kiện thời gian thực'),
      },
    },
  };

  return NextResponse.json(spec, {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
