import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { exportUserDataPdpa } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const payload = await exportUserDataPdpa(user);
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="armkanghora-pdpa-export-${user.id}.json"`,
    },
  });
}
