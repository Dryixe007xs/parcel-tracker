import { useEffect, useState } from "react";
import CreateForm from "./CreateForm";

type Parcel = {
  id: number;
  tracking_number: string;
  receiver_name: string;
  destination: string;
  status: string;
};

// สถานะนี้ ไปต่อเป็นอะไรได้บ้าง
const NEXT: Record<string, string[]> = {
  PENDING: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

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
            <th>ผู้รับ</th>
            <th>ปลายทาง</th>
            <th>สถานะ</th>
            <th>เปลี่ยนเป็น</th>
          </tr>
        </thead>
        <tbody>
          {parcels.map((p) => (
            <tr key={p.id}>
              <td>{p.tracking_number}</td>
              <td>{p.receiver_name}</td>
              <td>{p.destination}</td>
              <td>{p.status}</td>
              <td>
                {NEXT[p.status].map((s) => (
                  <button key={s} onClick={() => changeStatus(p.id, s)}>
                    {s}
                  </button>
                ))}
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
