import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getIntegrations } from "@/lib/config";
import {
  getAdminAnalyticsAndLogs,
  getSiteContent,
  listArticles,
  listAstrologers,
  listAvailabilityRules,
  listBookingsAdmin,
  listCategories,
  listContactMessagesAdmin,
  listCustomersAdmin,
  listServices,
  listTestimonials,
  listUsersAdmin,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const [
      bookings,
      customers,
      services,
      availability,
      articles,
      categories,
      testimonials,
      messages,
      siteContent,
      astrologers,
      users,
      analytics,
    ] = await Promise.all([
      listBookingsAdmin("all"),
      listCustomersAdmin(),
      listServices({ activeOnly: false }),
      listAvailabilityRules(),
      listArticles({ publishedOnly: false }),
      listCategories(),
      listTestimonials({ publicOnly: false }),
      listContactMessagesAdmin(),
      getSiteContent(),
      listAstrologers(),
      listUsersAdmin(),
      getAdminAnalyticsAndLogs(),
    ]);

    return NextResponse.json({
      session,
      integrations: getIntegrations(),
      bookings,
      customers,
      services,
      availability,
      articles,
      categories,
      testimonials,
      messages,
      siteContent,
      astrologers,
      users,
      analytics,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json({ error: "ไม่สามารถโหลดข้อมูลแดชบอร์ดได้" }, { status: 500 });
  }
}
