import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { authorizeInvoiceAccess } from '@/lib/authorization';
import { apiSuccess, apiError, apiUnauthorized, apiForbidden } from '@/lib/api-response';
import { invoiceService } from '@/modules/invoice/invoice.service';
import { createVnpayPaymentUrl, getVnpayConfig } from '@/lib/vnpay';

const createVnpaySchema = z.object({
  invoiceId: z.string().min(1, 'Mã hóa đơn là bắt buộc'),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return apiUnauthorized();

    const body = await req.json().catch(() => ({}));
    const { invoiceId } = createVnpaySchema.parse(body);

    const invoice = await invoiceService.getInvoiceById(invoiceId);
    const authCheck = await authorizeInvoiceAccess(session.user, invoice.apartmentId);
    if (!authCheck.allowed) {
      return apiForbidden(authCheck.error);
    }

    if (invoice.status === 'PAID') {
      return apiError('Hóa đơn này đã được thanh toán trước đó', 'ALREADY_PAID', 400);
    }
    if (invoice.status === 'CANCELLED') {
      return apiError('Không thể thanh toán hóa đơn đã hủy', 'INVOICE_CANCELLED', 400);
    }

    const cfg = getVnpayConfig();
    if (!cfg.isConfigured) {
      return apiError(
        'Cổng VNPay Sandbox chưa được cấu hình (VNPAY_TMN_CODE / VNPAY_HASH_SECRET).',
        'VNPAY_NOT_CONFIGURED',
        503
      );
    }

    const ipAddr =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';

    const result = createVnpayPaymentUrl({
      invoiceId: invoice.id,
      invoiceCode: invoice.code,
      amountVnd: Number(invoice.totalAmount),
      orderInfo: `Thanh toan hoa don ${invoice.code}`,
      ipAddr,
    });

    return apiSuccess(
      {
        paymentUrl: result.paymentUrl,
        txnRef: result.txnRef,
        invoiceId: invoice.id,
        invoiceCode: invoice.code,
        amount: Number(invoice.totalAmount),
      },
      'Tạo liên kết thanh toán VNPay Sandbox thành công'
    );
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return apiError(error.errors[0]?.message || 'Dữ liệu không hợp lệ', 'VALIDATION_ERROR', 400);
    }
    return apiError(error.message || 'Không thể khởi tạo giao dịch VNPay', 'VNPAY_CREATE_FAILED', 400);
  }
}
