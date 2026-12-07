import Link from "next/link";
import { Card } from "@/components/ui/Card";

interface AuthGateCardProps {
  title: string;
  description: string;
  callbackUrl: string;
}

export function AuthGateCard({ title, description, callbackUrl }: AuthGateCardProps) {
  return (
    <Card className="mx-auto max-w-lg text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-ink bg-accent text-2xl shadow-neo-sm">
        🔒
      </div>
      <h1 className="mt-4 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="neo-btn bg-ink px-5 py-2.5 text-sm text-card"
        >
          Đăng nhập bằng Gmail (Miễn phí)
        </Link>
        <Link href="/roadmap" className="neo-btn bg-paper px-5 py-2.5 text-sm">
          Quay lại lộ trình
        </Link>
      </div>
    </Card>
  );
}
