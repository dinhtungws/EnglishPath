"""Dựng từ điển tổng hợp: toàn bộ từ vựng CEFR-J (A1-B2) + IPA (CMUdict) + định nghĩa (WordNet)."""

from __future__ import annotations

from .cefrj import CefrEntry
from .cmudict import IpaLookup
from .wordnet_defs import DefinitionLookup


def build_dictionary(
    cefr_entries: list[CefrEntry],
    ipa: IpaLookup,
    definitions: DefinitionLookup,
) -> tuple[list[dict], dict[str, int]]:
    """Trả về (danh sách mục từ, thống kê)."""
    entries: list[dict] = []
    stats = {"total": 0, "with_ipa": 0, "with_definition": 0}

    for item in sorted(cefr_entries, key=lambda e: (e.word, e.pos)):
        entry = {
            "w": item.word,
            "pos": item.pos,
            "level": item.level,
            "ipa": ipa.get(item.word),
            "def": definitions.get(item.word, item.pos),
        }
        stats["total"] += 1
        stats["with_ipa"] += 1 if entry["ipa"] else 0
        stats["with_definition"] += 1 if entry["def"] else 0
        entries.append(entry)

    return entries, stats
