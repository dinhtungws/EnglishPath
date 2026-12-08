import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Chính sách bảo mật — Privacy Policy",
  description: "Chính sách quyền riêng tư và bảo vệ dữ liệu người dùng của nền tảng học tiếng Anh EnglishPath.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border-2 border-ink bg-surface p-6 shadow-[4px_4px_0_0_var(--ink)] sm:p-8">
      <header className="space-y-2 border-b-2 border-ink/15 pb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">EnglishPath · Privacy Policy</p>
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">Chính sách bảo mật</h1>
        <p className="text-sm text-muted">Cập nhật lần cuối: 09/12/2026</p>
      </header>

      <section className="space-y-2 text-sm leading-relaxed text-ink/90">
        <h2 className="text-base font-bold text-ink">1. Dữ liệu chúng tôi thu thập</h2>
        <p>
          Khi bạn đăng nhập vào <strong>EnglishPath</strong> bằng tài khoản Google (Google OAuth), ứng dụng chỉ yêu cầu
          thông tin hồ sơ cơ bản gồm: <strong>tên hiển thị, địa chỉ email và ảnh đại diện</strong>. Chúng tôi không truy
          cập danh bạ, email, Google Drive hay bất kỳ dữ liệu riêng tư nào khác.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/90">
        <h2 className="text-base font-bold text-ink">2. Mục đích sử dụng dữ liệu</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Đồng bộ tiến độ học tập (XP, chuỗi ngày học, từ vựng SRS, bài ngữ pháp đã hoàn thành) giữa các thiết bị.</li>
          <li>Hiển thị tên và ảnh đại diện trong chế độ Đấu trường từ vựng PvP 1v1 và Bảng xếp hạng (nếu bạn bật hồ sơ công khai).</li>
          <li>Không bán, không chia sẻ thông tin cá nhân cho bên thứ ba vì mục đích quảng cáo.</li>
        </ul>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/90">
        <h2 className="text-base font-bold text-ink">3. Lưu trữ &amp; Quyền kiểm soát của người dùng</h2>
        <p>
          Dữ liệu tài khoản và tiến độ học tập được lưu trữ an toàn trên máy chủ cơ sở dữ liệu bảo mật. Bạn có thể ẩn hồ
          sơ khỏi Bảng xếp hạng bất cứ lúc nào trong mục{" "}
          <Link href="/settings" className="font-semibold text-amber-700 underline">
            Cài đặt
          </Link>
          , hoặc yêu cầu xóa toàn bộ dữ liệu tài khoản qua email hỗ trợ của quản trị viên.
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-ink/90">
        <h2 className="text-base font-bold text-ink">4. Liên hệ</h2>
        <p>
          Mọi thắc mắc về quyền riêng tư, hỗ trợ kỹ thuật hoặc yêu cầu xóa dữ liệu trên{" "}
          <strong>EnglishPath</strong> (
          <a href="https://english-path-six.vercel.app" className="font-semibold text-amber-700 underline">
            english-path-six.vercel.app
          </a>
          ), vui lòng liên hệ qua email:{" "}
          <a href="mailto:tuannhyc1@gmail.com" className="font-semibold text-amber-700 underline">
            tuannhyc1@gmail.com
          </a>
          .
        </p>
      </section>
    </article>
  );
}
