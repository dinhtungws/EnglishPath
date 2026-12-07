"""Dựng toàn bộ dữ liệu cho website.

Chạy:  python scripts/build_data.py
Kết quả ghi vào src/data/generated/*.json
"""

from __future__ import annotations

import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.stdout.reconfigure(encoding="utf-8")

from data_pipeline.cefrj import load_cefrj  # noqa: E402
from data_pipeline.cmudict import IpaLookup  # noqa: E402
from data_pipeline.dictionary_builder import build_dictionary  # noqa: E402
from data_pipeline.grammar_builder import build_grammar  # noqa: E402
from data_pipeline.lessons_builder import build_lessons  # noqa: E402
from data_pipeline.paths import OUT_DIR  # noqa: E402
from data_pipeline.sounds_builder import build_sounds  # noqa: E402
from data_pipeline.wordnet_defs import DefinitionLookup  # noqa: E402


def write_json(name: str, data: object) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / name
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  ghi {path.name}  ({path.stat().st_size / 1024:.0f} KB)")


def main() -> int:
    print("Đang đọc nguồn dữ liệu...")
    cefr_entries = load_cefrj()
    ipa = IpaLookup()
    definitions = DefinitionLookup()
    print(f"  CEFR-J: {len(cefr_entries)} mục | CMUdict: {len(ipa)} từ")

    all_errors: list[str] = []

    dictionary, dict_stats = build_dictionary(cefr_entries, ipa, definitions)
    lessons, lesson_errors, lesson_warnings = build_lessons(cefr_entries, ipa, definitions)
    grammar, grammar_errors = build_grammar()
    sounds, sound_errors = build_sounds(ipa)
    all_errors += lesson_errors + grammar_errors + sound_errors

    for warning in lesson_warnings:
        print(f"  [cảnh báo] {warning}")
    if all_errors:
        print("\nCÓ LỖI DỮ LIỆU:")
        for error in all_errors:
            print(f"  [lỗi] {error}")
        return 1

    print("Đang ghi file...")
    write_json("dictionary.json", dictionary)
    write_json("lessons.json", lessons)
    write_json("grammar.json", grammar)
    write_json("sounds.json", sounds)
    write_json(
        "meta.json",
        {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "dictionary": dict_stats,
            "lessons": len(lessons),
            "lessonWords": sum(len(l["words"]) for l in lessons),
            "grammarTopics": len(grammar),
            "grammarExercises": sum(len(t["exercises"]) for t in grammar),
            "sounds": len(sounds),
            "sources": [
                {"name": "CEFR-J Vocabulary Profile 1.5", "owner": "Tono Laboratory, TUFS", "url": "https://github.com/openlanguageprofiles/olp-en-cefrj"},
                {"name": "CMU Pronouncing Dictionary", "owner": "Carnegie Mellon University", "url": "https://github.com/cmusphinx/cmudict"},
                {"name": "Princeton WordNet 3.0", "owner": "Princeton University", "url": "https://wordnet.princeton.edu"},
            ],
        },
    )
    print(
        f"\nHoàn tất: {dict_stats['total']} mục từ điển "
        f"({dict_stats['with_ipa']} có IPA, {dict_stats['with_definition']} có định nghĩa), "
        f"{len(lessons)} bài từ vựng, {len(grammar)} bài ngữ pháp, {len(sounds)} âm."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
