"""Đọc bài từ vựng do người biên soạn viết tay, kiểm tra và bổ sung IPA / CEFR / định nghĩa chuẩn."""

from __future__ import annotations

import json

from .cefrj import CefrEntry, LEVEL_ORDER
from .cmudict import IpaLookup
from .paths import VOCAB_DIR
from .wordnet_defs import DefinitionLookup

REQUIRED_WORD_FIELDS = ("word", "pos", "vi", "example", "exampleVi")
REQUIRED_LESSON_FIELDS = ("id", "level", "title", "titleEn", "icon", "words")
VALID_POS = {
    "noun", "verb", "adjective", "adverb", "preposition", "pronoun",
    "conjunction", "determiner", "number", "exclamation",
}


def _example_has_word(example: str, word: str) -> bool:
    """Câu ví dụ phải chứa từ (chấp nhận biến thể chia động từ: bỏ 1 ký tự cuối khi so sánh)."""
    text = example.lower()
    stem = word.lower()
    if stem in text:
        return True
    return len(stem) > 3 and stem[:-1] in text


def build_lessons(
    cefr_entries: list[CefrEntry],
    ipa: IpaLookup,
    definitions: DefinitionLookup,
) -> tuple[list[dict], list[str], list[str]]:
    """Trả về (bài học, lỗi, cảnh báo). Có lỗi thì pipeline dừng."""
    errors: list[str] = []
    warnings: list[str] = []
    by_word_pos = {(e.word, e.pos): e.level for e in cefr_entries}
    by_word: dict[str, str] = {}
    for e in cefr_entries:
        cur = by_word.get(e.word)
        if cur is None or LEVEL_ORDER[e.level] < LEVEL_ORDER[cur]:
            by_word[e.word] = e.level

    lessons: list[dict] = []
    seen_ids: set[str] = set()
    seen_words: dict[str, str] = {}

    for path in sorted(VOCAB_DIR.glob("*.json")):
        raw = json.loads(path.read_text(encoding="utf-8"))
        name = path.name
        for field in REQUIRED_LESSON_FIELDS:
            if field not in raw:
                errors.append(f"{name}: thiếu trường '{field}'")
        if errors and any(m.startswith(name) for m in errors):
            continue
        if raw["id"] in seen_ids:
            errors.append(f"{name}: trùng id bài học '{raw['id']}'")
        seen_ids.add(raw["id"])
        if raw["level"] not in LEVEL_ORDER:
            errors.append(f"{name}: level không hợp lệ '{raw['level']}'")

        words: list[dict] = []
        for index, item in enumerate(raw["words"], start=1):
            label = f"{name}#{index} ({item.get('word', '?')})"
            missing = [f for f in REQUIRED_WORD_FIELDS if not str(item.get(f, "")).strip()]
            if missing:
                errors.append(f"{label}: thiếu {missing}")
                continue
            word = item["word"].strip().lower()
            pos = item["pos"].strip()
            if pos not in VALID_POS:
                errors.append(f"{label}: pos không hợp lệ '{pos}'")
            if word in seen_words:
                errors.append(f"{label}: trùng với bài {seen_words[word]}")
            seen_words[word] = raw["id"]

            phonetic = ipa.get(word)
            if not phonetic:
                warnings.append(f"{label}: không có IPA trong CMUdict")
            cefr = by_word_pos.get((word, pos)) or by_word.get(word)
            if not cefr:
                warnings.append(f"{label}: không có trong CEFR-J")
            elif abs(LEVEL_ORDER[cefr] - LEVEL_ORDER[raw["level"]]) >= 2:
                warnings.append(f"{label}: CEFR-J xếp {cefr}, bài xếp {raw['level']}")
            if not _example_has_word(item["example"], word):
                warnings.append(f"{label}: câu ví dụ không chứa từ")

            words.append(
                {
                    "id": f"{raw['id']}-{index:02d}",
                    "word": word,
                    "pos": pos,
                    "ipa": phonetic,
                    "cefr": cefr,
                    "vi": item["vi"].strip(),
                    "definition": definitions.get(word, pos),
                    "example": item["example"].strip(),
                    "exampleVi": item["exampleVi"].strip(),
                }
            )

        lessons.append(
            {
                "id": raw["id"],
                "level": raw["level"],
                "title": raw["title"],
                "titleEn": raw["titleEn"],
                "icon": raw["icon"],
                "words": words,
            }
        )

    lessons.sort(key=lambda l: (LEVEL_ORDER.get(l["level"], 99), l["id"]))
    return lessons, errors, warnings
