import { redirect } from "next/navigation";
import { Footer } from "@/components/shared/footer";
import { getCookieLocale } from "@/lib/i18n";
import { getSession, requireAuth } from "@/lib/session";
import Header from "@/components/shared/header";
import { eq } from "drizzle-orm";
import { farmers, staffProfiles, user } from "@/lib/db/schema";
import { db } from "@/lib/db";

export default async function MyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = getCookieLocale();
  try {
    const session = await getSession();
    if (!session?.user) {
      console.log("no user")
      return
    }

    const userId = session.user.id;

    // Check for farmer profile
    const farmerData = await db
      .select({
        farmerId: farmers.id,
        fullName: farmers.fullName,
        phone: farmers.phone,
        districtId: farmers.districtId,
        municipalityId: farmers.municipalityId,
        wardNo: farmers.wardNo,
        language: farmers.language,
        smsOptIn: farmers.smsOptIn,
        status: farmers.status,
      })
      .from(farmers)
      .where(eq(farmers.userId, userId))
      .limit(1);

    // Check for staff profile
    const staffData = await db
      .select({
        officeId: staffProfiles.officeId,
        districtId: staffProfiles.districtId,
      })
      .from(staffProfiles)
      .where(eq(staffProfiles.userId, userId))
      .limit(1);
    console.log({
      staffData,
      farmerData,
      session
    })
  } catch (error) {
  }
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-1 w-full container mx-auto px-4 py-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}
