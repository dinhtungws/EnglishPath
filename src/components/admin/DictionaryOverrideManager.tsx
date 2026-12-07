"use client";

import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { posLabel } from "@/lib/utils";

interface DictionaryOverrideManagerProps {
  initialOverrides: Record<string, string>;
  partsOfSpeech: string[];
}

export function DictionaryOverrideManager({
  initialOverrides,
  partsOfSpeech,
}: DictionaryOverrideManagerProps) {
  const [overrides, setOverrides] = useState<Record<string, string>>(initialOverrides);
  const [word, setWord] = useState("");
  const [pos, setPos] = useState("noun");
  const [vi, setVi] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/admin/overrides", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word, pos, vi }),
      });
      const data = (await res.json()) as { key?: string; vi?: string; error?: string };
      if (!res.ok || !data.key || !data.vi) {
        setMessage(data.error ?? "Lưu thất bại");
        return;
      }
      setOverrides((prev) => ({ ...prev, [data.key as string]: data.vi as string }));
      setWord("");
      setVi("");
      setMessage(`Đã lưu nghĩa tiếng Việt cho "${data.key}".`);
    } finally {
      setSaving(false);
    }
  }

  async function remove(key: string) {
    const res = await fetch(`/api/admin/overrides?key=${encodeURIComponent(key)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setOverrides((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  }

  const entries = Object.entries(overrides).sort(([a], [b]) => a.localeCompare(b));

  return (
    <Card className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Biên tập nghĩa tiếng Việt cho Từ điển</h2>
        <p className="text-xs text-muted">
          Bổ sung hoặc chỉnh nghĩa tiếng Việt cho bất kỳ từ nào trong 7.964 mục CEFR-J. Thay đổi có hiệu lực ngay lập
          tức trên trang Từ điển.
        </p>
      </div>

      <form onSubmit={save} className="grid gap-3 md:grid-cols-[1fr_auto_1.5fr_auto]">
        <input
          type="text"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Từ tiếng Anh (vd: achieve)"
          required
          className="rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-medium"
        />
        <select
          value={pos}
          onChange={(e) => setPos(e.target.value)}
          aria-label="Từ loại"
          className="rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold"
        >
          {partsOfSpeech.map((p) => (
            <option key={p} value={p}>
              {posLabel(p)} ({p})
            </option>
          ))}
        </select>
        <input
          type="text"
          value={vi}
          onChange={(e) => setVi(e.target.value)}
          placeholder="Nghĩa tiếng Việt (vd: đạt được, hoàn thành)"
          required
          className="rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-medium"
        />
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Đang lưu..." : "Lưu nghĩa"}
        </Button>
      </form>

      {message ? <p className="text-xs font-bold text-good">{message}</p> : null}

      {entries.length === 0 ? (
        <p className="rounded-xl border-2 border-dashed border-ink/30 bg-paper py-6 text-center text-xs text-muted">
          Chưa có mục chỉnh sửa thủ công nào. Từ điển hiện dùng nghĩa từ 28 bài biên soạn + định nghĩa WordNet.
        </p>
      ) : (
        <ul className="divide-y divide-ink/15 rounded-xl border-2 border-ink bg-paper">
          {entries.map(([key, meaning]) => {
            const [w, p] = key.split("|");
            return (
              <li key={key} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{w}</span>
                  <Badge className="bg-card">{posLabel(p ?? "")}</Badge>
                  <span>→ {meaning}</span>
                </div>
                <Button size="sm" variant="bad" onClick={() => void remove(key)}>
                  Xoá
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
