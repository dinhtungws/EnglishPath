/** Ghép tên lớp CSS, bỏ giá trị falsy. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("vi-VN").format(value);
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

/** Tên từ loại hiển thị bằng tiếng Việt. */
export function posLabel(pos: string): string {
  const map: Record<string, string> = {
    noun: "danh từ",
    verb: "động từ",
    adjective: "tính từ",
    adverb: "trạng từ",
    preposition: "giới từ",
    pronoun: "đại từ",
    conjunction: "liên từ",
    determiner: "từ hạn định",
    number: "số từ",
    exclamation: "thán từ",
    particle: "tiểu từ",
  };
  return map[pos] ?? pos;
}
