# Kiểm thử tải (k6) & Kiểm thử hộp đen API (K-Home)

## 1. Kiểm thử hộp đen API (`tests/blackbox-api.test.ts`)
Kiểm tra trực tiếp qua HTTP vào server đang chạy (`next start` hoặc `next dev`):
- Từ chối truy cập chưa xác thực (`401`/`403`)
- Chặn tài khoản `ADMIN` cũ đã bị vô hiệu hóa
- Xác thực thành công cả 5 vai trò (`MANAGER`, `STAFF_TECHNICIAN`, `STAFF_SECURITY`, `STAFF_RECEPTIONIST`, `RESIDENT`) và kiểm tra ma trận `403`

Chạy khi server đang lắng nghe ở `http://127.0.0.1:3000`:
```bash
npx tsx --test tests/blackbox-api.test.ts
```

## 2. Kiểm thử tải (`k6`)
Cài đặt `k6` (https://k6.io/docs/get-started/installation/), khởi động bản dựng production (`npx next build --webpack && npm start`), sau đó chạy:
```bash
k6 run tests/load/k6-normal-day.js
k6 run tests/load/k6-ramp-up.js
```
