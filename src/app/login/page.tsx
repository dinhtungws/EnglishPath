import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginCard } from "@/components/auth/LoginCard";
import { getCurrentUser } from "@/server/auth/session";
import { getAuthStatus } from "@/server/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đăng nhập bằng Gmail",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: { callbackUrl?: string; error?: string };
}) {
  const user = await getCurrentUser();
  const callbackUrl = searchParams?.callbackUrl?.startsWith("/") ? searchParams.callbackUrl : "/roadmap";
  if (user) redirect(callbackUrl);

  const status = getAuthStatus();

  return (
    <div className="py-6">
      <LoginCard
        googleConfigured={status.googleConfigured}
        adminConfigured={status.adminConfigured}
        callbackUrl={callbackUrl}
        error={searchParams?.error}
      />
    </div>
  );
}
