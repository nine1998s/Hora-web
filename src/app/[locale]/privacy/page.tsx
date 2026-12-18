import { PublicShell } from "@/components/PublicShell";
import { BRAND } from "@/lib/config";
import { resolveLocale } from "@/lib/i18n";

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);

  return (
    <PublicShell locale={locale}>
      <section className="bg-navy pt-32 pb-24 sm:pt-40">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <p lang="en" className="font-display-serif text-sm tracking-[0.24em] text-gold uppercase">
            Privacy & Thai PDPA
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-4xl">
            {locale === "en"
              ? "Privacy Policy & Birth-Data Protection"
              : "นโยบายความเป็นส่วนตัวและการคุ้มครองข้อมูลส่วนบุคคล (PDPA)"}
          </h1>
          <div className="mt-10 space-y-6 text-sm leading-relaxed text-muted sm:text-base">
            <p>
              {locale === "en"
                ? `${BRAND.nameEn} treats birth dates, birth times, birthplaces, and consultation notes as strictly confidential personal data in alignment with the Thailand Personal Data Protection Act (PDPA).`
                : `${BRAND.nameEn} (${BRAND.nameTh}) ถือว่าวันเดือนปีเกิด เวลาเกิด สถานที่เกิด และบันทึกคำปรึกษาเป็นข้อมูลส่วนบุคคลที่เป็นความลับสูงสุด โดยดำเนินการให้สอดคล้องกับ พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)`}
            </p>
            <p>
              {locale === "en"
                ? "Your rights include consent tracking, downloading a complete JSON copy of your records, and requesting permanent deletion at any time from your Customer Portal (/account/profile). No payment card details are ever stored on our servers."
                : "คุณมีสิทธิ์ตรวจสอบบันทึกความยินยอม ดาวน์โหลดสำเนาข้อมูลส่วนบุคคลเป็นไฟล์ JSON และส่งคำขอลบบัญชีอย่างถาวรได้ทุกเมื่อผ่านพอร์ทัลสมาชิก (/account/profile) ระบบไม่จัดเก็บหมายเลขบัตรเครดิต/เดบิต"}
            </p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
