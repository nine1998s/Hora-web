import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAstrologerSession } from "@/lib/auth";
import { listBookingsForAstrologer } from "@/lib/db";
import { AstrologerWorkspace } from "@/components/AstrologerWorkspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Astrologer Workspace",
  robots: { index: false, follow: false },
};

export default async function AstrologerPage() {
  const user = await getAstrologerSession();
  if (!user) redirect("/admin/login");
  const bookings = await listBookingsForAstrologer(user);
  return <AstrologerWorkspace user={user} initialBookings={bookings} />;
}
