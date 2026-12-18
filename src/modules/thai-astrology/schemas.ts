import { z } from "zod";

export const birthInputSchema = z.object({
  full_name: z.string().trim().max(120).optional(),
  calendar_era: z.enum(["BE", "CE"]).default("BE"),
  year: z.number().int().min(1800).max(2800),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  hour: z.number().int().min(0).max(23).optional(),
  minute: z.number().int().min(0).max(59).optional(),
  second: z.number().int().min(0).max(59).optional(),
  time_accuracy: z.enum(["exact", "approximate", "unknown"]).default("exact"),
  country: z.string().trim().max(80).optional(),
  province: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  birthplace: z.string().trim().min(1).max(160).default("Bangkok, Thailand"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  iana_timezone: z.string().trim().min(2).max(80).default("Asia/Bangkok"),
});

export const transitInputSchema = z.object({
  calendar_era: z.enum(["BE", "CE"]).default("BE"),
  year: z.number().int().min(1800).max(2800),
  month: z.number().int().min(1).max(12),
  day: z.number().int().min(1).max(31),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  second: z.number().int().min(0).max(59).optional().default(0),
  location_label: z.string().trim().min(1).max(160).default("Bangkok, Thailand"),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  iana_timezone: z.string().trim().min(2).max(80).default("Asia/Bangkok"),
});

export const calculationConfigSchema = z.object({
  method: z.enum(["nirayana", "suriyayatra"]).optional(),
  ayanamsa: z.enum(["lahiri", "fagan_bradley", "raman", "krishnamurti", "tropical"]).optional(),
  ascendant_method: z
    .enum(["astronomical_sidereal", "thai_antonati_standard", "astronomical_tropical"])
    .optional(),
  house_system: z.enum(["whole_sign", "equal", "sripati_bhava"]).optional(),
  planet_set: z.enum(["thai_traditional_10", "vedic_9", "extended_12"]).optional(),
  ketu_mode: z.enum(["thai_ketu", "south_node"]).optional(),
  node_mode: z.enum(["mean", "true"]).optional(),
  wednesday_night_rahu: z.boolean().optional(),
});

export const thaiAstrologyRequestSchema = z.object({
  birth: birthInputSchema,
  transit: transitInputSchema.nullable().optional(),
  config: calculationConfigSchema.optional().default({}),
  as_of_iso: z.string().datetime().optional(),
});
