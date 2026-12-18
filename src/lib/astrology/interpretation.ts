import type {
  AstronomicalDataResult,
  InterpretationDraft,
  ThaiAstrologyRulesResult,
} from "./types";

/**
 * Generates a neutral, factual scaffold for the astrologer to review and expand.
 * Never outputs deterministic fate claims or unverified astronomical degrees.
 */
export function buildInterpretationDraft(
  rules: ThaiAstrologyRulesResult,
  ephemeris: AstronomicalDataResult
): InterpretationDraft {
  const si = rules.thaksa.find((t) => t.position_en === "Si");
  const montri = rules.thaksa.find((t) => t.position_en === "Montri");
  const kalakini = rules.thaksa.find((t) => t.position_en === "Kalakini");

  const summary_th = `เจ้าชะตาเกิดวัน${rules.weekday_th} โดยมี${rules.ruling_planet.name_th} (${rules.ruling_planet.thaiNumeral}) เป็นดาวประจำวันและบริวาร${
    rules.yamm
      ? ` เวลาที่ระบุตรงกับยามอัฐกาล${rules.yamm.is_daytime ? "กลางวัน" : "กลางคืน"} ชั่วยามที่ ${rules.yamm.period_number} (${rules.yamm.start_time}–${rules.yamm.end_time} น.) ครองโดย${rules.yamm.ruler.name_th} (${rules.yamm.ruler.thaiNumeral})`
      : ""
  }`;

  const summary_en = `Weekday corresponds to ${rules.weekday_en}, ruled by ${rules.ruling_planet.name_en} (${rules.ruling_planet.code}) in the Boriwan position.${
    rules.yamm
      ? ` The specified time falls in ${rules.yamm.is_daytime ? "daytime" : "nighttime"} Yamm Atthakala period ${rules.yamm.period_number} (${rules.yamm.start_time}–${rules.yamm.end_time}), ruled by ${rules.yamm.ruler.name_en}.`
      : ""
  }`;

  const key_points_th = [
    `ดาวศรี (ส่งเสริมสิริมงคล/โอกาส): ${si?.planet.name_th} (${si?.planet.thaiNumeral})`,
    `ดาวมนตรี (ผู้ใหญ่/การเกื้อหนุน): ${montri?.planet.name_th} (${montri?.planet.thaiNumeral})`,
    `ดาวกาลกิณี (ประเด็นที่ควรรอบคอบ): ${kalakini?.planet.name_th} (${kalakini?.planet.thaiNumeral})`,
  ];

  const key_points_en = [
    `Si (auspiciousness/opportunity): ${si?.planet.name_en}`,
    `Montri (mentors/support): ${montri?.planet.name_en}`,
    `Kalakini (areas requiring mindfulness): ${kalakini?.planet.name_en}`,
  ];

  if (ephemeris.status === "ephemeris_not_configured") {
    key_points_th.push(
      "หมายเหตุวิชาการ: ยังไม่ได้เชื่อมต่อ Ephemeris — นักพยากรณ์จะตรวจสอบลัคนาและองศาดาวจริงก่อนออกคำพยากรณ์สมบูรณ์"
    );
    key_points_en.push(
      "Note: No ephemeris is connected — the astrologer will verify exact Lagna and planetary longitudes before finalizing the report."
    );
  }

  return {
    summary_th,
    summary_en,
    key_points_th,
    key_points_en,
    astrologer_review_required: true,
  };
}
