"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatDate, formatNumber } from "@/lib/utils";
import type { Role } from "@/types/user";

export interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: Role;
  isEnvAdmin: boolean;
  disabled: boolean;
  createdAt: string;
  lastLoginAt: string;
  xp: number;
  lessonsDone: number;
}

interface UserManagementTableProps {
  initialUsers: AdminUserRow[];
  currentUserId: string;
}

export function UserManagementTable({ initialUsers, currentUserId }: UserManagementTableProps) {
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function patchUser(id: string, payload: { role?: Role; disabled?: boolean }) {
    setBusyId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; user?: Partial<AdminUserRow> };
      if (!res.ok) {
        setError(data.error ?? "Không thể cập nhật người dùng");
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.id === id
            ? {
                ...u,
                role: (data.user?.role as Role) ?? u.role,
                disabled: data.user?.disabled ?? u.disabled,
              }
            : u,
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Quản lý tài khoản ({users.length})</h2>
          <p className="text-xs text-muted">
            Cấp/thu hồi quyền Admin hoặc khoá tài khoản. Tài khoản trong <code>ADMIN_EMAILS</code> được bảo vệ ở tầng
            server.
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border-2 border-ink bg-rose-100 p-3 text-sm font-semibold text-zinc-950">
          {error}
        </div>
      ) : null}

      {users.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Chưa có người dùng nào đăng nhập.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-ink text-xs uppercase text-muted">
                <th className="py-2 pr-3">Người dùng</th>
                <th className="py-2 pr-3">Vai trò</th>
                <th className="py-2 pr-3">Tiến độ</th>
                <th className="py-2 pr-3">Đăng nhập cuối</th>
                <th className="py-2 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/15">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                const lockedControls = isSelf || u.isEnvAdmin || busyId === u.id;

                return (
                  <tr key={u.id}>
                    <td className="py-3 pr-3">
                      <p className="font-bold">
                        {u.name} {isSelf ? <span className="text-xs text-muted">(bạn)</span> : null}
                      </p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </td>
                    <td className="py-3 pr-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge className={u.role === "admin" ? "bg-brand text-white" : "bg-paper"}>
                          {u.role === "admin" ? "Admin" : "User"}
                        </Badge>
                        {u.isEnvAdmin ? <Badge className="bg-accent">ENV</Badge> : null}
                        {u.disabled ? <Badge className="bg-rose-200">Đã khoá</Badge> : null}
                      </div>
                    </td>
                    <td className="py-3 pr-3 text-xs">
                      <p className="font-semibold">{formatNumber(u.xp)} XP</p>
                      <p className="text-muted">{u.lessonsDone} bài xong</p>
                    </td>
                    <td className="py-3 pr-3 text-xs text-muted">{formatDate(u.lastLoginAt)}</td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          disabled={lockedControls}
                          onClick={() => void patchUser(u.id, { role: u.role === "admin" ? "user" : "admin" })}
                        >
                          {u.role === "admin" ? "Hạ User" : "Cấp Admin"}
                        </Button>
                        <Button
                          size="sm"
                          variant={u.disabled ? "good" : "bad"}
                          disabled={lockedControls}
                          onClick={() => void patchUser(u.id, { disabled: !u.disabled })}
                        >
                          {u.disabled ? "Mở khoá" : "Khoá"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
