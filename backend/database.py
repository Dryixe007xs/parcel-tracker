import os
from datetime import datetime
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

# บอกว่าฐานข้อมูลอยู่ที่ไหน
engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///parcel.db"))
Session = sessionmaker(engine, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

# หัวตารางพัสดุ
class Parcel(Base):
    __tablename__ = "parcels"

    id: Mapped[int] = mapped_column(primary_key=True)
    tracking_number: Mapped[str] = mapped_column(unique=True)
    sender_name: Mapped[str]
    receiver_name: Mapped[str]
    destination: Mapped[str]
    status: Mapped[str] = mapped_column(default="PENDING")
    created_at: Mapped[datetime] = mapped_column(default=datetime.now)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.now, onupdate=datetime.now)

# สร้างตารางถ้ายังไม่มี
Base.metadata.create_all(engine)