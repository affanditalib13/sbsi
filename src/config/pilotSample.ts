// The 12 sample pilot applications the dashboard starts with (ticket 11). Data only.
// Copied from the mockup's SAMPLE_CSV and SAMPLE_BM (public/mockups/index.html). They are made up,
// not real proposals, and the page labels them as samples.
// answers: 15 letters in question order (y = Yes, n = No, u = Not sure), as in the share link.

import type { Text } from "@/lib/types";

export interface PilotSampleRow {
  ref: string;
  project: Text;
  pbt: string;
  answers: string;
  minutes: number;
  officerRoute: "low" | "higher";
}

export const PILOT_SAMPLE: readonly PilotSampleRow[] = [
  { ref: "P01", project: { en: "Multipurpose hall", bm: "Dewan serbaguna" }, pbt: "PBT A", answers: "yynnyyynunyyyny", minutes: 6.5, officerRoute: "higher" },
  { ref: "P02", project: { en: "LED street lighting retrofit", bm: "Penggantian lampu jalan LED" }, pbt: "PBT B", answers: "nnnnnnnnnnnnnny", minutes: 3, officerRoute: "low" },
  { ref: "P03", project: { en: "Wet market upgrade", bm: "Naik taraf pasar basah" }, pbt: "PBT C", answers: "ynnyyyyyunnnnyn", minutes: 5, officerRoute: "higher" },
  { ref: "P04", project: { en: "Community park and jogging track", bm: "Taman komuniti dan trek joging" }, pbt: "PBT A", answers: "nnnnynnnnnnnnnn", minutes: 2.5, officerRoute: "low" },
  { ref: "P05", project: { en: "Monsoon drain widening", bm: "Pelebaran longkang monsun" }, pbt: "PBT D", answers: "nnnnynynuuynnyn", minutes: 4.5, officerRoute: "higher" },
  { ref: "P06", project: { en: "Public toilet refurbishment", bm: "Baik pulih tandas awam" }, pbt: "PBT E", answers: "nnnyynnnnnnnnnn", minutes: 3, officerRoute: "low" },
  { ref: "P07", project: { en: "Futsal and sports complex", bm: "Kompleks futsal dan sukan" }, pbt: "PBT B", answers: "yyunnyuyunnyyyu", minutes: 7.5, officerRoute: "higher" },
  { ref: "P08", project: { en: "Recycling drop-off centre", bm: "Pusat serahan kitar semula" }, pbt: "PBT F", answers: "nnnnnnnnnnnuuun", minutes: 4, officerRoute: "low" },
  { ref: "P09", project: { en: "Road resurfacing package", bm: "Pakej penurapan semula jalan" }, pbt: "PBT C", answers: "nnnnnnynunnynnn", minutes: 3.5, officerRoute: "low" },
  { ref: "P10", project: { en: "Bus terminal shelter upgrade", bm: "Naik taraf perhentian terminal bas" }, pbt: "PBT D", answers: "nnunnnnnnunnynn", minutes: 3, officerRoute: "higher" },
  { ref: "P11", project: { en: "Library energy retrofit", bm: "Penambahbaikan tenaga perpustakaan" }, pbt: "PBT E", answers: "ynnnnnnnnnnnynn", minutes: 2.5, officerRoute: "low" },
  { ref: "P12", project: { en: "Flood retention pond", bm: "Kolam takungan banjir" }, pbt: "PBT F", answers: "nnnnyyynnyyynny", minutes: 5.5, officerRoute: "higher" },
];
