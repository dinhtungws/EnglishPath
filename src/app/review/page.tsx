import type { Metadata } from "next";
import { SrsReviewSession } from "@/components/review/SrsReviewSession";
import { allLessonWords } from "@/data";

export const metadata: Metadata = {
  title: "Ôn tập lặp lại ngắt quãng (SRS)",
};

export default function ReviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Ôn tập SRS</span> thông minh
        </h1>
        <p className="mt-2 text-sm text-muted">
          Tập trung ôn đúng những từ sắp quên theo thuật toán Leitner 5 hộp để ghi nhớ bền vững từ A1 đến B2.
        </p>
      </div>
      <SrsReviewSession allWords={allLessonWords} />
    </div>
  );
}
