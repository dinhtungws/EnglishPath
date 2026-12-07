import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * Lưu trữ JSON đơn giản trên đĩa (thư mục storage/), an toàn khi ghi đồng thời:
 * - Mọi thao tác ghi trên cùng một file được xếp hàng tuần tự.
 * - Ghi ra file tạm rồi đổi tên để không bao giờ để lại file hỏng nửa chừng.
 *
 * Đây là lớp lưu trữ phù hợp cho 1 máy chủ. Khi triển khai nhiều máy chủ, thay các
 * repository trong src/server/repos bằng cơ sở dữ liệu thật (Postgres, Supabase...).
 */

export const STORAGE_DIR = process.env.STORAGE_DIR
  ? path.resolve(process.env.STORAGE_DIR)
  : path.join(process.cwd(), "storage");

// Dùng globalThis để hàng đợi dùng chung giữa các bản module khi chạy dev (hot reload)
const globalQueues = globalThis as unknown as { __jsonQueues?: Map<string, Promise<unknown>> };
const queues: Map<string, Promise<unknown>> = (globalQueues.__jsonQueues ??= new Map());

export class JsonFile<T> {
  constructor(
    private readonly filePath: string,
    private readonly fallback: () => T,
  ) {}

  async read(): Promise<T> {
    try {
      const text = await fs.readFile(this.filePath, "utf-8");
      return JSON.parse(text) as T;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return this.fallback();
      throw error;
    }
  }

  /** Đọc - sửa - ghi trong một hàng đợi duy nhất. `mutate` có thể trả về giá trị mới hoặc sửa trực tiếp. */
  async update(mutate: (draft: T) => T | void): Promise<T> {
    const previous = queues.get(this.filePath) ?? Promise.resolve();
    const task = previous
      .catch(() => undefined)
      .then(async () => {
        const current = await this.read();
        const result = mutate(current);
        const next = (result === undefined ? current : result) as T;
        await this.write(next);
        return next;
      });
    queues.set(this.filePath, task);
    return task;
  }

  private async write(data: T): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const temp = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf-8");
    await fs.rename(temp, this.filePath);
  }
}

export async function listFiles(directory: string): Promise<string[]> {
  try {
    return await fs.readdir(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
