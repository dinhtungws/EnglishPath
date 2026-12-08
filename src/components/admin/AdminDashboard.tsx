"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { cn, formatNumber } from "@/lib/utils";
import type { DataMeta } from "@/types/content";
import { ContentCatalogView, type CatalogGrammar, type CatalogLesson } from "./ContentCatalogView";
import { DictionaryOverrideManager } from "./DictionaryOverrideManager";
import { UserManagementTable, type AdminUserRow } from "./UserManagementTable";

type Tab = "users" | "dictionary" | "content";

interface AdminDashboardProps {
  currentUserId: string;
  stats: {
    totalUsers: number;
    admins: number;
    activeToday: number;
    totalXp: number;
  };
  users: AdminUserRow[];
  overrides: Record<string, string>;
  partsOfSpeech: string[];
  meta: DataMeta;
  lessons: CatalogLesson[];
  grammar: CatalogGrammar[];
}

export function AdminDashboard({
  currentUserId,
  stats,
  users,
  overrides,
  partsOfSpeech,
  meta,
  lessons,
  grammar,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<Tab>("users");

  return (
    <div className="space-y-6">
      {/* 4 KPI */}
      <div className="motion-stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Tổng tài khoản</p>
          <p className="mt-1 font-display text-3xl font-bold">{stats.totalUsers}</p>
          <p className="text-xs text-muted">Trong đó {stats.admins} Admin</p>
        </Card>
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Học hôm nay</p>
          <p className="mt-1 font-display text-3xl font-bold text-good">{stats.activeToday}</p>
          <p className="text-xs text-muted">Học viên có hoạt động</p>
        </Card>
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Tổng XP toàn hệ thống</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber-600">{formatNumber(stats.totalXp)}</p>
          <p className="text-xs text-muted">Cộng dồn từ mọi học viên</p>
        </Card>
        <Card className="hover:-translate-y-0.5 hover:shadow-neo-lg">
          <p className="text-xs font-bold uppercase text-muted">Kho học liệu chuẩn</p>
          <p className="mt-1 font-display text-3xl font-bold">{meta.dictionary.total.toLocaleString("vi-VN")}</p>
          <p className="text-xs text-muted">
            {meta.lessons} bài từ · {meta.grammarTopics} ngữ pháp
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "users" as const, label: "👥 Người dùng & Phân quyền" },
          { id: "dictionary" as const, label: "✏️ Biên tập Từ điển" },
          { id: "content" as const, label: "📦 Kho học liệu" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "neo-btn px-4 py-2 text-sm",
              tab === item.id ? "bg-ink text-card" : "bg-card text-ink hover:bg-paper",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div key={tab} className="motion-panel-in">
        {tab === "users" && <UserManagementTable initialUsers={users} currentUserId={currentUserId} />}
        {tab === "dictionary" && (
          <DictionaryOverrideManager initialOverrides={overrides} partsOfSpeech={partsOfSpeech} />
        )}
        {tab === "content" && <ContentCatalogView meta={meta} lessons={lessons} grammar={grammar} />}
      </div>
    </div>
  );
}
