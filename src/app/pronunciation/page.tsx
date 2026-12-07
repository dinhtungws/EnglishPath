import type { Metadata } from "next";
import { IpaBoard } from "@/components/pronunciation/IpaBoard";
import { sounds } from "@/data";

export const metadata: Metadata = {
  title: "Bảng 44 âm IPA tiếng Anh",
};

export default function PronunciationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Bảng 44 âm IPA</span> chuẩn quốc tế
        </h1>
        <p className="mt-2 text-sm text-muted">
          Nhấn vào từng âm để xem hướng dẫn đặt lưỡi/môi bằng tiếng Việt và nghe phát âm chuẩn của các từ ví dụ.
        </p>
      </div>
      <IpaBoard sounds={sounds} />
    </div>
  );
}
