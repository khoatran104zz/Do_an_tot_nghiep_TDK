import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';

export const options = {
  scenarios: {
    resident_normal_day: {
      executor: 'constant-vus',
      vus: 100,
      duration: '3m',
      exec: 'residentFlow',
    },
    manager_normal_day: {
      executor: 'constant-vus',
      vus: 10,
      duration: '3m',
      exec: 'managerFlow',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    'http_req_duration{group:::api_read}': ['p(95)<500'],
  },
};

function login(email, password) {
  const csrfRes = http.get(`${BASE_URL}/api/auth/csrf`);
  const csrfToken = csrfRes.json('csrfToken');
  http.post(
    `${BASE_URL}/api/auth/callback/credentials`,
    { email, password, csrfToken, json: 'true' },
    { redirects: 0 }
  );
}

export function residentFlow() {
  login('resident@building.com', 'resident123');
  const endpoints = ['/api/resident/dashboard', '/api/invoices', '/api/notifications', '/api/polls'];
  for (const ep of endpoints) {
    const res = http.get(`${BASE_URL}${ep}`, { tags: { group: 'api_read' } });
    check(res, { 'status is 200': (r) => r.status === 200 });
  }
  sleep(2);
}

export function managerFlow() {
  login('manager@building.com', 'manager123');
  const endpoints = ['/api/dashboard/manager', '/api/apartments', '/api/feedbacks', '/api/reports/data?type=REVENUE'];
  for (const ep of endpoints) {
    const res = http.get(`${BASE_URL}${ep}`, { tags: { group: 'api_read' } });
    check(res, { 'status is 200': (r) => r.status === 200 });
  }
  sleep(2);
}
