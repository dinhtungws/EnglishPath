import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { mimeForExtension, type AllowedImageExt } from "@/lib/profile-validate";
import { STORAGE_DIR } from "@/server/storage/json-file";

export const dynamic = "force-dynamic";

const AVATARS_DIR = path.join(STORAGE_DIR, "avatars");
const SAFE_FILENAME = /^([A-Za-z0-9_-]{1,64})\.(png|jpg|webp)$/;

export async function GET(_request: NextRequest, context: { params: { file: string } }) {
  const match = SAFE_FILENAME.exec(context.params.file);
  if (!match) {
    return NextResponse.json({ error: "Không tìm thấy ảnh." }, { status: 404 });
  }

  const ext = match[2] as AllowedImageExt;
  const fullPath = path.join(AVATARS_DIR, context.params.file);

  try {
    const data = await fs.readFile(fullPath);
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        "Content-Type": mimeForExtension(ext),
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Không tìm thấy ảnh." }, { status: 404 });
  }
}
