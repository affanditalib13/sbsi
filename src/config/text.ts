// Every label and message other than the questions, in EN and BM. Data only.
// Ticket 3 adds the labels shared by several pages (answers, ratings, routes, modes, roles).
// Each later ticket adds the labels for the page it builds, copied from the mockup.
// Messages may hold placeholders such as {x}; the page fills them in, never lib.

import type { Rating, Route, Text } from "@/lib/types";

export const TEXT = {
  answer_yes: { en: "Yes", bm: "Ya" },
  answer_no: { en: "No", bm: "Tidak" },
  answer_notSure: { en: "Not sure", bm: "Tidak pasti" },

  rating_Low: { en: "Low", bm: "Rendah" },
  rating_Moderate: { en: "Moderate", bm: "Sederhana" },
  rating_High: { en: "High", bm: "Tinggi" },

  route_low: { en: "Low exposure", bm: "Pendedahan Rendah" },
  route_higher: { en: "Higher exposure", bm: "Pendedahan Lebih Tinggi" },

  mode_ke: { en: "KE mode", bm: "Mod KE" },
  mode_pbt: { en: "PBT self-check", bm: "Semakan kendiri PBT" },

  role_pbt: { en: "PBT officer", bm: "Pegawai PBT" },
  role_ke: { en: "KE officer", bm: "Pegawai KE" },
  role_lead: { en: "Pilot lead", bm: "Ketua rintis" },
} satisfies Record<string, Text>;

export type TextKey = keyof typeof TEXT;

// How a page turns a screen() value into a label key.
export const ratingKey = (r: Rating): TextKey => `rating_${r}`;
export const ROUTE_KEY: Record<Route, TextKey> = {
  "Low exposure": "route_low",
  "Higher exposure": "route_higher",
};
