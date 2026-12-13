import { NextRequest, NextResponse } from 'next/server';
import { PaymentMethod } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { invoiceService } from '@/modules/invoice/invoice.service';
import {
  extractInvoiceIdFromTxnRef,
  getVnpayConfig,
  verifyVnpaySignature,
} from '@/lib/vnpay';

export async function GET(req: NextRequest) {
  const baseUrl = process.env.NEXTAUTH_URL?.trim() || req.nextUrl.origin;
  const redirectTarget = new URL('/resident/invoices', baseUrl);

  try {
    const queryParams: Record<string, string> = {};
    req.nextUrl.searchParams.forEach((value, key) => {
      queryParams[key] = value;
    });

    const cfg = getVnpayConfig();
    if (!verifyVnpaySignature(queryParams, cfg.hashSecret)) {
      redirectTarget.searchParams.set('vnpay', 'invalid_signature');
      return NextResponse.redirect(redirectTarget);
    }

    const responseCode = queryParams.vnp_ResponseCode || '99';
    const invoiceId = extractInvoiceIdFromTxnRef(queryParams.vnp_TxnRef);

    if (responseCode === '00' && invoiceId) {
      const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
      const vnpAmountVnd = Number(queryParams.vnp_Amount || 0) / 100;

      if (
        invoice &&
        invoice.status !== 'PAID' &&
        Math.round(vnpAmountVnd) === Math.round(Number(invoice.totalAmount))
      ) {
        await invoiceService.processPayment(
          invoice.id,
          {
            paymentMethod: PaymentMethod.VNPAY,
            transactionId: queryParams.vnp_TransactionNo || queryParams.vnp_TxnRef,
          },
          {
            actorEmail: 'vnpay-return@gateway',
            actorRole: 'VNPAY_RETURN',
            ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
          }
        );
      }

      redirectTarget.searchParams.set('vnpay', 'success');
      if (invoice?.code) redirectTarget.searchParams.set('invoice', invoice.code);
      return NextResponse.redirect(redirectTarget);
    }

    redirectTarget.searchParams.set('vnpay', 'failed');
    redirectTarget.searchParams.set('code', responseCode);
    return NextResponse.redirect(redirectTarget);
  } catch {
    redirectTarget.searchParams.set('vnpay', 'error');
    return NextResponse.redirect(redirectTarget);
  }
}
