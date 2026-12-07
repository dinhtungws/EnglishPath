import { NextResponse, type NextRequest } from "next/server";
import { isValidAvatarPreset, sanitizeDisplayName } from "@/lib/profile-validate";
import { authenticateApi } from "@/server/auth/session";
import { getPlayerPvpStats } from "@/server/repos/pvp";
import { getUserById, updateUserProfile, type ProfilePatch } from "@/server/repos/users";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  const [stored, pvpStats] = await Promise.all([
    getUserById(auth.user.id),
    getPlayerPvpStats(auth.user.id),
  ]);

  return NextResponse.json({
    user: auth.user,
    publicProfile: stored?.publicProfile ?? true,
    hasGoogleImage: Boolean(stored?.googleImage),
    pvpStats,
  });
}

export async function PATCH(request: NextRequest) {
  const auth = await authenticateApi();
  if (auth.error) return auth.error;

  let body: {
    name?: unknown;
    publicProfile?: unknown;
    avatarPreset?: unknown;
    resetAvatar?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ." }, { status: 400 });
  }

  const patch: ProfilePatch = {};

  if (body.name !== undefined) {
    const check = sanitizeDisplayName(body.name);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    patch.name = check.value;
  }

  if (body.publicProfile !== undefined) {
    if (typeof body.publicProfile !== "boolean") {
      return NextResponse.json({ error: "publicProfile phải là boolean." }, { status: 400 });
    }
    patch.publicProfile = body.publicProfile;
  }

  if (body.avatarPreset !== undefined) {
    if (typeof body.avatarPreset !== "string" || !isValidAvatarPreset(body.avatarPreset)) {
      return NextResponse.json({ error: "Avatar mẫu không hợp lệ." }, { status: 400 });
    }
    patch.image = body.avatarPreset;
    patch.customImage = true;
  }

  if (body.resetAvatar === true) {
    const stored = await getUserById(auth.user.id);
    patch.image = stored?.googleImage ?? null;
    patch.customImage = false;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Không có trường nào cần cập nhật." }, { status: 400 });
  }

  const updated = await updateUserProfile(auth.user.id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Không tìm thấy tài khoản." }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      image: updated.image,
      role: auth.user.role,
    },
    publicProfile: updated.publicProfile,
  });
}
