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

// ข้อความภาษาไทยของแต่ละสถานะ (ใช้แสดงผลอย่างเดียว)
const STATUS_LABELS: Record<string, string> = {
  PENDING: "รอดำเนินการ",
  PACKED: "แพ็กแล้ว",
  SHIPPED: "กำลังจัดส่ง",
  DELIVERED: "ส่งถึงแล้ว",
  CANCELLED: "ยกเลิก",
};

// backend ส่งเวลาแบบ UTC แต่ไม่มี Z ต่อท้าย ต้องเติมเอง ไม่งั้นเวลาจะคลาด 7 ชั่วโมง
function formatDate(value: string) {
  return new Date(value + "Z").toLocaleString("th-TH", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function App() {
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(
    null,
  );
  const [showForm, setShowForm] = useState(false);
  const [toDelete, setToDelete] = useState<Parcel | null>(null);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState(""); // ข้อความที่กำลังพิมพ์
  const [tracking, setTracking] = useState(""); // คำที่กดค้นหาแล้ว
  const [formError, setFormError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const totalPages = Math.max(1, Math.ceil(total / 5));

  function notify(text: string, ok: boolean) {
    setNotice({ text, ok });
  }

  // ข้อความแจ้งผลหายเองหลัง 4 วินาที
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/parcels?page=${page}&page_size=5&status=${filter}&tracking=${encodeURIComponent(tracking)}`,
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      setParcels(data.items);
      setTotal(data.total);
    } catch {
      notify("โหลดข้อมูลไม่สำเร็จ", false);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [page, filter, tracking]);

  async function changeStatus(id: number, status: string) {
    try {
      const res = await fetch(`/api/parcels/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      notify(res.ok ? "เปลี่ยนสถานะสำเร็จ" : data.detail, res.ok);
      load();
    } catch {
      notify("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้", false);
    }
  }

  async function deleteParcel(id: number) {
    try {
      const res = await fetch(`/api/parcels/${id}`, { method: "DELETE" });
      const data = await res.json();
      notify(res.ok ? "ลบพัสดุสำเร็จ" : data.detail, res.ok);
      // ถ้าลบอันสุดท้ายของหน้า (และไม่ใช่หน้า 1) ให้ถอยไปหน้าก่อนหน้า
      if (res.ok && parcels.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch {
      notify("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้", false);
    } finally {
      setToDelete(null);
    }
  }

  return (
    <>
      <header className="topbar">
        <span className="logo">📦</span>
        <div>
          <strong>Parcel Tracker</strong>
          <small>ระบบจัดการพัสดุ</small>
        </div>
      </header>

      <main className="container">
        <div className="page-head">
          <div>
            <h1>จัดการพัสดุ</h1>
            <p>ติดตามและอัปเดตสถานะการจัดส่งทั้งหมดในที่เดียว</p>
          </div>
          <button
            className="primary"
            onClick={() => {
              setFormError("");
              setShowForm(true);
            }}
          >
            + เพิ่มพัสดุ
          </button>
        </div>

        {notice && (
          <p className={`notice ${notice.ok ? "ok" : "error"}`}>
            {notice.text}
          </p>
        )}

        {showForm && (
          <div className="overlay">
            <div className="modal" role="dialog" aria-label="เพิ่มพัสดุ">
              <div className="modal-head">
                <h2>เพิ่มพัสดุ</h2>
                <button onClick={() => setShowForm(false)}>ปิด</button>
              </div>
              {formError && <p className="notice error">{formError}</p>}
              <CreateForm
                onError={setFormError}
                onCreated={() => {
                  setShowForm(false);
                  notify("สร้างพัสดุสำเร็จ", true);
                  if (page === 1) load();
                  else setPage(1);
                }}
              />
            </div>
          </div>
        )}

        {toDelete && (
          <div className="overlay">
            <div className="modal" role="dialog" aria-label="ยืนยันการลบพัสดุ">
              <div className="modal-head">
                <h2>ยืนยันการลบ</h2>
                <button onClick={() => setToDelete(null)}>ปิด</button>
              </div>
              <p>
                ต้องการลบพัสดุเลข <strong>{toDelete.tracking_number}</strong>{" "}
                ใช่หรือไม่?
              </p>
              <div className="actions">
                <button onClick={() => setToDelete(null)}>ยกเลิก</button>
                <button
                  className="danger"
                  onClick={() => deleteParcel(toDelete.id)}
                >
                  ยืนยันลบ
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="card filter">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setTracking(search.trim());
              setPage(1);
            }}
          >
            <input
              aria-label="ค้นหาเลขพัสดุ"
              placeholder="ค้นหาเลขพัสดุ"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button>ค้นหา</button>
          </form>
          <label htmlFor="status">กรองตามสถานะ</label>
          <select
            id="status"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">ทุกสถานะ</option>
            {Object.keys(NEXT).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>

        <h2>
          รายการพัสดุ<small>{total} รายการ</small>
        </h2>
        {loading && <p>กำลังโหลด...</p>}

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>เลขพัสดุ</th>
                <th>ผู้ส่ง</th>
                <th>ผู้รับ</th>
                <th>ปลายทาง</th>
                <th>สถานะ</th>
                <th>สร้างเมื่อ</th>
                <th>อัปเดตล่าสุด</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {parcels.map((p) => (
                <tr key={p.id}>
                  <td>{p.tracking_number}</td>
                  <td>{p.sender_name}</td>
                  <td>{p.receiver_name}</td>
                  <td>{p.destination}</td>
                  <td>
                    <span className={`badge ${p.status}`}>
                      {STATUS_LABELS[p.status]}
                    </span>
                  </td>
                  <td>{formatDate(p.created_at)}</td>
                  <td>{formatDate(p.updated_at)}</td>
                  <td>
                    <div className="actions">
                      {NEXT[p.status].map((s) => (
                        <button key={s} onClick={() => changeStatus(p.id, s)}>
                          {STATUS_LABELS[s]}
                        </button>
                      ))}
                      <button
                        className="danger"
                        onClick={() => setToDelete(p)}
                      >
                        ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && parcels.length === 0 && (
                <tr>
                  <td colSpan={8} className="empty">
                    ไม่มีพัสดุ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            ก่อนหน้า
          </button>
          <span>
            หน้า {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            ถัดไป
          </button>
        </div>
      </main>
    </>
  );
}