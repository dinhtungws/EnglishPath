"""Đường dẫn dùng chung cho toàn bộ pipeline dữ liệu."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

RAW_DIR = ROOT / "data-sources" / "raw"
CURATED_DIR = ROOT / "data-sources" / "curated"
NLTK_DIR = ROOT / "data-sources" / "nltk_data"

CEFRJ_CSV = RAW_DIR / "cefrj-vocabulary-profile-1.5.csv"
CMUDICT_FILE = RAW_DIR / "cmudict.dict"

VOCAB_DIR = CURATED_DIR / "vocab"
GRAMMAR_DIR = CURATED_DIR / "grammar"
SOUNDS_FILE = CURATED_DIR / "pronunciation" / "sounds.json"

OUT_DIR = ROOT / "src" / "data" / "generated"
