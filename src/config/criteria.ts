// The 15 screening questions, B1, the dimensions and LOW_MAX.
// Data only. Question text (EN and BM) and LOW_MAX live here and nowhere else.
// EN and BM text is copied from the mockup (public/mockups/index.html) as it stands,
// except altText, which comes from docs/BRIEF.md Part B (see ALT_TEXT_BM_IS_DRAFT).

import type { Dimension, Question, Text } from "@/lib/types";

/** Placeholder. Calibrate on 10 to 15 past anonymised applications (ticket 14). */
export const LOW_MAX = 4;

/** Which wording the form shows for the 8 "lack" questions. Switch after the wording test. */
export const WORDING: "lack" | "missing" = "lack";

/**
 * The BM "missing" wording (altText.bm) is a draft written for BRIEF.md Part B; the mockup has
 * no BM version. A Bahasa Malaysia reader chosen by Affandi confirms or corrects it before the
 * wording test. Set to false once confirmed.
 */
export const ALT_TEXT_BM_IS_DRAFT = true;

export const DIMENSIONS: readonly { id: Dimension; label: Text; short?: Text }[] = [
  { id: "energy", label: { en: "Energy", bm: "Tenaga" } },
  { id: "water", label: { en: "Water", bm: "Air" } },
  { id: "waste", label: { en: "Waste", bm: "Sisa" } },
  { id: "climate", label: { en: "Climate", bm: "Iklim" } },
  {
    id: "lifecycle",
    label: { en: "Life-cycle cost", bm: "Kos kitaran hayat" },
    short: { en: "Life-cycle", bm: "Kitaran hayat" }, // short label for charts, as in the mockup
  },
];

// Fixed order E1..L3. The order is part of the share-link format: never reorder.
export const QUESTIONS: Question[] = [
  {
    id: "E1",
    dimension: "energy",
    text: {
      en: "Will it use a lot of electricity or fuel when running?",
      bm: "Adakah projek ini akan menggunakan banyak elektrik atau bahan api semasa beroperasi?",
    },
    help: {
      en: "It adds a facility or equipment with continuous power or fuel demand.",
      bm: "Projek menambah kemudahan atau peralatan yang memerlukan bekalan kuasa atau bahan api secara berterusan.",
    },
  },
  {
    id: "E2",
    dimension: "energy",
    text: {
      en: "Does the proposal lack an energy-saving measure?",
      bm: "Adakah cadangan ini tidak menyatakan langkah penjimatan tenaga?",
    },
    altText: {
      en: "Is an energy-saving measure missing from the proposal?",
      bm: "Adakah langkah penjimatan tenaga tidak disertakan dalam cadangan ini?", // draft
    },
    help: {
      en: "No efficiency measure is stated.",
      bm: "Tiada langkah kecekapan tenaga dinyatakan.",
    },
  },
  {
    id: "E3",
    dimension: "energy",
    text: {
      en: "Does it lack a renewable energy option, even though one is feasible?",
      bm: "Adakah cadangan ini tidak menyatakan pilihan tenaga boleh baharu, walaupun ia boleh dilaksanakan?",
    },
    altText: {
      en: "Is a feasible renewable energy option missing?",
      bm: "Adakah pilihan tenaga boleh baharu yang sesuai tidak disertakan?", // draft
    },
    help: {
      en: "None is stated and the site could support one.",
      bm: "Tiada pilihan dinyatakan dan tapak berupaya menampungnya.",
    },
  },
  {
    id: "W1",
    dimension: "water",
    text: {
      en: "Will it increase water use or need a new water source?",
      bm: "Adakah projek ini akan meningkatkan penggunaan air atau memerlukan sumber air baharu?",
    },
    help: {
      en: "Operating demand rises or a new supply is needed.",
      bm: "Permintaan operasi meningkat atau bekalan baharu diperlukan.",
    },
  },
  {
    id: "W2",
    dimension: "water",
    text: {
      en: "Will it change drainage or wastewater discharge?",
      bm: "Adakah projek ini akan mengubah saliran atau pelepasan air sisa?",
    },
    help: {
      en: "It adds paved areas, new outlets or sewage load.",
      bm: "Projek menambah kawasan berturap, saluran keluar baharu atau beban kumbahan.",
    },
  },
  {
    id: "W3",
    dimension: "water",
    text: {
      en: "Does the proposal lack a water-saving measure?",
      bm: "Adakah cadangan ini tidak menyatakan langkah penjimatan air?",
    },
    altText: {
      en: "Is a water-saving measure missing from the proposal?",
      bm: "Adakah langkah penjimatan air tidak disertakan dalam cadangan ini?", // draft
    },
    help: {
      en: "No saving or leak-control measure is stated.",
      bm: "Tiada langkah penjimatan atau kawalan kebocoran dinyatakan.",
    },
  },
  {
    id: "WS1",
    dimension: "waste",
    text: {
      en: "Will it generate a lot of waste?",
      bm: "Adakah projek ini akan menghasilkan sisa dalam jumlah yang besar?",
    },
    help: {
      en: "Construction, demolition or operation produces significant waste.",
      bm: "Kerja pembinaan, perobohan atau operasi menghasilkan sisa yang ketara.",
    },
  },
  {
    id: "WS2",
    dimension: "waste",
    text: {
      en: "Does the proposal lack a waste-handling plan?",
      bm: "Adakah cadangan ini tidak mempunyai pelan pengurusan sisa?",
    },
    altText: {
      en: "Is a waste-handling plan missing?",
      bm: "Adakah pelan pengurusan sisa tidak disertakan?", // draft
    },
    help: {
      en: "There is no plan for collection, disposal or recycling.",
      bm: "Tiada pelan bagi pengumpulan, pelupusan atau kitar semula.",
    },
  },
  {
    id: "WS3",
    dimension: "waste",
    text: {
      en: "Will it rely on a landfill that is nearly full?",
      bm: "Adakah projek ini bergantung pada tapak pelupusan yang hampir penuh?",
    },
    help: {
      en: "The disposal site is near capacity.",
      bm: "Tapak pelupusan hampir mencapai kapasiti.",
    },
  },
  {
    id: "C1",
    dimension: "climate",
    text: {
      en: "Is the site prone to flood, landslide or coastal risk?",
      bm: "Adakah tapak ini terdedah kepada risiko banjir, tanah runtuh atau hakisan pantai?",
    },
    help: {
      en: "The site is in a known hazard area.",
      bm: "Tapak berada di kawasan berisiko yang telah dikenal pasti.",
    },
  },
  {
    id: "C2",
    dimension: "climate",
    text: {
      en: "Does the design lack climate-resilience features?",
      bm: "Adakah reka bentuk ini tidak mempunyai ciri ketahanan iklim?",
    },
    altText: {
      en: "Are climate-resilience features missing from the design?",
      bm: "Adakah ciri ketahanan iklim tidak disertakan dalam reka bentuk ini?", // draft
    },
    help: {
      en: "None is stated (elevation, drainage capacity, heat-resistant materials).",
      bm: "Tiada ciri dinyatakan (ketinggian aras, kapasiti saliran, bahan tahan haba).",
    },
  },
  {
    id: "C3",
    dimension: "climate",
    text: {
      en: "Will it increase greenhouse gas emissions?",
      bm: "Adakah projek ini akan meningkatkan pelepasan gas rumah hijau?",
    },
    help: {
      en: "It involves land clearing, more vehicle trips or fossil-fuel use.",
      bm: "Projek melibatkan pembersihan tanah, pertambahan perjalanan kenderaan atau penggunaan bahan api fosil.",
    },
  },
  {
    id: "L1",
    dimension: "lifecycle",
    text: {
      en: "Does the proposal lack an operating and maintenance cost estimate?",
      bm: "Adakah cadangan ini tidak menyertakan anggaran kos operasi dan penyelenggaraan?",
    },
    altText: {
      en: "Is an operating and maintenance cost estimate missing?",
      bm: "Adakah anggaran kos operasi dan penyelenggaraan tidak disertakan?", // draft
    },
    help: {
      en: "Only construction cost is given.",
      bm: "Hanya kos pembinaan dinyatakan.",
    },
  },
  {
    id: "L2",
    dimension: "lifecycle",
    text: {
      en: "Does it lack a funding source for those costs?",
      bm: "Adakah cadangan ini tidak menyatakan sumber pembiayaan bagi kos tersebut?",
    },
    altText: {
      en: "Is a funding source for those costs missing?",
      bm: "Adakah sumber pembiayaan bagi kos tersebut tidak disertakan?", // draft
    },
    help: {
      en: "No source is named for recurring costs after handover.",
      bm: "Tiada sumber dinamakan bagi kos berulang selepas penyerahan.",
    },
  },
  {
    id: "L3",
    dimension: "lifecycle",
    text: {
      en: "Does it lack an asset lifespan or renewal plan?",
      bm: "Adakah cadangan ini tidak menyatakan jangka hayat aset atau pelan pembaharuan?",
    },
    altText: {
      en: "Is an asset lifespan or renewal plan missing?",
      bm: "Adakah jangka hayat aset atau pelan pembaharuan tidak disertakan?", // draft
    },
    help: {
      en: "No lifespan or replacement plan is stated.",
      bm: "Tiada jangka hayat atau pelan penggantian dinyatakan.",
    },
  },
];

/** B1, the burden flag. KE mode only, not scored. Yes / No, with a note if Yes. */
export const BURDEN_QUESTION: Text = {
  en: "Did this screen require information that KE does not already collect at intake?",
  bm: "Adakah saringan ini memerlukan maklumat yang belum dikumpul oleh KE semasa penerimaan permohonan?",
};
