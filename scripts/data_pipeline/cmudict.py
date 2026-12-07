"""Đọc CMU Pronouncing Dictionary và trả về IPA cho từng từ."""

from __future__ import annotations

from .arpabet import arpabet_to_ipa
from .paths import CMUDICT_FILE


def load_cmudict() -> dict[str, list[str]]:
    """Trả về {từ: [phiên âm ARPAbet đầu tiên]}. Chỉ lấy cách đọc đầu tiên (phổ biến nhất)."""
    entries: dict[str, list[str]] = {}
    with open(CMUDICT_FILE, encoding="utf-8") as handle:
        for line in handle:
            line = line.split("#", 1)[0].strip()
            if not line or line.startswith(";;;"):
                continue
            head, *phones = line.split()
            if "(" in head:  # biến thể phát âm: bỏ qua, giữ cách đọc đầu
                continue
            entries[head.lower()] = phones
    return entries


class IpaLookup:
    """Tra IPA theo từ, có bộ nhớ đệm."""

    def __init__(self) -> None:
        self._dict = load_cmudict()
        self._cache: dict[str, str | None] = {}

    def __len__(self) -> int:
        return len(self._dict)

    def get(self, word: str) -> str | None:
        key = word.lower().strip()
        if key in self._cache:
            return self._cache[key]
        phones = self._dict.get(key)
        if not phones:
            for variant in _american_spellings(key):
                phones = self._dict.get(variant)
                if phones:
                    break
        ipa = arpabet_to_ipa(phones) if phones else None
        self._cache[key] = ipa
        return ipa


def _american_spellings(word: str) -> list[str]:
    """Sinh các biến thể chính tả Mỹ của một từ viết theo chính tả Anh."""
    variants: list[str] = []
    rules = (
        ("yse", "yze"),      # analyse -> analyze
        ("ise", "ize"),      # organise -> organize
        ("isation", "ization"),
        ("our", "or"),       # colour -> color
        ("tre", "ter"),      # centre -> center
        ("ence", "ense"),    # defence -> defense
        ("ogue", "og"),      # catalogue -> catalog
    )
    for british, american in rules:
        if british in word:
            variants.append(word.replace(british, american))
    return variants
