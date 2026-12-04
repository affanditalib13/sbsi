// Every label and message other than the questions, in EN and BM. Data only.
// Ticket 3 adds the labels shared by several pages (answers, ratings, routes, modes, roles).
// Each later ticket adds the labels for the page it builds, copied from the mockup.
// Messages may hold placeholders such as {x}; the page fills them in, never lib.

import type { Lang, Rating, Route, Text } from "@/lib/types";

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

  // Ticket 6: header and footer, on every page.
  app_name: { en: "SBSI", bm: "SBSI" },
  brand: { en: "Sustainability Budget Screening Instrument", bm: "Instrumen Saringan Bajet Kelestarian" },
  lang_group: { en: "Language / Bahasa", bm: "Language / Bahasa" },
  foot_mockup: { en: "Clickable mockup", bm: "Mockup boleh klik" },

  // Ticket 6: start page.
  st_h1: { en: "Screen a PBT project for sustainability exposure", bm: "Saring projek PBT bagi pendedahan kelestarian" },
  st_lede: {
    en: "Answer 15 Yes, No or Not sure questions about energy, water, waste, climate and life-cycle cost. SBSI gives a total out of 15 and a route, so appraisal effort goes where it matters. It takes about 5 minutes and nothing is stored.",
    bm: "Jawab 15 soalan Ya, Tidak atau Tidak pasti mengenai tenaga, air, sisa, iklim dan kos kitaran hayat. SBSI memberikan jumlah skor daripada 15 dan satu laluan, supaya usaha penilaian ditumpukan di tempat yang paling perlu. Ia mengambil masa kira-kira 5 minit dan tiada maklumat disimpan.",
  },
  ke_h: { en: "KE review", bm: "Semakan KE" },
  ke_p: {
    en: "For Ministry of Economy appraisal officers screening a proposal received from a PBT.",
    bm: "Untuk pegawai penilai Kementerian Ekonomi yang menyaring cadangan yang diterima daripada PBT.",
  },
  ke_l1: { en: "All 15 questions", bm: "Kesemua 15 soalan" },
  ke_l2: {
    en: "Plus the burden flag (B1) for the net burden worksheet",
    bm: "Serta penanda beban (B1) untuk lembaran kerja beban bersih",
  },
  ke_go: { en: "Start KE review", bm: "Mulakan semakan KE" },
  pbt_p: {
    en: "For local authority project officers who want to see the likely route before submitting.",
    bm: "Untuk pegawai projek pihak berkuasa tempatan yang ingin mengetahui laluan yang dijangka sebelum menghantar permohonan.",
  },
  pbt_l1: { en: "The same 15 questions and scoring", bm: "Soalan dan kaedah pemarkahan yang sama" },
  pbt_l2: { en: "Copy a link to send the result to KE", bm: "Salin pautan untuk menghantar keputusan kepada KE" },
  pbt_go: { en: "Start self-check", bm: "Mulakan semakan kendiri" },
  f1h: { en: "Yes means exposure", bm: "Ya bermaksud ada pendedahan" },
  f1: { en: "Yes and Not sure score 1. No scores 0.", bm: "Ya dan Tidak pasti diberi 1 markah. Tidak diberi 0 markah." },
  f2h: { en: "Two routes", bm: "Dua laluan" },
  f2: {
    en: "Low exposure, or Higher exposure for full appraisal focus.",
    bm: "Pendedahan Rendah, atau Pendedahan Lebih Tinggi untuk tumpuan penilaian penuh.",
  },
  f3h: { en: "Answers never leave your browser", bm: "Jawapan tidak keluar dari pelayar anda" },
  // Reworded from the mockup, which presents sign-in as a check (AGENTS.md: sign-in is a labelled demo).
  f3: {
    en: "Answers stay in this browser and travel only in the link you copy. Nothing is stored. Sign-in is a demo and checks nothing.",
    bm: "Jawapan kekal dalam pelayar ini dan hanya dibawa dalam pautan yang anda salin. Tiada maklumat disimpan. Log masuk ialah demo dan tidak menyemak apa-apa.",
  },
  // Until ticket 8 builds /screen. Ticket 8 removes this label.
  st_soon: {
    en: "The screening form is still being built. Until it is ready, the clickable mockup shows how it works.",
    bm: "Borang saringan masih dibina. Sehingga ia siap, mockup boleh klik menunjukkan cara ia berfungsi.",
  },

  // Ticket 6: not-found and error pages.
  dn_back: { en: "Back to start", bm: "Kembali ke mula" },
  nf_h: { en: "Page not found", bm: "Halaman tidak ditemui" },
  nf_p: {
    en: "The address may be mistyped, or the page may have moved.",
    bm: "Alamat mungkin tersalah taip, atau halaman mungkin telah dipindahkan.",
  },
  error_h: { en: "Something went wrong", bm: "Sesuatu tidak kena" },
  error_p: {
    en: "Try again. If it keeps happening, go back to the start page.",
    bm: "Cuba lagi. Jika ia berulang, kembali ke halaman mula.",
  },
  error_retry: { en: "Try again", bm: "Cuba lagi" },
} satisfies Record<string, Text>;

// Labels that are not in the mockup (new, or reworded on purpose). Their BM is a draft for
// a native speaker to check. Every other label must match the mockup word for word.
export const NOT_IN_MOCKUP: readonly TextKey[] = [
  "app_name",
  "lang_group",
  "foot_mockup",
  "f3",
  "st_soon",
  "nf_h",
  "nf_p",
  "error_h",
  "error_p",
  "error_retry",
];

export type TextKey = keyof typeof TEXT;

// The value for <html lang> and lang="": BM is "ms" in the language tag standard.
export const HTML_LANG: Record<Lang, string> = { en: "en", bm: "ms" };

// How a page turns a screen() value into a label key.
export const ratingKey = (r: Rating): TextKey => `rating_${r}`;
export const ROUTE_KEY: Record<Route, TextKey> = {
  "Low exposure": "route_low",
  "Higher exposure": "route_higher",
};
