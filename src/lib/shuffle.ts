/** Xáo trộn ngẫu nhiên (Fisher–Yates). Có thể truyền bộ sinh số ngẫu nhiên để kiểm thử. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Lấy ngẫu nhiên tối đa `count` phần tử khác nhau. */
export function sample<T>(items: readonly T[], count: number, random: () => number = Math.random): T[] {
  return shuffle(items, random).slice(0, count);
}
