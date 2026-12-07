import Link from "next/link";
import { Card } from "@/components/ui/Card";

export default function NotFoundPage() {
  return (
    <Card className="mx-auto max-w-md space-y-4 py-10 text-center">
      <p className="font-display text-5xl font-bold">404</p>
      <h1 className="text-xl font-bold">Không tìm thấy trang này</h1>
      <p className="text-sm text-muted">Đường dẫn bạn mở không tồn tại hoặc bài học đã thay đổi.</p>
      <Link href="/" className="neo-btn bg-ink px-5 py-2.5 text-sm text-card">
        Về trang chủ
      </Link>
    </Card>
  );
}
