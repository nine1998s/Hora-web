import Image from "next/image";
import { PublicShell } from "@/components/PublicShell";
import { ThaiAstrologyStudio } from "@/modules/thai-astrology/components/ThaiAstrologyStudio";
import { getDictionary, resolveLocale } from "@/lib/i18n";

const HOUSES = [
  { n: 1, th: "ตนุ", en: "Tanu", m_th: "ตัวตน บุคลิกภาพ สุขภาพพื้นฐาน", m_en: "Self, vitality, personality" },
  { n: 2, th: "กดุมพะ", en: "Kadumpha", m_th: "การเงิน ทรัพย์สิน คุณค่า", m_en: "Finance, resources, wealth" },
  { n: 3, th: "สหัชชะ", en: "Sahatcha", m_th: "พี่น้อง เพื่อนฝูง การสื่อสาร", m_en: "Siblings, peers, communication" },
  { n: 4, th: "พันธุ", en: "Phanthu", m_th: "ครอบครัว บ้าน รากฐานชีวิต", m_en: "Family, home, roots" },
  { n: 5, th: "ปุตตะ", en: "Putta", m_th: "บุตรบริวาร ความคิดสร้างสรรค์", m_en: "Creativity, children, new ventures" },
  { n: 6, th: "อริ", en: "Ari", m_th: "อุปสรรค การแก้ไขปัญหา", m_en: "Challenges, service, resilience" },
  { n: 7, th: "ปัตนิ", en: "Patni", m_th: "คู่ครอง หุ้นส่วน ความสัมพันธ์", m_en: "Partnerships, marriage, contracts" },
  { n: 8, th: "มรณะ", en: "Marana", m_th: "การเปลี่ยนแปลงครั้งใหญ่", m_en: "Transformation, renewal, transitions" },
  { n: 9, th: "ศุภะ", en: "Supha", m_th: "เป้าหมาย ความก้าวหน้า ผู้ใหญ่", m_en: "Purpose, higher learning, mentors" },
  { n: 10, th: "กัมมะ", en: "Kamma", m_th: "อาชีพ การงาน ความรับผิดชอบ", m_en: "Career, vocation, public role" },
  { n: 11, th: "ลาภะ", en: "Lapha", m_th: "โชคลาภ ผลตอบแทน เครือข่าย", m_en: "Gains, community, fulfillment" },
  { n: 12, th: "วินาศ", en: "Winat", m_th: "เบื้องหลัง การพักฟื้น จิตวิญญาณ", m_en: "Solitude, reflection, hidden matters" },
];

export default async function AstrologyPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = resolveLocale((await params).locale);
  const dict = getDictionary(locale);

  return (
    <PublicShell locale={locale}>
      <section className="relative overflow-hidden bg-navy pt-32 pb-16 sm:pt-40 sm:pb-20">
        <Image src="/images/backgrounds/navy-celestial-texture.jpg" alt="" fill sizes="100vw" className="object-cover opacity-35" />
        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
          <p lang="en" className="font-display-serif text-sm tracking-[0.28em] text-gold uppercase">{dict.astrology.pageEyebrow}</p>
          <h1 className="mt-3 text-3xl font-semibold text-cream sm:text-5xl">{dict.astrology.pageTitle}</h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-muted sm:text-lg">{dict.astrology.pageSubtitle}</p>
        </div>
      </section>

      <section className="bg-navy pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ThaiAstrologyStudio locale={locale} />
        </div>
      </section>

      <section className="bg-ivory py-20 text-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold text-ink sm:text-3xl">{dict.astrology.housesTitle}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOUSES.map((h) => (
              <div key={h.n} className="rounded-xl border border-antique-gold/25 bg-white/85 p-5">
                <span className="font-display-serif text-xs font-semibold text-antique-gold-dark">
                  {String(h.n).padStart(2, "0")}
                </span>
                <h3 className="mt-1 text-base font-semibold text-ink">
                  {locale === "en" ? `${h.en} (${h.th})` : `${h.th} (${h.en})`}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  {locale === "en" ? h.m_en : h.m_th}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
