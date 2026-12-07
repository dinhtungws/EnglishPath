import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import type { Role } from "@/types/user";
import { isGoogleConfigured } from "../config";
import { effectiveRole, getUserById, upsertOnLogin } from "../repos/users";

/**
 * Cấu hình đăng nhập Google (NextAuth v4, phiên JWT).
 *
 * Bảo mật:
 * - Chỉ chấp nhận tài khoản Google đã xác minh email.
 * - Tài khoản bị admin khoá (disabled) không đăng nhập được.
 * - Vai trò KHÔNG được tin từ token: luôn tính lại từ ADMIN_EMAILS + dữ liệu server.
 */
export const authOptions: NextAuthOptions = {
  providers: isGoogleConfigured()
    ? [
        GoogleProvider({
          clientId: process.env.GOOGLE_CLIENT_ID as string,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          authorization: { params: { prompt: "select_account" } },
        }),
      ]
    : [],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider !== "google" || !profile?.email) return false;
      const googleProfile = profile as typeof profile & { email_verified?: boolean; picture?: string; sub?: string };
      if (googleProfile.email_verified === false) return false;

      const id = account.providerAccountId;
      const stored = await getUserById(id);
      if (stored?.disabled) return "/login?error=disabled";

      await upsertOnLogin({
        id,
        email: profile.email,
        name: profile.name ?? profile.email.split("@")[0],
        image: googleProfile.picture ?? null,
      });
      return true;
    },

    async jwt({ token, account }) {
      if (account?.provider === "google") token.uid = account.providerAccountId;
      if (token.uid) {
        const stored = await getUserById(token.uid);
        token.role = stored ? (effectiveRole(stored) as Role) : "user";
        if (stored) {
          token.name = stored.name;
          token.picture = stored.image ?? undefined;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user && token.uid) {
        session.user.id = token.uid;
        session.user.role = token.role ?? "user";
        if (token.name) session.user.name = token.name;
        session.user.image = (token.picture as string | undefined) ?? null;
      }
      return session;
    },
  },
};
