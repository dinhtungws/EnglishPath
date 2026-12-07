"""Đọc CEFR-J Vocabulary Profile 1.5 (Tono Laboratory, TUFS).

Nguồn: https://github.com/openlanguageprofiles/olp-en-cefrj  (miễn phí, được dùng thương mại nếu trích dẫn).
"""

from __future__ import annotations

import csv
from dataclasses import dataclass

from .paths import CEFRJ_CSV

# CEFR-J dùng nhãn hạng từ riêng -> quy về nhãn chuẩn của website
POS_MAP = {
    "noun": "noun",
    "verb": "verb",
    "adjective": "adjective",
    "adverb": "adverb",
    "pronoun": "pronoun",
    "preposition": "preposition",
    "determiner": "determiner",
    "conjunction": "conjunction",
    "number": "number",
    "interjection": "exclamation",
    "modal auxiliary": "verb",
    "be-verb": "verb",
    "do-verb": "verb",
    "have-verb": "verb",
    "infinitive-to": "particle",
}

LEVEL_ORDER = {"A1": 1, "A2": 2, "B1": 3, "B2": 4}


@dataclass(frozen=True)
class CefrEntry:
    word: str
    pos: str
    level: str


def _split_headword(raw: str) -> list[str]:
    """'a.m./A.M./am/AM' -> ['a.m.', 'am']. Giữ biến thể chữ thường, bỏ trùng lặp."""
    seen: list[str] = []
    for part in raw.split("/"):
        part = part.strip().lower()
        if part and part not in seen:
            seen.append(part)
    return seen


def load_cefrj() -> list[CefrEntry]:
    entries: list[CefrEntry] = []
    seen: set[tuple[str, str]] = set()
    with open(CEFRJ_CSV, encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            level = row["CEFR"].strip()
            pos = POS_MAP.get(row["pos"].strip(), row["pos"].strip())
            if level not in LEVEL_ORDER:
                continue
            for word in _split_headword(row["headword"]):
                key = (word, pos)
                if key in seen:
                    continue
                seen.add(key)
                entries.append(CefrEntry(word=word, pos=pos, level=level))
    return entries


def lowest_level_by_word(entries: list[CefrEntry]) -> dict[str, str]:
    """Từ -> cấp độ thấp nhất (dễ nhất) mà từ đó xuất hiện."""
    result: dict[str, str] = {}
    for entry in entries:
        current = result.get(entry.word)
        if current is None or LEVEL_ORDER[entry.level] < LEVEL_ORDER[current]:
            result[entry.word] = entry.level
    return result
