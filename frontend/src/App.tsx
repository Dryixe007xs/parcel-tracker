import { useEffect, useState } from "react";
import CreateForm from "./CreateForm";

type Parcel = {
  id: number;
  tracking_number: string;
  sender_name: string;
  receiver_name: string;
  destination: string;
  status: string;
  created_at: string;
  updated_at: string;
};

// สถานะนี้ ไปต่อเป็นอะไรได้บ้าง
const NEXT: Record<string, string[]> = {
  PENDING: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

// backend ส่งเวลาแบบ UTC แต่ไม่มี Z ต่อท้าย ต้องเติมเอง ไม่งั้นเวลาจะคลาด 7 ชั่วโมง
function formatDate(value: string) {
  return new Date(value + "Z").toLocaleString("th-TH");
}

export default function App() {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / 5));

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/parcels?page=${page}&page_size=5&status=${filter}`,
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      setParcels(data.items);
      setTotal(data.total);
    } catch {
      setMessage("โหลดข้อมูลไม่สำเร็จ");
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [page, filter]);

  async function changeStatus(id: number, status: string) {
    try {
      const res = await fetch(`/api/parcels/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      setMessage(res.ok ? "เปลี่ยนสถานะสำเร็จ" : data.detail);
      load();
    } catch {
      setMessage("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    }
  }

  async function deleteParcel(id: number) {
    if (!window.confirm("ต้องการลบพัสดุนี้ใช่หรือไม่?")) return;
    try {
      const res = await fetch(`/api/parcels/${id}`, { method: "DELETE" });
      const data = await res.json();
      setMessage(res.ok ? "ลบพัสดุสำเร็จ" : data.detail);
      // ถ้าลบอันสุดท้ายของหน้า (และไม่ใช่หน้า 1) ให้ถอยไปหน้าก่อนหน้า
      if (res.ok && parcels.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch {
      setMessage("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    }
  }

  return (
    <div>
      <h1>Parcel Tracker</h1>
      <CreateForm
        onError={setMessage}
        onCreated={() => {
          setMessage("สร้างพัสดุสำเร็จ");
          if (page === 1) load();
          else setPage(1);
        }}
      />
      {message && <p>{message}</p>}
      {loading && <p>กำลังโหลด...</p>}

      <select
        value={filter}
        onChange={(e) => {
          setFilter(e.target.value);
          setPage(1);
        }}
      >
        <option value="">ทั้งหมด</option>
        {Object.keys(NEXT).map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <table border={1} cellPadding={8}>
        <thead>
          <tr>
            <th>Tracking</th>
            <th>ผู้ส่ง</th>
            <th>ผู้รับ</th>
            <th>ปลายทาง</th>
            <th>สถานะ</th>
            <th>สร้างเมื่อ</th>
            <th>อัปเดตล่าสุด</th>
            <th>เปลี่ยนเป็น</th>
            <th>ลบ</th>
          </tr>
        </thead>
        <tbody>
          {parcels.map((p) => (
            <tr key={p.id}>
              <td>{p.tracking_number}</td>
              <td>{p.sender_name}</td>
              <td>{p.receiver_name}</td>
              <td>{p.destination}</td>
              <td>{p.status}</td>
              <td>{formatDate(p.created_at)}</td>
              <td>{formatDate(p.updated_at)}</td>
              <td>
                {NEXT[p.status].map((s) => (
                  <button key={s} onClick={() => changeStatus(p.id, s)}>
                    {s}
                  </button>
                ))}
              </td>
              <td>
                <button onClick={() => deleteParcel(p.id)}>ลบ</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div>
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
          ก่อนหน้า
        </button>
        <span>
          {" "}
          หน้า {page} / {totalPages}{" "}
        </span>
        <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
          ถัดไป
        </button>
      </div>
    </div>
  );
}