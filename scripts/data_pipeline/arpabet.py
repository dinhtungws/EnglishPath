"""Chuyển phiên âm ARPAbet (CMU Pronouncing Dictionary) sang IPA kiểu từ điển học thuật (giọng Mỹ).

Quy ước:
- Dấu trọng âm chính ˈ và phụ ˌ đặt trước âm tiết tương ứng (chỉ đặt khi từ có từ 2 âm tiết trở lên).
- Nguyên âm dài dùng ký hiệu có "ː" (iː, uː, ɑː, ɔː, ɜː) giống Oxford/Cambridge.
- Giọng Mỹ: "oʊ" thay cho "əʊ" của giọng Anh; "r" được giữ lại sau nguyên âm.
"""

from __future__ import annotations

# Phụ âm
_CONSONANTS = {
    "B": "b", "CH": "tʃ", "D": "d", "DH": "ð", "F": "f", "G": "ɡ", "HH": "h",
    "JH": "dʒ", "K": "k", "L": "l", "M": "m", "N": "n", "NG": "ŋ", "P": "p",
    "R": "r", "S": "s", "SH": "ʃ", "T": "t", "TH": "θ", "V": "v", "W": "w",
    "Y": "j", "Z": "z", "ZH": "ʒ",
}

# Nguyên âm: (khi có trọng âm, khi không có trọng âm)
_VOWELS = {
    "AA": ("ɑː", "ɑː"),
    "AE": ("æ", "æ"),
    "AH": ("ʌ", "ə"),
    "AO": ("ɔː", "ɔː"),
    "AW": ("aʊ", "aʊ"),
    "AY": ("aɪ", "aɪ"),
    "EH": ("e", "e"),
    "ER": ("ɜːr", "ər"),
    "EY": ("eɪ", "eɪ"),
    "IH": ("ɪ", "ɪ"),
    "IY": ("iː", "i"),
    "OW": ("oʊ", "oʊ"),
    "OY": ("ɔɪ", "ɔɪ"),
    "UH": ("ʊ", "ʊ"),
    "UW": ("uː", "u"),
}

# Cụm phụ âm hợp lệ đứng đầu âm tiết (tiếng Anh) - dùng để chia âm tiết đặt dấu trọng âm
_LEGAL_ONSETS = {
    ("P", "L"), ("B", "L"), ("K", "L"), ("G", "L"), ("F", "L"), ("S", "L"),
    ("P", "R"), ("B", "R"), ("T", "R"), ("D", "R"), ("K", "R"), ("G", "R"),
    ("F", "R"), ("TH", "R"), ("SH", "R"),
    ("T", "W"), ("K", "W"), ("S", "W"), ("TH", "W"), ("D", "W"), ("G", "W"),
    ("S", "P"), ("S", "T"), ("S", "K"), ("S", "M"), ("S", "N"),
    ("P", "Y"), ("B", "Y"), ("T", "Y"), ("D", "Y"), ("K", "Y"), ("M", "Y"),
    ("F", "Y"), ("V", "Y"), ("N", "Y"), ("L", "Y"), ("HH", "Y"), ("S", "Y"),
    ("S", "P", "L"), ("S", "P", "R"), ("S", "T", "R"), ("S", "K", "R"), ("S", "K", "W"),
}


def _split_phone(phone: str) -> tuple[str, int | None]:
    """'AH0' -> ('AH', 0); 'B' -> ('B', None)."""
    if phone[-1].isdigit():
        return phone[:-1], int(phone[-1])
    return phone, None


def _onset_length(cluster: list[str]) -> int:
    """Số phụ âm (tính từ cuối cụm) thuộc về âm tiết kế tiếp."""
    n = len(cluster)
    if n == 0:
        return 0
    for size in (3, 2):
        if n >= size and tuple(cluster[-size:]) in _LEGAL_ONSETS:
            return size
    return 1


def arpabet_to_ipa(phones: list[str]) -> str:
    """Chuyển danh sách âm ARPAbet (có số trọng âm) thành chuỗi IPA."""
    parsed = [_split_phone(p) for p in phones]
    vowel_positions = [i for i, (p, s) in enumerate(parsed) if p in _VOWELS]
    multi_syllable = len(vowel_positions) > 1

    # Vị trí chèn dấu trọng âm: trước phần onset của âm tiết có nguyên âm mang trọng âm
    marks: dict[int, str] = {}
    if multi_syllable:
        for order, v_idx in enumerate(vowel_positions):
            _, stress = parsed[v_idx]
            if stress not in (1, 2):
                continue
            # phụ âm đứng trước nguyên âm này (sau nguyên âm trước đó)
            start = vowel_positions[order - 1] + 1 if order > 0 else 0
            cluster = [parsed[k][0] for k in range(start, v_idx)]
            onset_len = _onset_length(cluster) if order > 0 else len(cluster)
            marks[v_idx - onset_len] = "ˈ" if stress == 1 else "ˌ"

    out: list[str] = []
    for i, (phone, stress) in enumerate(parsed):
        if i in marks:
            out.append(marks[i])
        if phone in _VOWELS:
            stressed, unstressed = _VOWELS[phone]
            out.append(stressed if stress in (1, 2) or stress is None else unstressed)
        elif phone in _CONSONANTS:
            out.append(_CONSONANTS[phone])
        else:
            raise ValueError(f"Âm ARPAbet không hỗ trợ: {phone}")
    return "".join(out)
