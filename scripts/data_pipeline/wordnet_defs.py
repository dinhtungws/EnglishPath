"""Lấy định nghĩa tiếng Anh từ Princeton WordNet (giấy phép WordNet, cho phép dùng tự do).

Lấy nghĩa đầu tiên (thông dụng nhất theo WordNet) khớp với từ loại.
"""

from __future__ import annotations

from .paths import NLTK_DIR

_WORDNET_POS = {
    "noun": "n",
    "verb": "v",
    "adjective": "a",
    "adverb": "r",
}


class DefinitionLookup:
    def __init__(self) -> None:
        import nltk  # import muộn để các module khác không phụ thuộc nltk

        nltk.data.path.insert(0, str(NLTK_DIR))
        from nltk.corpus import wordnet

        self._wn = wordnet
        self._cache: dict[tuple[str, str], str | None] = {}

    def get(self, word: str, pos: str) -> str | None:
        key = (word.lower(), pos)
        if key in self._cache:
            return self._cache[key]
        lemma = word.lower().replace(" ", "_")
        wn_pos = _WORDNET_POS.get(pos)
        synsets = self._wn.synsets(lemma, pos=wn_pos) if wn_pos else []
        if wn_pos == "a" and not synsets:
            synsets = self._wn.synsets(lemma, pos="s")
        if not synsets and not wn_pos:
            synsets = self._wn.synsets(lemma)
        definition = synsets[0].definition() if synsets else None
        self._cache[key] = definition
        return definition
