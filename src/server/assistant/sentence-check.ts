/** Kiểm tra nhanh các lỗi ngữ pháp & cách dùng từ tiếng Anh phổ biến của người học Việt Nam. */
export function checkEnglishSentence(rawSentence: string): {
  issues: string[];
  corrected: string;
} {
  let corrected = rawSentence.trim();
  const issues: string[] = [];

  const rules: Array<{ pattern: RegExp; replace: string; tip: string }> = [
    {
      pattern: /\bI\s+am\s+agree\b/gi,
      replace: "I agree",
      tip: '"agree" là động từ thường, dùng **I agree** (không dùng "I am agree").',
    },
    {
      pattern: /\b(he|she|it)\s+don't\b/gi,
      replace: "$1 doesn't",
      tip: 'Chủ ngữ số ít (he/she/it) dùng **doesn\'t** thay vì "don\'t".',
    },
    {
      pattern: /\b(he|she|it)\s+have\b/gi,
      replace: "$1 has",
      tip: 'Chủ ngữ số ít (he/she/it) ở hiện tại đơn dùng **has** thay vì "have".',
    },
    {
      pattern: /\bgo\s+to\s+home\b/gi,
      replace: "go home",
      tip: '"home" đóng vai trò trạng từ nơi chốn, dùng **go home** (bỏ "to").',
    },
    {
      pattern: /\bmarried\s+with\b/gi,
      replace: "married to",
      tip: 'Cấu trúc chuẩn là **be married to someone** (không dùng "with").',
    },
    {
      pattern: /\bdepend\s+of\b/gi,
      replace: "depend on",
      tip: 'Động từ "depend" đi với giới từ **on** (**depend on**).',
    },
    {
      pattern: /\b(informations|advices|homeworks|equipments)\b/gi,
      replace: "$1",
      tip: 'Các danh từ không đếm được (**information, advice, homework, equipment**) không thêm "-s".',
    },
    {
      pattern: /\bdidn't\s+(went|ate|saw|did|came|bought|wrote|spoke)\b/gi,
      replace: "didn't + V-nguyên mẫu",
      tip: 'Sau **didn\'t** luôn dùng động từ nguyên mẫu (V0), ví dụ: **didn\'t go / didn\'t see**.',
    },
    {
      pattern: /\bmore\s+(better|faster|bigger|easier|cheaper|stronger)\b/gi,
      replace: "$1",
      tip: 'Tránh so sánh kép: chỉ dùng **better / faster / easier** (bỏ "more").',
    },
    {
      pattern: /\ba\s+([aeiou][a-z]*)\b/gi,
      replace: "an $1",
      tip: 'Trước nguyên âm (a, e, i, o, u — trừ âm /juː/ như university) dùng mạo từ **an**.',
    },
    {
      pattern: /\blisten\s+(music|me|him|her|them|the\s+teacher)\b/gi,
      replace: "listen to $1",
      tip: 'Động từ **listen** luôn cần giới từ **to** khi có tân ngữ (**listen to music**).',
    },
  ];

  for (const rule of rules) {
    if (rule.pattern.test(corrected)) {
      issues.push(rule.tip);
      if (rule.pattern.source.includes("informations")) {
        corrected = corrected
          .replace(/\binformations\b/gi, "information")
          .replace(/\badvices\b/gi, "advice")
          .replace(/\bhomeworks\b/gi, "homework")
          .replace(/\bequipments\b/gi, "equipment");
      } else if (!rule.replace.includes("V-nguyên mẫu")) {
        corrected = corrected.replace(rule.pattern, rule.replace);
      }
    }
  }

  if (corrected.length > 0 && /^[a-z]/.test(corrected)) {
    issues.push("Nên viết hoa chữ cái đầu câu.");
    corrected = corrected[0].toUpperCase() + corrected.slice(1);
  }
  if (corrected.length > 0 && !/[.!?]$/.test(corrected)) {
    issues.push("Nên kết thúc câu bằng dấu câu (`.`, `?` hoặc `!`).");
    corrected = `${corrected}.`;
  }

  return { issues, corrected };
}
