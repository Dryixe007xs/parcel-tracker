from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from status import can_change


app = FastAPI()

@app.get("/check")
def check(current: str, new: str):
    return {"result": can_change(current, new)}

parcels = []

class NewParcel(BaseModel):
    tracking_number: str = Field(min_length=1)
    sender_name: str = Field(min_length=1)
    receiver_name: str = Field(min_length=1)
    destination: str = Field(min_length=1)

@app.post("/parcels")
def create_parcel(data: NewParcel):
    for p in parcels:
        if p["tracking_number"] == data.tracking_number:
            raise HTTPException(409, "tracking number ซ้ำ")
    parcel = data.model_dump()
    parcel["id"] = len(parcels) + 1
    parcel["status"] = "PENDING"
    parcels.append(parcel)
    return parcel

@app.get("/parcels")
def list_parcels(status: str = "", page: int = 1, page_size: int = 10):
    result = parcels

    # กรอง: ถ้าระบุสถานะมา เอาเฉพาะที่ตรง
    if status:
        result = [p for p in result if p["status"] == status]

    # แบ่งหน้า
    start = (page - 1) * page_size
    end = start + page_size

    return {"items": result[start:end], "total": len(result), "page": page}

# หาพัสดุจากเลข id
def find_parcel(parcel_id: int):
    for p in parcels:
        if p["id"] == parcel_id:
            return p
    raise HTTPException(404, "ไม่พบพัสดุ")

@app.get("/parcels/{parcel_id}")
def get_parcel(parcel_id: int):
    return find_parcel(parcel_id)

@app.patch("/parcels/{parcel_id}/status")
def update_status(parcel_id: int, new: str):
    parcel = find_parcel(parcel_id)
    if not can_change(parcel["status"], new):
        raise HTTPException(409, "เปลี่ยนสถานะแบบนี้ไม่ได้")
    parcel["status"] = new
    return parcel