"""Đọc và kiểm tra bài ngữ pháp do người biên soạn viết."""

from __future__ import annotations

import json

from .cefrj import LEVEL_ORDER
from .paths import GRAMMAR_DIR


def build_grammar() -> tuple[list[dict], list[str]]:
    errors: list[str] = []
    topics: list[dict] = []
    seen_slugs: set[str] = set()
    seen_exercise_ids: set[str] = set()

    for path in sorted(GRAMMAR_DIR.glob("*.json")):
        name = path.name
        topic = json.loads(path.read_text(encoding="utf-8"))
        for field in ("slug", "level", "order", "title", "titleEn", "summary", "sections", "exercises"):
            if field not in topic:
                errors.append(f"{name}: thiếu trường '{field}'")
        if any(m.startswith(name) for m in errors):
            continue
        if topic["slug"] in seen_slugs:
            errors.append(f"{name}: trùng slug '{topic['slug']}'")
        seen_slugs.add(topic["slug"])
        if topic["level"] not in LEVEL_ORDER:
            errors.append(f"{name}: level không hợp lệ")

        for section in topic["sections"]:
            for example in section.get("examples", []):
                if not example.get("en") or not example.get("vi"):
                    errors.append(f"{name}: ví dụ thiếu en/vi trong mục '{section.get('heading')}'")

        for ex in topic["exercises"]:
            ex_label = f"{name}:{ex.get('id', '?')}"
            if ex.get("id") in seen_exercise_ids:
                errors.append(f"{ex_label}: trùng id bài tập")
            seen_exercise_ids.add(ex.get("id"))
            options = ex.get("options", [])
            if len(options) != 4:
                errors.append(f"{ex_label}: phải có đúng 4 lựa chọn")
            if not isinstance(ex.get("answer"), int) or not 0 <= ex["answer"] < len(options):
                errors.append(f"{ex_label}: đáp án không hợp lệ")
            if not ex.get("question") or not ex.get("explanation"):
                errors.append(f"{ex_label}: thiếu question/explanation")

        topic.setdefault("tips", [])
        topics.append(topic)

    topics.sort(key=lambda t: t["order"])
    return topics, errors
