import type { Metadata } from "next";
import { DictionaryExplorer } from "@/components/dictionary/DictionaryExplorer";
import { listPartsOfSpeech, searchDictionary } from "@/data/dictionary-search";
import { getOverrides } from "@/server/repos/overrides";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Từ điển CEFR Anh–Việt",
};

export default async function DictionaryPage() {
  const overrides = await getOverrides().catch((err) => {
    console.error("[dictionary] getOverrides failed:", err);
    return {} as Record<string, string>;
  });
  const initial = searchDictionary({ limit: 24, offset: 0, overrides });
  const partsOfSpeech = listPartsOfSpeech();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold sm:text-4xl">
          <span className="highlight-pill">Từ điển CEFR</span> Anh – Việt
        </h1>
        <p className="mt-2 text-sm text-muted">
          Tra cứu toàn bộ {initial.total.toLocaleString("vi-VN")} mục từ chuẩn CEFR-J (A1–B2), kèm phiên âm IPA giọng
          Mỹ (CMUdict) và định nghĩa học thuật (Princeton WordNet).
        </p>
      </div>

      <DictionaryExplorer
        initialTotal={initial.total}
        initialResults={initial.results}
        partsOfSpeech={partsOfSpeech}
      />
    </div>
  );
}
