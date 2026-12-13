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
  try {
    const queryParams: Record<string, string> = {};
    req.nextUrl.searchParams.forEach((value, key) => {
      queryParams[key] = value;
    });

    const cfg = getVnpayConfig();
    if (!verifyVnpaySignature(queryParams, cfg.hashSecret)) {
      return NextResponse.json({ RspCode: '97', Message: 'Invalid signature' });
    }

    const invoiceId = extractInvoiceIdFromTxnRef(queryParams.vnp_TxnRef);
    if (!invoiceId) {
      return NextResponse.json({ RspCode: '01', Message: 'Order not found' });
    }

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) {
      return NextResponse.json({ RspCode: '01', Message: 'Order not found' });
    }

    const vnpAmountVnd = Number(queryParams.vnp_Amount || 0) / 100;
    if (Math.round(vnpAmountVnd) !== Math.round(Number(invoice.totalAmount))) {
      return NextResponse.json({ RspCode: '04', Message: 'Invalid amount' });
    }

    if (invoice.status === 'PAID') {
      return NextResponse.json({ RspCode: '02', Message: 'Order already confirmed' });
    }

    if (queryParams.vnp_ResponseCode === '00') {
      const txnNo = queryParams.vnp_TransactionNo || queryParams.vnp_TxnRef;
      await invoiceService.processPayment(
        invoice.id,
        {
          paymentMethod: PaymentMethod.VNPAY,
          transactionId: txnNo,
        },
        {
          actorEmail: 'vnpay-ipn@gateway',
          actorRole: 'VNPAY_IPN',
          ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
        }
      );
    }

    return NextResponse.json({ RspCode: '00', Message: 'Confirm Success' });
  } catch {
    return NextResponse.json({ RspCode: '99', Message: 'Unknown error' });
  }
}
