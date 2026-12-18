import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "แดชบอร์ดผู้ดูแลระบบ",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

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

  const integrations = getIntegrations();

  return (
    <AdminDashboard
      session={session}
      integrations={{
        supabaseConfigured: integrations.supabaseConfigured,
        lineConfigured: integrations.line.configured,
        paymentLive: integrations.paymentLive,
        emailLive: integrations.email.liveSender,
      }}
      initialData={{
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
      }}
    />
  );
}
