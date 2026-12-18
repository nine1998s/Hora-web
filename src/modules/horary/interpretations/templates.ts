import type { HoraryCalculationInput, HoraryInterpretation } from "../types";

export const DEFAULT_PLACEHOLDER_TEMPLATE_TH =
  "ขณะนี้โมดูลคำนวณดวงยามโหรทายหนูกำลังทำงานในโหมด Development Placeholder เนื่องจากยังไม่ได้รับตำราและสูตรคำนวณต้นฉบับจากเว็บไซต์อ้างอิงเพื่อยืนยัน ระบบจึงบันทึกเฉพาะวันเวลาและช่วงเวลา 8 ยามเชิงโครงสร้าง โดยไม่สร้างคำทำนายหรือตำแหน่งดาวสมมติ";

export const DEFAULT_PLACEHOLDER_TEMPLATE_EN =
  "The Horathainu horary module is currently running in Development Placeholder mode because the original ARMKANGHORA calculation rules from the reference site have not yet been verified. Only your recorded timestamp and structural 8-period clock window are shown — no prediction or planetary placement is fabricated.";

export function buildPlaceholderInterpretation(params: {
  input: HoraryCalculationInput;
  recordedAtIso: string;
  weekdayTh: string;
  weekdayEn: string;
  periodNumber: number;
  isDaytime: boolean;
  windowRange: string;
  customTemplates?: { th: string; en: string };
}): HoraryInterpretation {
  const { input, weekdayTh, weekdayEn, periodNumber, isDaytime, windowRange, customTemplates } = params;

  if (input.locale === "en") {
    return {
      status: "awaiting_verified_rules",
      locale: "en",
      facts: [
        `Recorded date: ${input.date} (${weekdayEn})`,
        `Recorded time: ${input.time} (${input.timezone})`,
        `Timestamp source: ${input.timestamp_source.replace("_", " ")}`,
        `Clock window: ${isDaytime ? "Daytime" : "Nighttime"} period ${periodNumber} of 8 (${windowRange}, conventional 06:00/18:00 mean)`,
        ...(input.location_label ? [`Location noted: ${input.location_label}`] : []),
      ],
      summary: customTemplates?.en || DEFAULT_PLACEHOLDER_TEMPLATE_EN,
      guidance:
        "Once the verified ARMKANGHORA Horathainu rules are supplied by the brand owner, this exact calculation record can be re-evaluated deterministically under the verified method version.",
      uncertainty_note:
        "This output is a development placeholder and is NOT an authentic astrological prediction. Horary astrology never guarantees future outcomes.",
      next_steps: [
        "Save or copy your recorded timestamp and question for reference.",
        "Book a private 1-on-1 consultation with ARMKANGHORA for a verified human Horathainu reading.",
      ],
    };
  }

  return {
    status: "awaiting_verified_rules",
    locale: "th",
    facts: [
      `วันที่บันทึก: ${input.date} (วัน${weekdayTh})`,
      `เวลาที่บันทึก: ${input.time} น. (${input.timezone})`,
      `ที่มาของเวลา: ${
        input.timestamp_source === "user_adjusted"
          ? "ผู้ใช้ปรับแก้เวลาด้วยตนเอง"
          : input.timestamp_source === "server_capture"
            ? "บันทึกเวลาจากเซิร์ฟเวอร์"
            : "ผู้ใช้ยืนยันเวลาด้วยตนเอง"
      }`,
      `ช่วงเวลาเชิงโครงสร้าง: ${isDaytime ? "กลางวัน" : "กลางคืน"} ยามที่ ${periodNumber}/8 (${windowRange} น. เกณฑ์เฉลี่ย 06:00/18:00)`,
      ...(input.location_label ? [`สถานที่ที่ระบุ: ${input.location_label}`] : []),
    ],
    summary: customTemplates?.th || DEFAULT_PLACEHOLDER_TEMPLATE_TH,
    guidance:
      "เมื่อเจ้าของแบรนด์ยืนยันกฎการคำนวณดวงยามโหรทายหนูต้นฉบับแล้ว ข้อมูลวันเวลาและคำถามชุดนี้สามารถนำมาคำนวณซ้ำ (repeatable) ภายใต้เวอร์ชันตำราที่ได้รับการยืนยันได้ทันที",
    uncertainty_note:
      "ผลลัพธ์นี้เป็นข้อมูลจำลองสำหรับการพัฒนา (Development Placeholder) ยังไม่ใช่คำพยากรณ์จริง โหราศาสตร์ไม่สามารถรับประกันเหตุการณ์ในอนาคตได้ 100%",
    next_steps: [
      "คัดลอกหรือบันทึกวันเวลาและคำถามของคุณไว้เป็นหลักฐานอ้างอิง",
      "จองคิวพยากรณ์ส่วนตัวกับ ARMKANGHORA เพื่อรับการอ่านดวงยามโหรทายหนูโดยนักพยากรณ์จริง",
    ],
  };
}
