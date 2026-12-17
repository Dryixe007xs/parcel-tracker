# Mini Parcel & Status Tracker

ระบบติดตามพัสดุขนาดเล็ก สร้างพัสดุ ดูรายการ และเปลี่ยนสถานะตามกฎที่กำหนด

## Tech Stack

- Frontend: React (TypeScript) + Vite
- Backend: FastAPI (Python)
- Database: PostgreSQL 17
- Cache: Redis 7 (cache ของ `GET /parcels/:id`, TTL 60 วินาที)
- Docker Compose

## ความสามารถของหน้าเว็บ

- ตารางรายการพัสดุ แบ่งหน้าละ 5 รายการ
- ค้นหาด้วยเลขพัสดุ และกรองตามสถานะ
- เพิ่มพัสดุผ่านฟอร์มแบบ popup
- เปลี่ยนสถานะและลบพัสดุ
- แสดงสถานะกำลังโหลด และข้อความสำเร็จ / ผิดพลาด

## วิธีรัน

1. ติดตั้ง Docker Desktop และเปิดโปรแกรมให้พร้อมใช้งาน
2. เปิดเทอร์มินัลที่โฟลเดอร์หลักของโปรเจกต์ แล้วรันคำสั่ง:

```
docker compose up -d --build
```

3. เปิดดูที่:
- หน้าเว็บ: http://localhost:5173
- API docs (Swagger): http://localhost:8000/docs

ไม่จำเป็นต้องสร้างไฟล์ `.env` เพราะมีค่าเริ่มต้นใน `docker-compose.yml` อยู่แล้ว
ถ้าต้องการเปลี่ยนค่า ให้ copy `.env.example` เป็น `.env` แล้วแก้ค่าได้

## หยุดระบบ

```
docker compose down
```

## วิธีเทสต์ (Unit test ฝั่ง backend)

ต้องมี Python 3.12 ติดตั้งไว้ แล้วรัน:

```
cd backend
pip install -r requirements.txt
python -m pytest -v
```

## กฎการเปลี่ยนสถานะ

สถานะเริ่มต้นของพัสดุใหม่คือ `PENDING` เสมอ

```
PENDING -> PACKED -> SHIPPED -> DELIVERED
```

- ห้ามข้ามขั้นและห้ามย้อนกลับ
- `CANCELLED` ทำได้เฉพาะตอนที่สถานะเป็น `PENDING` หรือ `PACKED`
- `DELIVERED` และ `CANCELLED` เป็นสถานะสุดท้าย เปลี่ยนต่อไม่ได้
- เปลี่ยนสถานะผิดกฎ API จะตอบ `409`

## API

| Method | Path | หน้าที่ |
|---|---|---|
| POST | `/parcels` | สร้างพัสดุ (tracking number ซ้ำได้ `409`) |
| GET | `/parcels` | รายการพัสดุ รองรับ `page`, `page_size`, `status`, `tracking` (ค้นหาบางส่วนของเลขพัสดุ) |
| GET | `/parcels/{id}` | ดูพัสดุตาม id (มี cache ด้วย Redis) |
| PATCH | `/parcels/{id}/status` | เปลี่ยนสถานะ ส่ง body เป็น `{"status": "PACKED"}` |
| DELETE | `/parcels/{id}` | ลบพัสดุ (ไม่พบได้ `404`) |