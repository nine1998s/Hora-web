import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth";
import { extractFirstZodError } from "@/lib/validation";
import { horaryFeedbackSchema } from "@/modules/horary/schemas";
import { saveHoraryFeedback } from "@/modules/horary/services/store";
import { TRIAL_COOKIE_NAME } from "../settings/route";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = horaryFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: extractFirstZodError(parsed.error.issues).message }, { status: 400 });
    }
    const session = await getSession();
    const anonId = (await cookies()).get(TRIAL_COOKIE_NAME)?.value || null;
    const saved = await saveHoraryFeedback({
      calculationId: parsed.data.calculation_id,
      userId: session?.id ?? null,
      anonymousId: anonId,
      rating: parsed.data.rating,
      comment: parsed.data.comment ?? null,
    });
    return NextResponse.json({ ok: true, feedback: saved }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save feedback" },
      { status: 400 }
    );
  }
}
