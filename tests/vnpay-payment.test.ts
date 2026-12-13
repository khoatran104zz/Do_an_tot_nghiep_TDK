import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createVnpayPaymentUrl,
  verifyVnpaySignature,
  extractInvoiceIdFromTxnRef,
} from '../src/lib/vnpay';

describe('VNPay Sandbox HMAC-SHA512 Payment Gateway Tests', () => {
  const testConfig = {
    tmnCode: 'KHOMEDEMO',
    hashSecret: 'TEST_VNPAY_SECRET_KEY_1234567890ABCDEF',
    vnpUrl: 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
    returnUrl: 'http://localhost:3000/api/payments/vnpay/return',
  };

  it('MUST generate a valid signed VNPay URL and verify its HMAC-SHA512 signature', () => {
    const result = createVnpayPaymentUrl({
      invoiceId: 'inv-101',
      invoiceCode: 'INV-2026-001',
      amountVnd: 1500000,
      orderInfo: 'Thanh toan hoa don INV-2026-001',
      ipAddr: '127.0.0.1',
      config: testConfig,
    });

    assert.ok(result.paymentUrl.startsWith(testConfig.vnpUrl));
    const parsed = new URL(result.paymentUrl);
    const params: Record<string, string> = {};
    parsed.searchParams.forEach((v, k) => {
      params[k] = v;
    });

    assert.equal(params.vnp_Amount, '150000000');
    assert.equal(verifyVnpaySignature(params, testConfig.hashSecret), true);
  });

  it('MUST reject tampered VNPay query parameters (amount or response code altered)', () => {
    const result = createVnpayPaymentUrl({
      invoiceId: 'inv-102',
      invoiceCode: 'INV-2026-002',
      amountVnd: 500000,
      orderInfo: 'Thanh toan hoa don INV-2026-002',
      ipAddr: '127.0.0.1',
      config: testConfig,
    });

    const parsed = new URL(result.paymentUrl);
    const params: Record<string, string> = {};
    parsed.searchParams.forEach((v, k) => {
      params[k] = v;
    });

    // Tamper amount
    params.vnp_Amount = '100';
    assert.equal(verifyVnpaySignature(params, testConfig.hashSecret), false);
  });

  it('MUST reject signature verified with wrong hashSecret', () => {
    const result = createVnpayPaymentUrl({
      invoiceId: 'inv-103',
      invoiceCode: 'INV-2026-003',
      amountVnd: 250000,
      orderInfo: 'Thanh toan hoa don INV-2026-003',
      ipAddr: '127.0.0.1',
      config: testConfig,
    });

    const parsed = new URL(result.paymentUrl);
    const params: Record<string, string> = {};
    parsed.searchParams.forEach((v, k) => {
      params[k] = v;
    });

    assert.equal(verifyVnpaySignature(params, 'WRONG_SECRET_KEY'), false);
  });

  it('MUST safely extract invoiceId from vnp_TxnRef', () => {
    assert.equal(extractInvoiceIdFromTxnRef('inv-abc-123__1765600000000'), 'inv-abc-123');
    assert.equal(extractInvoiceIdFromTxnRef(undefined), null);
  });
});
