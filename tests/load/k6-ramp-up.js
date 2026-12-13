import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';

export const options = {
  stages: [
    { duration: '30s', target: 50 },
    { duration: '1m', target: 100 },
    { duration: '2m', target: 200 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export function setup() {
  const csrfRes = http.get(`${BASE_URL}/api/auth/csrf`);
  const csrfToken = csrfRes.json('csrfToken');
  const loginRes = http.post(
    `${BASE_URL}/api/auth/callback/credentials`,
    {
      email: 'resident@building.com',
      password: 'resident123',
      csrfToken,
      json: 'true',
    },
    { redirects: 0 }
  );
  return { cookies: loginRes.cookies };
}

export default function () {
  const res = http.get(`${BASE_URL}/api/resident/dashboard`);
  check(res, {
    'status is 200 or 401': (r) => r.status === 200 || r.status === 401,
  });
  sleep(1);
}
