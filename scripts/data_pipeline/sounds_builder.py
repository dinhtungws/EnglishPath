"""Đọc bảng âm IPA và gắn phiên âm đầy đủ cho các từ ví dụ."""

from __future__ import annotations

import json

from .cmudict import IpaLookup
from .paths import SOUNDS_FILE


def build_sounds(ipa: IpaLookup) -> tuple[list[dict], list[str]]:
    errors: list[str] = []
    raw = json.loads(SOUNDS_FILE.read_text(encoding="utf-8"))
    sounds: list[dict] = []
    seen: set[str] = set()

    for item in raw:
        symbol = item.get("symbol", "?")
        for field in ("symbol", "type", "tipVi", "examples"):
            if field not in item:
                errors.append(f"sounds.json[{symbol}]: thiếu '{field}'")
        if symbol in seen:
            errors.append(f"sounds.json: trùng ký hiệu {symbol}")
        seen.add(symbol)

        examples = []
        for word in item.get("examples", []):
            phonetic = ipa.get(word)
            if not phonetic:
                errors.append(f"sounds.json[{symbol}]: từ '{word}' không có trong CMUdict")
            examples.append({"word": word, "ipa": phonetic})
        sounds.append({**item, "examples": examples})

    if len(sounds) != 44:
        errors.append(f"sounds.json: cần 44 âm, hiện có {len(sounds)}")
    return sounds, errors
