import os
import redis
import json
from fastapi.encoders import jsonable_encoder  # แปลง parcel เป็น dict
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import func, select
from typing import Literal  # ใช้กำหนดว่ารับได้แค่ค่าที่ระบุ

from database import Parcel, Session
from status import can_change

app = FastAPI()

cache = redis.Redis.from_url(
    os.getenv("REDIS_URL", "redis://localhost:6379"),
    decode_responses=True,  # ให้อ่านออกมาเป็นข้อความ ไม่ใช่ bytes
)

# แบบฟอร์มสร้างพัสดุ
class NewParcel(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    tracking_number: str = Field(min_length=1)
    sender_name: str = Field(min_length=1)
    receiver_name: str = Field(min_length=1)
    destination: str = Field(min_length=1)

class StatusUpdate(BaseModel):
    status: Literal["PENDING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"]
    
# หาพัสดุจาก id
def find_parcel(db, parcel_id: int):
    parcel = db.get(Parcel, parcel_id)
    if parcel is None:
        raise HTTPException(404, "ไม่พบพัสดุ")
    return parcel

# สร้างพัสดุ
@app.post("/parcels")
def create_parcel(data: NewParcel):
    with Session() as db:
        same = db.scalar(select(Parcel).where(Parcel.tracking_number == data.tracking_number))
        if same:
            raise HTTPException(409, "tracking number ซ้ำ")
        parcel = Parcel(**data.model_dump())
        db.add(parcel)
        db.commit()
        return parcel

# ดูรายการ
@app.get("/parcels")
def list_parcels(
    status: str = "",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
):
    with Session() as db:
        query = select(Parcel)
        if status:
            query = query.where(Parcel.status == status)
        total = db.scalar(select(func.count()).select_from(query.subquery()))
        start = (page - 1) * page_size
        items = db.scalars(query.order_by(Parcel.id.desc()).offset(start).limit(page_size)).all()
        return {"items": items, "total": total, "page": page}

# ดูรายตัว
@app.get("/parcels/{parcel_id}")
def get_parcel(parcel_id: int):
    key = f"parcel:{parcel_id}"

    saved = cache.get(key)
    if saved:
        return json.loads(saved)

    with Session() as db:
        data = jsonable_encoder(find_parcel(db, parcel_id))
        cache.set(key, json.dumps(data), ex=60)
        return data

# เปลี่ยนสถานะ
@app.patch("/parcels/{parcel_id}/status")
def update_status(parcel_id: int, data: StatusUpdate):
    with Session() as db:
        parcel = find_parcel(db, parcel_id)
        if not can_change(parcel.status, data.status):
            raise HTTPException(409, "เปลี่ยนสถานะแบบนี้ไม่ได้")
        parcel.status = data.status
        db.commit()
        cache.delete(f"parcel:{parcel_id}")  # ลบของเก่าหลังบันทึกแล้ว
        return parcel

# ลบพัสดุ
@app.delete("/parcels/{parcel_id}")
def delete_parcel(parcel_id: int):
    with Session() as db:
        parcel = find_parcel(db, parcel_id)
        db.delete(parcel)
        db.commit()
        cache.delete(f"parcel:{parcel_id}")  # ลบของเก่าหลังลบแล้ว
        return {"message": "ลบพัสดุเรียบร้อยแล้ว"}