import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.BLACKBOX_BASE_URL || 'http://127.0.0.1:3000';

/**
 * Helper to authenticate against NextAuth Credentials Provider and return Cookie header.
 */
async function loginAs(email: string, password: string): Promise<{ ok: boolean; cookie: string; status: number }> {
  const csrfRes = await fetch(`${BASE_URL}/api/auth/csrf`);
  const csrfJson = (await csrfRes.json()) as { csrfToken?: string };
  const setCookies = csrfRes.headers.getSetCookie ? csrfRes.headers.getSetCookie() : [];
  const csrfCookie = setCookies.map((c) => c.split(';')[0]).join('; ');

  const form = new URLSearchParams({
    email,
    password,
    csrfToken: csrfJson.csrfToken || '',
    json: 'true',
  });

  const loginRes = await fetch(`${BASE_URL}/api/auth/callback/credentials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: csrfCookie,
    },
    body: form.toString(),
    redirect: 'manual',
  });

  const loginCookies = loginRes.headers.getSetCookie ? loginRes.headers.getSetCookie() : [];
  const allCookies = [...setCookies, ...loginCookies]
    .map((c) => c.split(';')[0])
    .filter(Boolean);

  // Deduplicate cookie names keeping latest value
  const cookieMap = new Map<string, string>();
  for (const pair of allCookies) {
    const eq = pair.indexOf('=');
    if (eq > 0) cookieMap.set(pair.slice(0, eq), pair.slice(eq + 1));
  }
  const mergedCookie = Array.from(cookieMap.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');

  const sessionRes = await fetch(`${BASE_URL}/api/auth/session`, {
    headers: { Cookie: mergedCookie },
  });
  const sessionData = (await sessionRes.json()) as { user?: { email?: string; role?: string } };

  return {
    ok: Boolean(sessionData?.user?.email),
    cookie: mergedCookie,
    status: loginRes.status,
  };
}

describe('Black-Box HTTP API Security & 5-Role RBAC Test Suite', () => {
  it('BB-01: Unauthenticated requests to protected APIs MUST return 401', async () => {
    const endpoints = ['/api/invoices', '/api/staff', '/api/buildings', '/api/tenants', '/api/dashboard/manager'];
    for (const ep of endpoints) {
      const res = await fetch(`${BASE_URL}${ep}`);
      assert.ok(res.status === 401 || res.status === 403, `${ep} returned ${res.status}, expected 401/403`);
    }
  });

  it('BB-02: Legacy ADMIN account MUST NOT be able to log in', async () => {
    const res = await loginAs('admin@building.com', 'admin123');
    assert.equal(res.ok, false, 'Deactivated legacy ADMIN must not establish a session');
  });

  it('BB-03: All 5 valid roles MUST authenticate and enforce strict API boundaries', async () => {
    const resident = await loginAs('resident@building.com', 'resident123');
    assert.equal(resident.ok, true, 'RESIDENT must log in');

    const resStaff = await fetch(`${BASE_URL}/api/staff`, { headers: { Cookie: resident.cookie } });
    assert.equal(resStaff.status, 403, 'RESIDENT cannot access /api/staff');

    const resAdminDash = await fetch(`${BASE_URL}/api/dashboard/admin`, { headers: { Cookie: resident.cookie } });
    assert.equal(resAdminDash.status, 403, 'Legacy /api/dashboard/admin must return 403');

    const manager = await loginAs('manager@building.com', 'manager123');
    assert.equal(manager.ok, true, 'MANAGER must log in');

    const mgrTenants = await fetch(`${BASE_URL}/api/tenants`, {
      method: 'POST',
      headers: { Cookie: manager.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'FORGED', name: 'Forged Tenant' }),
    });
    assert.equal(mgrTenants.status, 403, 'MANAGER cannot create platform tenants');

    const mgrDash = await fetch(`${BASE_URL}/api/dashboard/manager`, { headers: { Cookie: manager.cookie } });
    assert.equal(mgrDash.status, 200, 'MANAGER can access scoped dashboard');

    const tech = await loginAs('technician@building.com', 'tech123');
    assert.equal(tech.ok, true, 'STAFF_TECHNICIAN must log in');
    const techInv = await fetch(`${BASE_URL}/api/invoices`, { headers: { Cookie: tech.cookie } });
    assert.equal(techInv.status, 403, 'STAFF_TECHNICIAN cannot access invoices');

    const sec = await loginAs('security@building.com', 'security123');
    assert.equal(sec.ok, true, 'STAFF_SECURITY must log in');
    const secInv = await fetch(`${BASE_URL}/api/invoices`, { headers: { Cookie: sec.cookie } });
    assert.equal(secInv.status, 403, 'STAFF_SECURITY cannot access invoices');

    const rec = await loginAs('receptionist@building.com', 'recept123');
    assert.equal(rec.ok, true, 'STAFF_RECEPTIONIST must log in');
    const recInv = await fetch(`${BASE_URL}/api/invoices`, { headers: { Cookie: rec.cookie } });
    assert.equal(recInv.status, 403, 'STAFF_RECEPTIONIST cannot access invoices');
    const recBldg = await fetch(`${BASE_URL}/api/buildings`, { headers: { Cookie: rec.cookie } });
    assert.equal(recBldg.status, 200, 'STAFF_RECEPTIONIST can read scoped buildings');

    const resBldg = await fetch(`${BASE_URL}/api/buildings`, { headers: { Cookie: resident.cookie } });
    assert.equal(resBldg.status, 403, 'RESIDENT cannot read /api/buildings');
  });
});
