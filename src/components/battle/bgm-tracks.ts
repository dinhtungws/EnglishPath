import type { CefrLevel } from "@/types/content";

/**
 * Bản phối nhạc nền (MIDI note, null = nghỉ) riêng cho từng bản đồ đấu trường A1–B2.
 * Mọi bước nhịp là nốt móc đơn (1/8 note) để dễ giữ phách 4/4, 6/8 và 3/4 mượt mà.
 */

export type DrumHit = "K" | "S" | "H" | "W" | "T" | null;

export interface MapBgmTrack {
  level: CefrLevel;
  title: string;
  mood: string;
  bpm: number;
  stepsPerLoop: number;
  /** Âm sắc chủ đạo của giai điệu chính */
  leadWave: OscillatorType;
  leadCutoff: number;
  leadGain: number;
  /** Âm sắc đệm rải hợp âm (arpeggio) */
  arpWave: OscillatorType;
  arpCutoff: number;
  arpGain: number;
  /** Âm sắc bass */
  bassWave: OscillatorType;
  bassGain: number;
  /** Độ vang nhẹ kiểu phòng hòa nhạc (0..0.28) */
  echoWet: number;
  echoTime: number;
  /** Giai điệu chính (MIDI) */
  lead: Array<number | null>;
  /** Rải hợp âm (MIDI) */
  arp: Array<number | null>;
  /** Đường bass (MIDI) */
  bass: Array<number | null>;
  /** Hợp âm nền (pad) đánh ở các bước chỉ định */
  pads: Record<number, { notes: number[]; durationSteps: number; gain?: number }>;
  /** Bộ gõ nhẹ: K=kick, S=snare/rim, H=shaker/hat, W=woodblock, T=clock tick */
  drums: DrumHit[];
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ============================================================================
// A1: Phế Tích Rừng Cổ — "Thảo Nguyên Bình Minh" (C trưởng, 4/4, 116 BPM)
// Tươi sáng, phiêu lưu nhẹ nhàng như tiếng sáo ocarina & đàn lute giữa rừng.
// ============================================================================
const A1_TRACK: MapBgmTrack = {
  level: "A1",
  title: "Bình Minh Cotswolds",
  mood: "Đồng quê Anh · Sáo Celtic & đàn lute",
  bpm: 116,
  stepsPerLoop: 64,
  leadWave: "triangle",
  leadCutoff: 1950,
  leadGain: 0.13,
  arpWave: "triangle",
  arpCutoff: 1500,
  arpGain: 0.055,
  bassWave: "sine",
  bassGain: 0.15,
  echoWet: 0.16,
  echoTime: 0.258,
  lead: [
    // Bar 1 (C)         Bar 2 (G)
    72, null, 76, 79, 84, null, 79, 76,
    74, null, 71, 74, 79, null, null, null,
    // Bar 3 (Am)        Bar 4 (F -> G)
    76, null, 79, 81, 84, null, 81, 79,
    77, null, 76, 74, 72, null, 74, null,
    // Bar 5 (F)         Bar 6 (C)
    81, null, 77, 81, 84, null, 81, 79,
    76, null, 72, 76, 79, null, 76, 72,
    // Bar 7 (Dm)        Bar 8 (G -> C)
    74, null, 77, 81, 79, null, 76, 74,
    71, null, 74, 79, 76, null, null, null,
  ],
  arp: [
    60, 64, 67, 64, 60, 64, 67, 72,
    55, 59, 62, 59, 55, 59, 62, 67,
    57, 60, 64, 60, 57, 60, 64, 69,
    53, 57, 60, 57, 55, 59, 62, 67,
    53, 57, 60, 65, 60, 57, 53, 57,
    60, 64, 67, 72, 67, 64, 60, 64,
    50, 53, 57, 62, 57, 53, 50, 53,
    55, 59, 62, 67, 62, 59, 55, null,
  ],
  bass: [
    48, null, null, null, 55, null, 48, null,
    43, null, null, null, 50, null, 43, null,
    45, null, null, null, 52, null, 45, null,
    41, null, null, null, 43, null, 43, null,
    41, null, null, null, 48, null, 41, null,
    48, null, null, null, 55, null, 48, null,
    50, null, null, null, 45, null, 50, null,
    43, null, null, null, 43, null, 47, null,
  ],
  pads: {
    0: { notes: [60, 64, 67], durationSteps: 8, gain: 0.032 },
    8: { notes: [59, 62, 67], durationSteps: 8, gain: 0.03 },
    16: { notes: [57, 60, 64], durationSteps: 8, gain: 0.032 },
    24: { notes: [57, 60, 65], durationSteps: 4, gain: 0.03 },
    28: { notes: [59, 62, 67], durationSteps: 4, gain: 0.03 },
    32: { notes: [57, 60, 65], durationSteps: 8, gain: 0.032 },
    40: { notes: [60, 64, 67], durationSteps: 8, gain: 0.032 },
    48: { notes: [57, 62, 65], durationSteps: 8, gain: 0.03 },
    56: { notes: [59, 62, 67], durationSteps: 8, gain: 0.032 },
  },
  drums: [
    "K", null, "H", null, "W", null, "H", null,
    "K", null, "H", "H", "W", null, "H", null,
    "K", null, "H", null, "W", null, "H", null,
    "K", null, "H", null, "W", null, "W", "H",
    "K", null, "H", null, "W", null, "H", null,
    "K", null, "H", "H", "W", null, "H", null,
    "K", null, "H", null, "W", null, "H", null,
    "K", null, "W", null, "K", "H", "W", null,
  ],
};

// ============================================================================
// A2: Cầu Cảng Hoàng Hôn — "Hải Trình Hoàng Hôn" (G trưởng / Em, 6/8, 128 BPM)
// Nhịp 6/8 dập dềnh như sóng biển, giai điệu sea-shanty phóng khoáng vui tai.
// ============================================================================
const A2_TRACK: MapBgmTrack = {
  level: "A2",
  title: "Hoàng Hôn Sông Thames",
  mood: "London cổ điển · Nhịp 6/8 phóng khoáng",
  bpm: 128,
  stepsPerLoop: 48,
  leadWave: "sawtooth",
  leadCutoff: 1350,
  leadGain: 0.075,
  arpWave: "triangle",
  arpCutoff: 1650,
  arpGain: 0.055,
  bassWave: "triangle",
  bassGain: 0.14,
  echoWet: 0.14,
  echoTime: 0.234,
  lead: [
    // Bar 1 (G)             Bar 2 (D)
    67, null, 71, 74, null, 76,
    74, 71, 69, 66, null, null,
    // Bar 3 (Em)            Bar 4 (C -> D)
    71, null, 74, 76, null, 79,
    76, 74, 72, 74, null, null,
    // Bar 5 (C)             Bar 6 (G)
    79, null, 76, 72, null, 76,
    74, null, 71, 67, null, 71,
    // Bar 7 (Am)            Bar 8 (D -> G)
    72, 74, 76, 74, 72, 69,
    71, null, 69, 67, null, null,
  ],
  arp: [
    55, 59, 62, 67, 62, 59,
    54, 57, 62, 66, 62, 57,
    52, 55, 59, 64, 59, 55,
    48, 55, 60, 50, 57, 62,
    48, 52, 55, 60, 55, 52,
    55, 59, 62, 67, 62, 59,
    57, 60, 64, 60, 57, 52,
    50, 54, 57, 62, 57, 54,
  ],
  bass: [
    43, null, null, 50, null, null,
    50, null, null, 45, null, null,
    40, null, null, 47, null, null,
    48, null, null, 50, null, null,
    48, null, null, 43, null, null,
    43, null, null, 50, null, null,
    45, null, null, 48, null, null,
    50, null, 45, 43, null, null,
  ],
  pads: {
    0: { notes: [55, 59, 62], durationSteps: 6, gain: 0.028 },
    6: { notes: [54, 57, 62], durationSteps: 6, gain: 0.028 },
    12: { notes: [55, 59, 64], durationSteps: 6, gain: 0.028 },
    18: { notes: [55, 60, 64], durationSteps: 3, gain: 0.026 },
    21: { notes: [54, 57, 62], durationSteps: 3, gain: 0.026 },
    24: { notes: [55, 60, 64], durationSteps: 6, gain: 0.028 },
    30: { notes: [55, 59, 62], durationSteps: 6, gain: 0.028 },
    36: { notes: [57, 60, 64], durationSteps: 6, gain: 0.028 },
    42: { notes: [54, 57, 62], durationSteps: 6, gain: 0.028 },
  },
  drums: [
    "K", null, "H", "S", null, "H",
    "K", null, "H", "S", "H", "H",
    "K", null, "H", "S", null, "H",
    "K", null, "W", "S", null, "H",
    "K", null, "H", "S", null, "H",
    "K", "H", "H", "S", null, "H",
    "K", null, "H", "S", null, "W",
    "K", null, "S", "K", "S", null,
  ],
};

// ============================================================================
// B1: Sân Thư Viện Cổ — "Vũ Điệu Đèn Lồng" (Rê thứ hòa âm, 3/4, 114 BPM)
// Cổ điển, huyền bí tinh tế như chuông celesta, đàn dây & nhịp đồng hồ cổ.
// ============================================================================
const B1_TRACK: MapBgmTrack = {
  level: "B1",
  title: "Dạ Khúc Oxford",
  mood: "Hàn lâm châu Âu · Waltz 3/4 & chuông celesta",
  bpm: 114,
  stepsPerLoop: 48,
  leadWave: "sine",
  leadCutoff: 2400,
  leadGain: 0.145,
  arpWave: "triangle",
  arpCutoff: 2300,
  arpGain: 0.052,
  bassWave: "triangle",
  bassGain: 0.135,
  echoWet: 0.24,
  echoTime: 0.35,
  lead: [
    // Bar 1 (Dm)            Bar 2 (Dm/C)
    69, null, 74, 77, null, 76,
    74, null, 72, 69, null, null,
    // Bar 3 (Bb)            Bar 4 (A7)
    70, null, 74, 77, null, 79,
    76, null, 73, 69, null, null,
    // Bar 5 (Gm)            Bar 6 (Dm)
    79, null, 77, 74, null, 70,
    77, null, 76, 74, null, 69,
    // Bar 7 (E dim / Bb)    Bar 8 (A7 -> Dm)
    76, null, 74, 73, null, 76,
    74, null, null, 69, null, null,
  ],
  arp: [
    62, 65, 69, 74, 69, 65,
    60, 65, 69, 72, 69, 65,
    58, 62, 65, 70, 65, 62,
    57, 61, 64, 69, 64, 61,
    55, 58, 62, 67, 62, 58,
    57, 62, 65, 69, 65, 62,
    58, 62, 64, 67, 64, 61,
    57, 61, 64, 69, 64, null,
  ],
  bass: [
    50, null, null, null, 57, null,
    48, null, null, null, 55, null,
    46, null, null, null, 53, null,
    45, null, null, null, 52, null,
    43, null, null, null, 50, null,
    50, null, null, null, 45, null,
    46, null, null, null, 45, null,
    45, null, null, null, 40, null,
  ],
  pads: {
    0: { notes: [57, 62, 65], durationSteps: 6, gain: 0.032 },
    6: { notes: [60, 65, 69], durationSteps: 6, gain: 0.03 },
    12: { notes: [58, 62, 65], durationSteps: 6, gain: 0.032 },
    18: { notes: [57, 61, 64], durationSteps: 6, gain: 0.032 },
    24: { notes: [55, 58, 62], durationSteps: 6, gain: 0.032 },
    30: { notes: [57, 62, 65], durationSteps: 6, gain: 0.032 },
    36: { notes: [58, 62, 67], durationSteps: 6, gain: 0.03 },
    42: { notes: [57, 61, 64], durationSteps: 6, gain: 0.032 },
  },
  drums: [
    "K", null, "T", null, "T", null,
    "K", null, "T", null, "H", null,
    "K", null, "T", null, "T", null,
    "K", null, "T", "H", "T", null,
    "K", null, "T", null, "T", null,
    "K", null, "T", null, "H", null,
    "K", null, "T", null, "T", "H",
    "K", null, "W", null, "T", null,
  ],
};

// ============================================================================
// B2: Đỉnh Tháp Tinh Tú — "Khúc Ca Tinh Tú" (Mi thứ, 4/4, 138 BPM)
// Kịch tính, hào hùng đậm chất trận boss cuối IELTS 6.5 giữa biển sao.
// ============================================================================
const B2_TRACK: MapBgmTrack = {
  level: "B2",
  title: "Khải Hoàn Thành Cổ",
  mood: "Hoàng gia châu Âu · Giao hưởng kịch tính",
  bpm: 138,
  stepsPerLoop: 64,
  leadWave: "sawtooth",
  leadCutoff: 2050,
  leadGain: 0.072,
  arpWave: "triangle",
  arpCutoff: 2600,
  arpGain: 0.056,
  bassWave: "sawtooth",
  bassGain: 0.078,
  echoWet: 0.19,
  echoTime: 0.217,
  lead: [
    // Bar 1 (Em)              Bar 2 (C)
    76, null, 76, 79, 83, null, 81, 79,
    76, null, 72, 76, 79, null, null, null,
    // Bar 3 (D)               Bar 4 (Bm)
    74, null, 74, 78, 81, null, 79, 78,
    74, null, 71, 74, 78, null, 74, null,
    // Bar 5 (Em)              Bar 6 (C)
    83, null, 83, 86, 88, null, 86, 83,
    84, null, 83, 79, 76, null, 79, null,
    // Bar 7 (Am)              Bar 8 (B7)
    81, null, 79, 76, 79, null, 76, 72,
    78, null, 75, 78, 83, null, 78, null,
  ],
  arp: [
    64, 67, 71, 76, 71, 67, 64, 71,
    60, 64, 67, 72, 67, 64, 60, 67,
    62, 66, 69, 74, 69, 66, 62, 69,
    59, 62, 66, 71, 66, 62, 59, 66,
    64, 67, 71, 76, 79, 76, 71, 67,
    60, 64, 67, 72, 76, 72, 67, 64,
    57, 60, 64, 69, 72, 69, 64, 60,
    59, 63, 66, 71, 75, 71, 66, 63,
  ],
  bass: [
    40, 52, 40, 52, 40, 52, 40, 47,
    36, 48, 36, 48, 36, 48, 36, 43,
    38, 50, 38, 50, 38, 50, 38, 45,
    35, 47, 35, 47, 35, 47, 38, 42,
    40, 52, 40, 52, 40, 52, 43, 47,
    36, 48, 36, 48, 36, 48, 40, 43,
    45, 57, 45, 57, 45, 52, 45, 48,
    47, 59, 47, 54, 47, 51, 47, null,
  ],
  pads: {
    0: { notes: [52, 55, 59], durationSteps: 8, gain: 0.032 },
    8: { notes: [48, 55, 60], durationSteps: 8, gain: 0.032 },
    16: { notes: [50, 57, 62], durationSteps: 8, gain: 0.032 },
    24: { notes: [47, 54, 59], durationSteps: 8, gain: 0.03 },
    32: { notes: [52, 59, 64], durationSteps: 8, gain: 0.034 },
    40: { notes: [48, 55, 64], durationSteps: 8, gain: 0.034 },
    48: { notes: [52, 57, 60], durationSteps: 8, gain: 0.032 },
    56: { notes: [51, 54, 59], durationSteps: 8, gain: 0.035 },
  },
  drums: [
    "K", "H", "S", "H", "K", "K", "S", "H",
    "K", "H", "S", "H", "K", "H", "S", "H",
    "K", "H", "S", "H", "K", "K", "S", "H",
    "K", "H", "S", "K", "S", "H", "S", "H",
    "K", "H", "S", "H", "K", "K", "S", "H",
    "K", "H", "S", "H", "K", "H", "S", "H",
    "K", "H", "S", "H", "K", "K", "S", "H",
    "K", "S", "K", "S", "K", "K", "S", "S",
  ],
};

export const MAP_BGM_TRACKS: Record<CefrLevel, MapBgmTrack> = {
  A1: A1_TRACK,
  A2: A2_TRACK,
  B1: B1_TRACK,
  B2: B2_TRACK,
};
