import type {
  Article,
  AstrologerProfile,
  AvailabilityRule,
  Category,
  GlossaryTerm,
  Service,
  SiteContent,
} from "@/types";

const NOW = "2026-12-01T00:00:00.000Z";

export const INITIAL_ASTROLOGERS: AstrologerProfile[] = [
  {
    id: "ast-primary",
    user_id: "env-super-admin",
    display_name_th: "ARMKANGHORA — โหรทายหนู",
    display_name_en: "ARMKANGHORA — Horathainu",
    bio_th: "นักพยากรณ์หลัก (อยู่ระหว่างรอการยืนยันประวัติอย่างเป็นทางการจากเจ้าของแบรนด์)",
    bio_en: "Lead astrologer (official biography awaiting confirmation from the brand owner).",
    specialties: ["โหรทายหนู / ยามอัฐกาล", "พื้นดวงและลัคนาราศี", "ฤกษ์ยาม"],
    is_accepting_bookings: true,
    created_at: NOW,
  },
];

export const INITIAL_SERVICES: Service[] = [
  {
    id: "srv-horathainu",
    slug: "horathainu-horary",
    name_th: "พยากรณ์ดวงยามโหรทายหนู",
    name_en: "Horathainu Horary Consultation",
    category: "horary",
    short_description:
      "ตอบคำถามเฉพาะหน้าและพิจารณาแนวโน้มสถานการณ์สำคัญด้วยหลักยามอัฐกาลตามตำราโหราศาสตร์ไทย",
    short_description_en:
      "Focused horary guidance for timely questions and key decisions using the traditional Thai Yamm Atthakala system.",
    description:
      "การพยากรณ์ด้วยศาสตร์ดวงยามโหรทายหนูเหมาะสำหรับผู้ที่มีประเด็นคำถามชัดเจน หรือกำลังอยู่ในช่วงต้องตัดสินใจเรื่องสำคัญ เช่น การงาน การเจรจา การเริ่มต้นโครงการ หรือเหตุการณ์เฉพาะหน้า โดยพิจารณาความสัมพันธ์ของดาวพระเคราะห์ตามชั่วยามและลัคนาอย่างเป็นระบบเพื่อช่วยให้เห็นภาพรวมและวางแผนได้อย่างมีสติ",
    description_en:
      "Horathainu horary consultation is designed for clear, specific questions and pivotal moments — such as career transitions, negotiations, new initiatives, or urgent situations. By reading the planetary relationships of the sacred time period (Yamm Atthakala), the session helps you see the broader picture and make grounded decisions.",
    highlights: [
      "เหมาะสำหรับคำถามเฉพาะเรื่องและการตัดสินใจสำคัญ",
      "สามารถให้คำปรึกษาได้แม้ไม่ทราบเวลาเกิดที่แน่นอน",
      "อธิบายเหตุและผลตามหลักโหราศาสตร์ไทยอย่างเข้าใจง่าย",
      "ให้คำปรึกษาแบบส่วนตัวและรักษาความลับทุกข้อมูล",
    ],
    highlights_en: [
      "Ideal for focused questions and timely decisions",
      "Accessible even if your exact birth time is unknown",
      "Clear, reasoned explanation grounded in Thai astrology",
      "Strictly private and confidential one-on-one session",
    ],
    duration_minutes: 45,
    price_thb: null,
    price_note: "รอการยืนยันอัตราค่าบริการ",
    price_note_en: "Pending rate confirmation",
    requires_birthplace: false,
    requires_birth_time: false,
    image_url: "/images/services/horathainu-reading.jpg",
    is_featured: true,
    is_active: true,
    sort_order: 1,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "srv-natal",
    slug: "natal-chart-reading",
    name_th: "วิเคราะห์พื้นดวงและลัคนาราศี",
    name_en: "Personal Natal Chart Reading",
    category: "natal",
    short_description:
      "เจาะลึกโครงสร้างดวงชะตา ลักษณะนิสัย ศักยภาพแฝง และจังหวะชีวิตจากวัน เดือน ปี เวลา และสถานที่เกิด",
    short_description_en:
      "In-depth exploration of your birth chart, core strengths, latent potential, and life themes using your date, time, and place of birth.",
    description:
      "การอ่านพื้นดวงชะตาตามหลักโหราศาสตร์ไทยช่วยสะท้อนจุดแข็ง แนวโน้มทางอารมณ์ รูปแบบการทำงาน ความสัมพันธ์ และบทเรียนสำคัญของชีวิต เพื่อสร้างความเข้าใจตนเองอย่างลึกซึ้งและนำไปต่อยอดในการพัฒนาตนเองและการวางแผนระยะยาว",
    description_en:
      "A traditional Thai natal chart reading illuminates your natural strengths, emotional patterns, working style, relationships, and core life lessons — offering clarity for lasting self-understanding and mindful personal development.",
    highlights: [
      "ผูกดวงวางลัคนาราศีและวิเคราะห์ดาวเจ้าเรือน",
      "ทำความเข้าใจจุดแข็ง ศักยภาพ และแนวทางพัฒนาตนเอง",
      "ครอบคลุมภาพรวมการงาน การเงิน และความสัมพันธ์",
      "สรุปแนวทางรับมืออย่างสร้างสรรค์และมีจริยธรรม",
    ],
    highlights_en: [
      "Lagna placement and planetary house-ruler analysis",
      "Deep insight into strengths and personal growth paths",
      "Covers career, finance, and relationship dynamics",
      "Constructive, ethical, and practical takeaways",
    ],
    duration_minutes: 60,
    price_thb: null,
    price_note: "รอการยืนยันอัตราค่าบริการ",
    price_note_en: "Pending rate confirmation",
    requires_birthplace: true,
    requires_birth_time: true,
    image_url: "/images/services/natal-chart.jpg",
    is_featured: true,
    is_active: true,
    sort_order: 2,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "srv-yearly",
    slug: "yearly-transit-forecast",
    name_th: "พยากรณ์ดวงจรและวางแผนรายปี",
    name_en: "Annual Transit & Life Cycle Forecast",
    category: "forecast",
    short_description:
      "สำรวจการโคจรของดาวพระเคราะห์ใหญ่ในรอบปี เพื่อเตรียมความพร้อมรับมือการเปลี่ยนแปลงและวางจังหวะชีวิต",
    short_description_en:
      "Survey major planetary transits and annual Thaksa cycles over the next 12 months to prepare for transitions and pace your goals.",
    description:
      "วิเคราะห์ดาวจรกระทบพื้นดวงเดิม ทักษาจร และเกณฑ์ชะตาสำคัญตลอดช่วง 12 เดือนข้างหน้า เพื่อให้คุณมองเห็นช่วงเวลาที่เหมาะแก่การลงมือทำ ช่วงที่ควรระมัดระวัง และวิธีบริหารจัดการพลังงานชีวิตให้สอดคล้องกับจังหวะของดวงดาว",
    description_en:
      "Analyzes major transits interacting with your natal chart alongside your annual Thaksa progression across the coming 12 months — highlighting windows of opportunity, periods calling for caution, and balanced planning strategies.",
    highlights: [
      "วิเคราะห์ดาวจรสำคัญและทักษาจรประจำปี",
      "ชี้ให้เห็นช่วงโอกาสและช่วงที่ควรรอบคอบเป็นพิเศษ",
      "ช่วยวางแผนเป้าหมายอย่างมีหลักการและเป็นระบบ",
      "แนะนำแนวทางการเตรียมตัวเชิงปฏิบัติ",
    ],
    highlights_en: [
      "Major transit and annual Thaksa analysis",
      "Identifies windows of momentum and mindful caution",
      "Structured 12-month planning perspective",
      "Actionable preparation guidance",
    ],
    duration_minutes: 60,
    price_thb: null,
    price_note: "รอการยืนยันอัตราค่าบริการ",
    price_note_en: "Pending rate confirmation",
    requires_birthplace: true,
    requires_birth_time: true,
    image_url: "/images/services/yearly-forecast.jpg",
    is_featured: true,
    is_active: true,
    sort_order: 3,
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "srv-auspicious",
    slug: "auspicious-timing",
    name_th: "วางฤกษ์ยามมงคลและแผนการเริ่มต้น",
    name_en: "Auspicious Timing Consultation",
    category: "auspicious",
    short_description:
      "คัดเลือกวันและเวลาที่สอดคล้องกับพื้นดวงเจ้าชะตาสำหรับการเริ่มต้นกิจการ ย้ายที่อยู่ หรือเหตุการณ์สำคัญ",
    short_description_en:
      "Personalized selection of harmonious dates and times aligned with your natal chart for launches, moves, or significant milestones.",
    description:
      "การคำนวณฤกษ์ยามตามหลักโหราศาสตร์ไทยโดยคำนึงถึงพื้นดวงเดิมของเจ้าชะตาและบริบทของกิจกรรม เพื่อให้การเริ่มต้นสิ่งใหม่เป็นไปอย่างราบรื่น มีความพร้อมทั้งด้านเวลาและจิตใจ",
    description_en:
      "Traditional Thai electional timing tailored to your natal chart and the specific nature of your milestone — supporting a calm, well-prepared beginning for business openings, relocations, or major commitments.",
    highlights: [
      "พิจารณาฤกษ์ให้สอดคล้องกับดวงชะตาเฉพาะบุคคล",
      "รองรับการเปิดกิจการ ขึ้นบ้านใหม่ หรือเริ่มต้นงานสำคัญ",
      "อธิบายความหมายของฤกษ์และช่วงเวลาที่แนะนำ",
      "จัดทำตัวเลือกวันเวลาตามความสะดวกของเจ้าชะตา",
    ],
    highlights_en: [
      "Aligned with your individual natal chart",
      "Suitable for business launches, moves, and key milestones",
      "Clear explanation of each recommended window",
      "Curated date options matching your practical schedule",
    ],
    duration_minutes: null,
    price_thb: null,
    price_note: "รอการยืนยันอัตราค่าบริการ",
    price_note_en: "Pending rate confirmation",
    requires_birthplace: true,
    requires_birth_time: true,
    image_url: "/images/services/auspicious-timing.jpg",
    is_featured: true,
    is_active: true,
    sort_order: 4,
    created_at: NOW,
    updated_at: NOW,
  },
];

export const INITIAL_CATEGORIES: Category[] = [
  { id: "cat-foundations", slug: "foundations", name_th: "พื้นฐานโหราศาสตร์ไทย", name_en: "Foundations", description: "แนวคิดหลัก โครงสร้างดวงจักรราศี และวิธีเข้าใจโหราศาสตร์ไทยอย่างมีเหตุผล", sort_order: 1, created_at: NOW },
  { id: "cat-horathainu", slug: "horathainu", name_th: "ศาสตร์โหรทายหนูและดวงยาม", name_en: "Horathainu & Horary", description: "ความรู้เกี่ยวกับยามอัฐกาล การพิจารณาจังหวะเวลา และคำถามเฉพาะหน้า", sort_order: 2, created_at: NOW },
  { id: "cat-planets", slug: "planets-houses", name_th: "ดาวพระเคราะห์และเรือนชะตา", name_en: "Planets & Houses", description: "ความหมายของดาวพระเคราะห์ ลัคนา และภพทั้ง 12 ในการอ่านดวงชะตา", sort_order: 3, created_at: NOW },
];

export const INITIAL_ARTICLES: Article[] = [
  {
    id: "art-1",
    slug: "understanding-horathainu-yamm",
    category_id: "cat-horathainu",
    title: "รู้จักศาสตร์ดวงยามโหรทายหนู: ศิลปะแห่งการอ่านจังหวะเวลา",
    title_en: "Understanding Horathainu Yamm: The Thai Art of Reading Sacred Time",
    excerpt:
      "ทำความเข้าใจแนวคิดพื้นฐานของยามอัฐกาลในโหราศาสตร์ไทย และเหตุใดการอ่านดวงยามจึงเป็นเครื่องมือช่วยพิจารณาคำถามเฉพาะหน้าได้อย่างลึกซึ้ง",
    excerpt_en:
      "Explore the foundational logic of Yamm Atthakala in Thai astrology and why horary timing remains a clear lens for pivotal questions.",
    content: `## ดวงยามคืออะไรในโหราศาสตร์ไทย

ในระบบโหราศาสตร์ไทย นอกจากการผูกดวงกำเนิด (พื้นดวง) จากวัน เดือน ปี และเวลาตกฟากแล้ว ยังมีศาสตร์สำคัญอีกแขนงหนึ่งเรียกว่า **"โหราศาสตร์กาลชะตา"** หรือ **"ดวงยาม"** ซึ่งอาศัยช่วงเวลาที่เกิดคำถามหรือเหตุการณ์เป็นจุดตั้งต้นในการคำนวณตำแหน่งของดาวพระเคราะห์

## หลักยามอัฐกาลกับโหรทายหนู

ศาสตร์ดวงยามโหรทายหนูใช้โครงสร้างของ **ยามอัฐกาล** ที่แบ่งช่วงเวลากลางวันและกลางคืนออกเป็นชั่วยามอย่างเป็นระบบ โดยมีดาวพระเคราะห์หลัก 8 ดวงร่วมกับการพิจารณาลัคนายาม เพื่อสะท้อนบริบทและแนวโน้มของเรื่องที่กำลังตั้งคำถาม

## มุมมองเชิงจริยธรรมในการอ่านดวงยาม

สิ่งสำคัญที่สุดของการใช้ศาสตร์ดวงยามคือการไม่ตั้งคำถามซ้ำซ้อนด้วยความวิตกกังวล และไม่ใช้คำพยากรณ์เพื่อหลีกเลี่ยงความรับผิดชอบของตนเอง แต่ใช้เป็นกระจกสะท้อนข้อมูลและจังหวะเวลา เพื่อให้ตัดสินใจได้อย่างมีสติ`,
    content_en: `## What Is Horary Astrology (Duang Yamm) in the Thai Tradition?

Alongside natal chart reading based on birth date and time, classical Thai astrology preserves **Duang Yamm** — a horary branch that takes the exact moment of a sincere question or event as its starting point.

## Yamm Atthakala & Horathainu

The Horathainu horary method structures daytime and nighttime into eight equal periods (**Yamm Atthakala**), governed by the eight classical planets in sequence. Together with the horary ascendant, it reflects the underlying momentum and context of the matter at hand.

## An Ethical Approach to Horary Questions

At ARMKANGHORA, horary reading is never meant to encourage anxious repeated questioning or surrender personal agency. Instead, it serves as a calm mirror — helping you evaluate timing, weigh options, and act with awareness.`,
    cover_image_url: "/images/astrology/horathainu-astrolabe.jpg",
    reading_time_minutes: 5,
    author_name: "ARMKANGHORA (โหรทายหนู)",
    is_published: true,
    published_at: "2026-11-15T09:00:00.000Z",
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "art-2",
    slug: "lagna-vs-sun-sign-thai-astrology",
    category_id: "cat-foundations",
    title: "ลัคนาราศีกับราศีเกิดต่างกันอย่างไร? พื้นฐานที่ผู้เริ่มศึกษาควรรู้",
    title_en: "Lagna vs. Sun Sign: Essential Foundations of Thai Astrology",
    excerpt:
      "ไขข้อสงสัยยอดนิยมระหว่างราศีที่ดูจากวันเกิดกับลัคนาที่คำนวณจากเวลาตกฟาก พร้อมอธิบายความสำคัญของเวลาเกิดในการผูกดวงไทย",
    excerpt_en:
      "Understand the difference between your calendar Sun sign and your calculated Lagna (Ascendant), and why birth time matters.",
    content: `## ทำไมคนเกิดเดือนเดียวกันจึงมีดวงชะตาแตกต่างกัน

ราศีเกิดที่ดูจากช่วงวันที่คือตำแหน่งของ **ดาวอาทิตย์ (๑)** ณ วันที่เกิดเท่านั้น ส่วน **ลัคนา (Ascendant)** คือจุดที่ขอบฟ้าทางทิศตะวันออกตัดกับเส้นสุริยวิถี ณ **เวลาและสถานที่เกิด** ซึ่งเปลี่ยนราศีโดยเฉลี่ยทุกๆ ประมาณ 2 ชั่วโมง

## หากไม่ทราบเวลาเกิดทำอย่างไรได้บ้าง

หากไม่ทราบเวลาเกิดที่แน่นอน โหราจารย์สามารถเลือกใช้ศาสตร์ดวงยาม หรือแจ้งตัวเลือก "ไม่ทราบเวลาเกิด" ในขั้นตอนการจองคิวเพื่อรับคำแนะนำรูปแบบที่เหมาะสมที่สุด`,
    content_en: `## Why Two People Born in the Same Month Have Different Charts

A calendar Sun sign tracks only the position of the **Sun (1)** on your birthday. Your **Lagna (Ascendant)** marks the zodiac sign rising on the eastern horizon at your exact **time and place of birth** — shifting roughly every two hours and anchoring all 12 houses of the chart.

## What If You Don't Know Your Birth Time?

If your birth certificate is unavailable, simply select **Unknown birth time** during booking. Our Horathainu horary consultation is specifically suited for clear guidance without requiring an exact birth minute.`,
    cover_image_url: "/images/articles/thai-astrology-foundations.jpg",
    reading_time_minutes: 6,
    author_name: "ARMKANGHORA (โหรทายหนู)",
    is_published: true,
    published_at: "2026-11-20T09:00:00.000Z",
    created_at: NOW,
    updated_at: NOW,
  },
  {
    id: "art-3",
    slug: "introduction-to-planets-and-12-houses",
    category_id: "cat-planets",
    title: "ดาวพระเคราะห์และภพทั้ง 12: โครงสร้างแผนที่ชีวิตในดวงจักรราศี",
    title_en: "Planets and the 12 Houses: Reading the Map of the Zodiac Wheel",
    excerpt:
      "สรุปภาพรวมความหมายของภพทั้ง 12 และบทบาทของดาวพระเคราะห์ในโหราศาสตร์ไทย เพื่อใช้เป็นกรอบความเข้าใจตนเองอย่างเป็นระบบ",
    excerpt_en:
      "An overview of the 12 Thai astrological houses (Bhava) and how planetary relationships form a holistic portrait of life.",
    content: `## ดวงจักรราศีเปรียบเสมือนแผนที่

วงกลมดวงจักรราศีในโหราศาสตร์ไทยแบ่งออกเป็น 12 ราศี เมื่อวางลัคนาลงในราศีใด ราศีนั้นจะทำหน้าที่เป็น **ภพตนุ (เรือนที่ 1)** แล้วนับทวนเข็มนาฬิกาไปจนครบ 12 ภพ ได้แก่ ตนุ, กดุมพะ, สหัชชะ, พันธุ, ปุตตะ, อริ, ปัตนิ, มรณะ, ศุภะ, กัมมะ, ลาภะ และวินาศ

## อ่านภาพรวม ไม่ตัดสินจากดาวดวงเดียว

หลักสำคัญของโหราศาสตร์ไทยคือการอ่านความสัมพันธ์เป็นองค์รวม ไม่มีภพใดหรือดาวดวงใดที่ "ดี" หรือ "ร้าย" โดยสมบูรณ์ในตัวเอง ทุกตำแหน่งล้วนมีทั้งศักยภาพและข้อควรระวังให้เราเรียนรู้`,
    content_en: `## The Zodiac Wheel as a Life Map

Once the Lagna is placed in the 12-sign wheel, that sign becomes the **1st House (Tanu — Self)**, and the remaining 11 houses unfold counter-clockwise covering finance, communication, home, creativity, challenges, partnership, transformation, purpose, career, gains, and hidden reflection.

## Read the Whole Chart, Never One Planet Alone

No single house or planet is purely fortunate or unfortunate in isolation. Traditional Thai astrology reads the interplay between dignities, rulerships, and timing as a cohesive whole.`,
    cover_image_url: "/images/articles/planets-orbits.jpg",
    reading_time_minutes: 7,
    author_name: "ARMKANGHORA (โหรทายหนู)",
    is_published: true,
    published_at: "2026-11-28T09:00:00.000Z",
    created_at: NOW,
    updated_at: NOW,
  },
];

export const INITIAL_AVAILABILITY: AvailabilityRule[] = [
  { id: "av-0", day_of_week: 0, specific_date: null, start_time: "10:00", end_time: "18:00", slot_interval_minutes: 60, is_available: true, note: "วันอาทิตย์", created_at: NOW },
  { id: "av-2", day_of_week: 2, specific_date: null, start_time: "10:00", end_time: "19:00", slot_interval_minutes: 60, is_available: true, note: "วันอังคาร", created_at: NOW },
  { id: "av-3", day_of_week: 3, specific_date: null, start_time: "10:00", end_time: "19:00", slot_interval_minutes: 60, is_available: true, note: "วันพุธ", created_at: NOW },
  { id: "av-4", day_of_week: 4, specific_date: null, start_time: "10:00", end_time: "19:00", slot_interval_minutes: 60, is_available: true, note: "วันพฤหัสบดี", created_at: NOW },
  { id: "av-5", day_of_week: 5, specific_date: null, start_time: "10:00", end_time: "19:00", slot_interval_minutes: 60, is_available: true, note: "วันศุกร์", created_at: NOW },
  { id: "av-6", day_of_week: 6, specific_date: null, start_time: "10:00", end_time: "18:00", slot_interval_minutes: 60, is_available: true, note: "วันเสาร์", created_at: NOW },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { id: "g-1", term_th: "ลัคนา", term_en: "Ascendant / Lagna", short_meaning: "จุดที่ขอบฟ้าทิศตะวันออกตัดกับเส้นสุริยวิถี ณ เวลาและสถานที่เกิด ใช้เป็นจุดเริ่มต้นของภพตนุ", short_meaning_en: "The zodiac sign rising on the eastern horizon at birth; anchors the 1st house (Tanu).", category: "พื้นฐาน", category_en: "Foundations" },
  { id: "g-2", term_th: "ยามอัฐกาล", term_en: "Atthakala Horary", short_meaning: "ระบบแบ่งชั่วยามกลางวันและกลางคืนออกเป็น 8 ช่วง เพื่อใช้พยากรณ์ดวงยามในโหราศาสตร์ไทย", short_meaning_en: "System dividing daytime and nighttime into 8 periods for Thai horary readings.", category: "ดวงยาม", category_en: "Horary" },
  { id: "g-3", term_th: "ดวงจักรราศี", term_en: "Zodiac Wheel", short_meaning: "แผนผังวงกลมแบ่ง 12 ราศี แสดงตำแหน่งดาวพระเคราะห์และเรือนชะตาทั้ง 12 ภพ", short_meaning_en: "Circular 12-sign chart displaying planetary placements and houses.", category: "พื้นฐาน", category_en: "Foundations" },
  { id: "g-4", term_th: "ดาวจร", term_en: "Transit", short_meaning: "ตำแหน่งการโคจรของดาวพระเคราะห์บนท้องฟ้าในปัจจุบันหรืออนาคต เมื่อเทียบกระทบพื้นดวงเดิม", short_meaning_en: "Current or future planetary movement interacting with the natal chart.", category: "พยากรณ์", category_en: "Forecast" },
  { id: "g-5", term_th: "ทักษา", term_en: "Thaksa System", short_meaning: "ระบบภูมิพยากรณ์ไทยที่กำหนดบทบาทของดาวทั้ง 8 ตามวันเกิดและอายุจร", short_meaning_en: "Thai 8-position planetary role system derived from birth weekday and age.", category: "พยากรณ์", category_en: "Forecast" },
  { id: "g-6", term_th: "ฤกษ์ยาม", term_en: "Auspicious Timing", short_meaning: "การคัดเลือกวันและเวลาที่ดาวพระเคราะห์โคจรได้ตำแหน่งเกื้อหนุนและสอดคล้องกับพื้นดวงเจ้าชะตา", short_meaning_en: "Selection of supportive dates and times aligned with a personal natal chart.", category: "ฤกษ์ยาม", category_en: "Timing" },
];

export const INITIAL_SITE_CONTENT: SiteContent = {
  hero_tagline_en: "Modern Thai Astrology Studio",
  hero_tagline_th: "อ่านจังหวะแห่งดวงดาว เพื่อเข้าใจตัวตนอย่างลึกซึ้ง",
  hero_headline_en: "Read the Rhythm of the Stars for Deeper Self-Understanding",
  hero_subtitle:
    "ARMKANGHORA (โหรทายหนู) พื้นที่ให้คำปรึกษาและถ่ายทอดองค์ความรู้โหราศาสตร์ไทยอย่างร่วมสมัย สุขุม มีหลักการ และเคารพความเป็นส่วนตัว",
  hero_subtitle_en:
    "ARMKANGHORA (Horathainu) is a contemporary Thai astrology studio offering grounded consultations, horary wisdom, and private guidance.",
  brand_intro_title: "ศาสตร์แห่งเวลา ที่เชื่อมโยงภูมิปัญญาไทยกับชีวิตยุคใหม่",
  brand_intro_title_en: "The Art of Time Bridging Thai Wisdom and Modern Life",
  brand_intro_body:
    "ARMKANGHORA (โหรทายหนู) มุ่งนำเสนอโหราศาสตร์ไทยในมิติที่สง่างาม เข้าใจง่าย และนำไปใช้ได้จริงในชีวิตประจำวัน ไม่ใช่เพียงการทำนายทายทัก แต่คือการอ่านแผนที่ชีวิตและจังหวะเวลา เพื่อให้คุณมองเห็นศักยภาพของตนเองและตัดสินใจก้าวต่อไปได้อย่างมั่นคง",
  brand_intro_body_en:
    "ARMKANGHORA presents traditional Thai astrology with quiet elegance and clarity. Beyond simple fortune-telling, we read the chart as a map of timing and character — empowering you to move forward with confidence and awareness.",
  philosophy_body:
    "เราเชื่อว่าดวงดาวคือเข็มทิศ ไม่ใช่กรงขัง ทุกคำพยากรณ์ถูกถ่ายทอดด้วยความรับผิดชอบ ปราศจากการสร้างความหวาดกลัว และตั้งอยู่บนรากฐานของจริยธรรม ความซื่อสัตย์ และการเคารพเจตจำนงเสรีของผู้รับคำปรึกษาทุกท่าน",
  philosophy_body_en:
    "We believe the stars serve as a compass, never a cage. Every reading is delivered responsibly, free from fear-mongering, and rooted in ethics, honesty, and respect for your free will.",
  astrologer_name: "ARMKANGHORA — โหรทายหนู",
  astrologer_title: "ผู้ก่อตั้งและนักพยากรณ์โหราศาสตร์ไทย",
  astrologer_title_en: "Founder & Thai Astrology Practitioner",
  astrologer_bio:
    "ข้อมูลประวัติผู้พยากรณ์อย่างละเอียดอยู่ระหว่างรอการยืนยันและอัปเดตโดยเจ้าของแบรนด์ (สามารถแก้ไขได้โดยตรงจากระบบผู้ดูแล /admin เพื่อความถูกต้องครบถ้วน 100%)",
  astrologer_bio_en:
    "Detailed practitioner biography is pending official confirmation from the brand owner and can be updated directly inside the Admin Dashboard (/admin).",
  astrologer_credentials_note:
    "หมายเหตุ: เว็บไซต์อ้างอิงเดิมไม่สามารถเข้าถึงได้ระหว่างการจัดทำ ระบบจึงยังไม่ระบุวุฒิการศึกษา สถิติจำนวนปี หรือผลงานรับรองที่ยังไม่ได้รับการยืนยัน",
  astrologer_credentials_note_en:
    "Note: Because the original reference website could not be accessed during build, unverified credentials, years of experience, or awards are intentionally omitted.",
  business_hours: "เปิดรับนัดหมาย วันอังคาร – วันอาทิตย์ (เวลา Asia/Bangkok)",
  business_hours_en: "By appointment, Tuesday – Sunday (Asia/Bangkok timezone)",
  business_note:
    "ให้บริการคำปรึกษาแบบส่วนตัวตามรอบนัดหมายล่วงหน้า เพื่อมอบเวลาและความใส่ใจแก่ผู้รับคำปรึกษาแต่ละท่านอย่างเต็มที่",
  business_note_en:
    "All consultations are conducted privately by advance appointment to ensure dedicated focus and confidentiality.",
  faqs: [
    {
      id: "faq-1",
      question: "หากไม่ทราบเวลาเกิดที่แน่นอน สามารถจองคิวดูดวงได้หรือไม่?",
      question_en: "Can I book a consultation if I do not know my exact birth time?",
      answer:
        "สามารถจองได้ครับ ในขั้นตอนการกรอกข้อมูล คุณสามารถเลือกตัวเลือก 'ไม่ทราบเวลาเกิด' และขอแนะนำบริการพยากรณ์ดวงยามโหรทายหนูซึ่งใช้หลักยามอัฐกาลในการพิจารณาคำถามเฉพาะหน้า",
      answer_en:
        "Yes. Simply check 'Unknown birth time' during booking. We especially recommend the Horathainu Horary Consultation, which reads focused questions using the Yamm Atthakala time system.",
    },
    {
      id: "faq-2",
      question: "ข้อมูลวันเวลาเกิดและเรื่องราวส่วนตัวจะถูกเก็บรักษาอย่างไร?",
      question_en: "How are my birth details and private notes protected?",
      answer:
        "ข้อมูลทั้งหมดได้รับการปกป้องตามแนวทาง PDPA ควบคุมสิทธิ์การเข้าถึงตามบทบาท (RBAC) และคุณสามารถดาวน์โหลดหรือส่งคำขอลบข้อมูลของตนเองได้ทุกเมื่อผ่านพอร์ทัลสมาชิก",
      answer_en:
        "All records are safeguarded in alignment with Thai PDPA principles with strict role-based access control. Members may export or request deletion of their personal data anytime via the Customer Portal.",
    },
    {
      id: "faq-3",
      question: "ขั้นตอนการยืนยันนัดหมายและชำระค่าบริการเป็นอย่างไร?",
      question_en: "How do appointment confirmation and payment work?",
      answer:
        "เมื่อส่งคำขอนัดหมายแล้วคุณจะได้รับรหัสอ้างอิง ทีมงานจะติดต่อกลับเพื่อยืนยันรอบเวลาและแจ้งอัตราค่าบริการที่ได้รับการยืนยันล่าสุดก่อนเริ่มดำเนินการ",
      answer_en:
        "After submitting your request you will receive a booking reference code. Our team confirms the slot and verified consultation rate with you prior to finalizing payment.",
    },
  ],
};
