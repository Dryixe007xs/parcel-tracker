#กำหนดค่าสถานะว่าอันไหนไปต่อได้หรือไม่ได้บ้าง
ALLOWED = {
    "PENDING": ["PACKED", "CANCELLED"],
    "PACKED": ["SHIPPED", "CANCELLED"],
    "SHIPPED": ["DELIVERED"],
    "DELIVERED": [],
    "CANCELLED": [],
}

#สร้างคำสั่งเช็คสถานะปัจจุบันว่ามีสิทธิ์เปลี่ยนไปสถานะใหม่หรือไม่
def can_change(current, new):
    return new in ALLOWED[current]

