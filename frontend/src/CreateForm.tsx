import { useState } from "react";

const EMPTY = {
  tracking_number: "",
  sender_name: "",
  receiver_name: "",
  destination: "",
};

// ป้ายภาษาไทยของแต่ละช่อง
const LABELS: Record<string, string> = {
  tracking_number: "เลขพัสดุ",
  sender_name: "ชื่อผู้ส่ง",
  receiver_name: "ชื่อผู้รับ",
  destination: "ปลายทาง",
};

type Props = {
  onCreated: () => void;
  onError: (message: string) => void;
};

export default function CreateForm({ onCreated, onError }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  async function submit(e: { preventDefault: () => void }) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/parcels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm(EMPTY);
        onCreated();
      } else {
        const data = await res.json();
        onError(
          typeof data.detail === "string"
            ? data.detail
            : "กรุณากรอกข้อมูลให้ครบ",
        );
      }
    } catch {
      onError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้");
    } finally {
      setSaving(false); // ปลดล็อกปุ่มเสมอ
    }
  }

  return (
    <form onSubmit={submit}>
      {Object.keys(EMPTY).map((key) => (
        <input
          key={key}
          placeholder={LABELS[key]}
          required
          value={form[key as keyof typeof EMPTY]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      ))}
      <button disabled={saving}>
        {saving ? "กำลังบันทึก..." : "สร้างพัสดุ"}
      </button>
    </form>
  );
}