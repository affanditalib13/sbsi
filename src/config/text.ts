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
  mode_pbt: { en: "PBT self-check", bm: "Semakan oleh PBT" },

  role_pbt: { en: "PBT officer", bm: "Pegawai PBT" },
  role_ke: { en: "KE officer", bm: "Pegawai KE" },
  role_lead: { en: "Pilot lead", bm: "Ketua rintis" },

  // Ticket 6: header and footer, on every page.
  app_name: { en: "SBSI", bm: "SBSI" },
  brand: { en: "Sustainability Budget Screening Instrument", bm: "Instrumen Saringan Kemampanan" },
  lang_group: { en: "Language / Bahasa", bm: "Language / Bahasa" },
  foot_mockup: { en: "Clickable mockup", bm: "Mockup boleh klik" },

  // Ticket 6: start page.
  st_h1: { en: "Screen a PBT project for sustainability exposure", bm: "Saring projek PBT bagi pendedahan kemampanan" },
  st_lede: {
    en: "Answer 15 Yes, No or Not sure questions about energy, water, waste, climate and life-cycle cost. SBSI gives a total out of 15 and a route, so appraisal effort goes where it matters. It takes about 5 minutes and nothing is stored.",
    bm: "Jawab 15 soalan Ya, Tidak atau Tidak pasti mengenai tenaga, air, sisa, iklim dan kos kitaran hayat. SBSI memberikan jumlah skor daripada 15 dan satu laluan, supaya usaha penilaian ditumpukan di tempat yang paling perlu. Ia mengambil masa kira-kira 5 minit dan tiada maklumat disimpan.",
  },
  ke_h: { en: "KE review", bm: "Semakan KE" },
  ke_p: {
    en: "For Ministry of Economy appraisal officers screening a proposal received from a PBT.",
    bm: "Untuk pegawai Kementerian Ekonomi yang menilai cadangan yang diterima daripada PBT.",
  },
  ke_l1: { en: "All 15 questions", bm: "Kesemua 15 soalan" },
  ke_l2: {
    en: "Plus the burden flag (B1) for the net burden worksheet",
    bm: "Menyertakan penanda (B1) untuk net burden worksheet",
  },
  ke_go: { en: "Start KE review", bm: "Mulakan semakan KE" },
  pbt_p: {
    en: "For local authority project officers who want to see the likely route before submitting.",
    bm: "Untuk pegawai projek pihak berkuasa tempatan yang ingin melihat laluan yang mungkin sebelum mengemukakan permohonan.",
  },
  pbt_l1: { en: "The same 15 questions and scoring", bm: "Soalan dan kaedah pemarkahan yang sama" },
  pbt_l2: { en: "Copy a link to send the result to KE", bm: "Salin pautan untuk menghantar keputusan kepada KE" },
  pbt_go: { en: "Start self-check", bm: "Mulakan semakan" },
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

  // Ticket 6: not-found and error pages.
  dn_back: { en: "Back to start", bm: "Kembali ke halaman utama" },
  nf_h: { en: "Page not found", bm: "Halaman tidak ditemui" },
  nf_p: {
    en: "The address may be mistyped, or the page may have moved.",
    bm: "Alamat mungkin tersalah taip, atau halaman mungkin telah dipindahkan.",
  },
  error_h: { en: "Something went wrong", bm: "Halaman bermasalah" },
  error_p: {
    en: "Try again. If it keeps happening, go back to the start page.",
    bm: "Cuba lagi. Jika ia berulang, kembali ke halaman utama.",
  },
  error_retry: { en: "Try again", bm: "Cuba lagi" },

  // Ticket 7: demo sign-in, header and "Your role cannot open this screen".
  // The mockup's sign-in text says a code is sent; the prototype sends nothing, so those labels
  // are reworded to say so (AGENTS.md: sign-in is a labelled demo, never presented as security).
  demo_badge: { en: "Demo sign-in", bm: "Log masuk demo" },
  who_out: { en: "Sign out", bm: "Log keluar" },
  li_h1: { en: "Sign in to SBSI", bm: "Log masuk ke SBSI" },
  li_lede: {
    en: "Choose a demo officer, or use a work email. This is a demo: no email is sent and nothing is checked. Your role decides which screens you can open.",
    bm: "Pilih pegawai demo, atau gunakan e-mel rasmi. Ini ialah demo: tiada e-mel dihantar dan tiada apa-apa disemak. Peranan anda menentukan skrin yang boleh dibuka.",
  },
  li_next: { en: "Sign in to open {s}.", bm: "Log masuk untuk membuka {s}." },
  li_email: { en: "Work email", bm: "E-mel rasmi" },
  li_send: { en: "Continue", bm: "Teruskan" },
  li_empty: { en: "Enter your work email.", bm: "Masukkan e-mel rasmi anda." },
  li_bad: {
    en: "Enter a full email address, for example name@ekonomi.gov.my.",
    bm: "Masukkan alamat e-mel penuh, contohnya nama@ekonomi.gov.my.",
  },
  li_gov: {
    en: "SBSI is for government officers. Use your work email ending in .gov.my.",
    bm: "SBSI adalah untuk pegawai kerajaan. Gunakan e-mel rasmi anda yang berakhir dengan .gov.my.",
  },
  li_sent: {
    en: "Demo: no email is sent to {e}. Enter any 6 digits.",
    bm: "Demo: tiada e-mel dihantar ke {e}. Masukkan sebarang 6 digit.",
  },
  li_code: { en: "Sign-in code", bm: "Kod log masuk" },
  li_go: { en: "Sign in", bm: "Log masuk" },
  li_badcode: { en: "Enter 6 digits.", bm: "Masukkan 6 digit." },
  li_other: { en: "Use a different email", bm: "Guna e-mel lain" },
  li_demo_note: {
    en: "Demo sign-in. It runs in this browser and protects nothing: no email is sent and no code is checked. Your role is kept in this page only, so a refresh or a typed address signs you out. Real sign-in, with every role check on a server, comes after 7 January 2027.",
    bm: "Log masuk demo. Ia berjalan dalam pelayar ini dan tidak melindungi apa-apa: tiada e-mel dihantar dan tiada kod disemak. Peranan anda disimpan dalam halaman ini sahaja, jadi muat semula atau alamat yang ditaip akan melog keluar anda. Log masuk sebenar, dengan setiap semakan peranan di pelayan, akan datang selepas 7 Januari 2027.",
  },
  li_demo: { en: "Demo: sign in as", bm: "Demo: log masuk sebagai" },
  li_demo_n: {
    en: "One click, so a reviewer can see each role. Illustrative personas.",
    bm: "Satu klik, supaya penyemak dapat melihat setiap peranan. Persona ilustrasi.",
  },
  li_acc: { en: "Who can open what", bm: "Siapa boleh membuka apa" },
  // Reworded from the mockup so the allow list does not read as a working control in the demo.
  li_accn: {
    en: "In the real tool, a .gov.my email gets the PBT officer role, and KE officers and the pilot lead are on an allow list kept by the pilot lead. In this demo, anyone can type the demo emails above.",
    bm: "Dalam alat sebenar, e-mel .gov.my diberi peranan pegawai PBT, dan pegawai KE serta ketua rintis disenaraikan dalam senarai dibenarkan yang diselenggara oleh ketua rintis. Dalam demo ini, sesiapa sahaja boleh menaip e-mel demo di atas.",
  },
  ac_h: { en: "Screen", bm: "Skrin" },
  ac1: { en: "PBT self-check and its result", bm: "Semakan oleh PBT dan keputusannya" },
  ac2: { en: "KE mode with B1", bm: "Mod KE dengan B1" },
  // The mockup's row "Open a shared PBT result" (KE and pilot lead only) is replaced: ARCHITECTURE.md
  // section 12 lets every role open a PBT-mode link and keeps KE-mode results from PBT officers.
  ac_keres: { en: "Open a KE-mode result", bm: "Buka keputusan mod KE" },
  ac4: { en: "Pilot dashboard", bm: "Papan pemuka rintis" },
  ac5: { en: "Net burden worksheet", bm: "Net burden worksheet" },
  rd_pbt: {
    en: "Local authority project officer. Self-checks before submitting to KE.",
    bm: "Pegawai projek pihak berkuasa tempatan. Membuat semakan sebelum menghantar kepada KE.",
  },
  rd_ke: {
    en: "Ministry of Economy appraisal officer. Screens proposals received from PBTs.",
    bm: "Pegawai penilai Kementerian Ekonomi. Menilai cadangan yang diterima daripada PBT.",
  },
  rd_lead: {
    en: "Runs the pilot. Also sees the dashboard and the net burden worksheet.",
    bm: "Mengendalikan rintis. Turut melihat papan pemuka dan net burden worksheet.",
  },
  dn_h: { en: "Your role cannot open this screen", bm: "Peranan anda tidak boleh membuka skrin ini" },
  dn_p: {
    en: "You are signed in as {r}. This screen is open to: {list}.",
    bm: "Anda log masuk sebagai {r}. Skrin ini dibuka kepada: {list}.",
  },
  dn_demo: {
    en: "This is a demo: the check runs in this browser and protects nothing. In the real tool, the server refuses this page too.",
    bm: "Ini ialah demo: semakan dijalankan dalam pelayar ini dan tidak melindungi apa-apa. Dalam alat sebenar, pelayan juga menolak halaman ini.",
  },
  dn_sw: { en: "Sign in as another role", bm: "Log masuk sebagai peranan lain" },

  // Ticket 7: screen names, for "Sign in to open {s}".
  scr_screenPbt: { en: "the PBT self-check", bm: "semakan oleh PBT" },
  scr_screenKe: { en: "KE mode", bm: "mod KE" },
  scr_result: { en: "the result", bm: "keputusan" },
  scr_pilot: { en: "the pilot dashboard", bm: "papan pemuka rintis" },
  scr_burden: { en: "the net burden worksheet", bm: "net burden worksheet" },

  // Ticket 13: the skip link on every page, and the browser tab title of the result page
  // (other pages use their heading as the tab title).
  skip: { en: "Skip to main content", bm: "Langkau ke kandungan utama" },
  title_result: { en: "Screening result", bm: "Keputusan saringan" },

  // Ticket 7: placeholder pages until tickets 11 and 12 build them. Each ticket removes its own.
  stub_p: {
    en: "This screen is built in ticket {n}. Until then, the clickable mockup shows how it works.",
    bm: "Skrin ini dibina dalam tiket {n}. Sehingga itu, mockup boleh klik menunjukkan cara ia berfungsi.",
  },

  // Ticket 8: the screening form, copied from the mockup word for word, except where marked.
  // Some labels start or end with a space because the page joins them to other text.
  mt_ke: {
    en: "Ministry of Economy appraisal review. B1 is asked at the end.",
    bm: "Semakan penilaian Kementerian Ekonomi. B1 ditanya di bahagian akhir.",
  },
  // Ticket 10. BM is a draft: the mockup's "Semakan kendiri" changed to the agreed "Semakan oleh PBT".
  mt_pbt: {
    en: "Self-check before you submit to KE. B1 is not asked.",
    bm: "Semakan oleh PBT sebelum dihantar kepada KE. B1 tidak ditanya.",
  },
  fm_h1: { en: "Screening questions", bm: "Soalan saringan" },
  // The mockup's last sentence ("Sample answers ... are filled in") is cut: the real form starts empty.
  fm_lede: {
    en: "Answer from what the proposal states. If the proposal does not say, choose Not sure: it scores 1 and goes on the follow-up list.",
    bm: "Jawab berdasarkan apa yang dinyatakan dalam cadangan. Jika cadangan tidak menyatakannya, pilih Tidak pasti: ia diberi 1 markah dan dimasukkan ke dalam senarai susulan.",
  },
  help: { en: "Answer Yes if: ", bm: "Jawab Ya jika: " },
  b1_h: { en: "B1. Burden flag", bm: "B1. Penanda beban" },
  b1_sub: { en: "(KE mode only, not scored)", bm: "(mod KE sahaja, tidak diberi markah)" },
  b1_lbl: { en: "What extra information was needed?", bm: "Apakah maklumat tambahan yang diperlukan?" },
  b1_warn: {
    en: "Do not type names or personal details. This note travels in the share link.",
    bm: "Jangan taip nama atau butiran peribadi. Catatan ini dibawa dalam pautan kongsi.",
  },
  answered: { en: "{n} of 15 answered", bm: "{n} daripada 15 dijawab" },
  b1done: { en: " · B1 done", bm: " · B1 selesai" },
  b1todo: { en: " · B1 to do", bm: " · B1 belum dijawab" },
  still: { en: "Still to answer: ", bm: "Belum dijawab: " },
  allans: { en: "All answered.", bm: "Semua soalan telah dijawab." },
  see: { en: "See result", bm: "Lihat keputusan" },
  clear: { en: "Clear answers", bm: "Kosongkan jawapan" },
  side_note: {
    en: "The result appears only when every question is answered. A refresh clears the form.",
    bm: "Keputusan hanya dipaparkan apabila semua soalan dijawab. Memuat semula halaman akan mengosongkan borang.",
  },
  // Not in the mockup, which clears at once: an "are you sure?" step, so one mis-tap cannot wipe
  // 15 answers. BM is a draft.
  clr_q: { en: "Clear all answers?", bm: "Kosongkan semua jawapan?" },
  clr_yes: { en: "Clear", bm: "Kosongkan" },
  clr_no: { en: "Cancel", bm: "Batal" },

  // Ticket 9: the result page, copied from the mockup word for word, except where marked.
  // Some labels start with a space or ", " because the page joins them to other text.
  route: { en: "Route", bm: "Laluan" },
  why_lo: {
    en: "Total is {x} or less and no dimension is High.",
    bm: "Jumlah skor {x} atau kurang dan tiada dimensi dinilai Tinggi.",
  },
  why_hi: { en: "At least one dimension is rated High.", bm: "Sekurang-kurangnya satu dimensi dinilai Tinggi." },
  why_tot: { en: "The total is above {x}.", bm: "Jumlah skor melebihi {x}." },
  why_focus: {
    en: " Focus appraisal on the dimensions marked Moderate or High.",
    bm: " Tumpukan penilaian pada dimensi bertanda Sederhana atau Tinggi.",
  },
  dimr: { en: "Dimension ratings", bm: "Penarafan dimensi" },
  dimleg: {
    en: "0 or 1 = Low · 2 = Moderate · 3 = High. Low exposure needs total ≤ {x} (placeholder threshold) and no High.",
    bm: "0 atau 1 = Rendah · 2 = Sederhana · 3 = Tinggi. Pendedahan Rendah memerlukan jumlah ≤ {x} (ambang sementara) dan tiada Tinggi.",
  },
  ofthree: { en: "{n} of 3", bm: "{n} daripada 3" },
  fu_h: { en: "Follow up: Not sure answers", bm: "Susulan: jawapan Tidak pasti" },
  ask: { en: "Ask the PBT: ", bm: "Tanya PBT: " },
  fu_none: {
    en: "No Not sure answers. Nothing to follow up.",
    bm: "Tiada jawapan Tidak pasti. Tiada susulan diperlukan.",
  },
  tr_h: { en: "Questions that triggered the score", bm: "Soalan yang menyumbang kepada skor" },
  none: { en: "None", bm: "Tiada" },
  nonote: { en: "no note", bm: "tiada catatan" },
  noinfo: { en: ", no new information was needed.", bm: ", tiada maklumat baharu diperlukan." },
  b1feeds: {
    en: "Not scored. Feeds the net burden worksheet.",
    bm: "Tidak diberi markah. Menjadi input kepada net burden worksheet.",
  },
  copy: { en: "Copy link", bm: "Salin pautan" },
  print: { en: "Print", bm: "Cetak" },
  again: { en: "Start a new screen", bm: "Mulakan saringan baharu" },
  // Shown when a PBT officer copies the link: they send it to KE.
  copied: {
    en: "Link copied. Send it to KE by email or chat.",
    bm: "Pautan telah disalin. Hantar kepada KE melalui e-mel atau aplikasi sembang.",
  },
  aid: { en: "A screening aid only, not an appraisal decision.", bm: "Alat bantu saringan sahaja, bukan keputusan penilaian." },
  err_h: { en: "This link is incomplete or broken.", bm: "Pautan ini tidak lengkap atau rosak." },
  err_p: {
    en: "Part of the link may be missing. Ask the sender to copy it again, or start your own screen.",
    bm: "Sebahagian pautan mungkin hilang. Minta penghantar menyalinnya semula, atau mulakan saringan anda sendiri.",
  },
  // Not in the mockup. BM is a draft.
  // Shown when KE or the pilot lead copies the link, so "send it to KE" would be wrong.
  copied_ke: { en: "Link copied.", bm: "Pautan telah disalin." },
  // ARCHITECTURE.md section 7: a link made with another version of the link format (v=).
  err_ver: {
    en: "This link was made with a different version of SBSI.",
    bm: "Pautan ini dibuat dengan versi SBSI yang berbeza.",
  },
  // Print only: the date the page was printed. The link carries no date, so the screen shows none.
  printed: { en: "Printed on {date}", bm: "Dicetak pada {date}" },
  // Read by screen readers after the route in the heading, in place of "9 / 15".
  tot_sr: { en: "Total {n} out of 15", bm: "Jumlah {n} daripada 15" },
  // Reworded from the mockup ("Select the address bar and copy it."): the page shows the clean
  // link in a box under this message, and the address bar can hold extra parts the box leaves out.
  copyfail: {
    en: "Copy failed. Copy the link below.",
    bm: "Gagal menyalin. Salin pautan di bawah.",
  },
  // Names the box that holds the link when copying fails.
  linkbox: { en: "Link to this result", bm: "Pautan ke keputusan ini" },

  // Ticket 10: the shared-result view (a PBT-mode result read by KE or the pilot lead), copied
  // from the mockup word for word, except where marked.
  opened: { en: "Opened from a link sent by a PBT officer", bm: "Dibuka daripada pautan yang dihantar oleh pegawai PBT" },
  // The mockup's "banner" label, split in two so the page needs no HTML in text. BM is a draft:
  // "semakan kendiri mereka" changed to "semakan mereka", as agreed for "self-check".
  banner_h: { en: "Result shared by a PBT officer.", bm: "Keputusan dikongsi oleh pegawai PBT." },
  banner: {
    en: " This is their self-check, recalculated from their answers with the current rules. Every answer is shown below so you can check it.",
    bm: " Ini ialah semakan mereka, dikira semula daripada jawapan mereka menggunakan peraturan semasa. Setiap jawapan dipaparkan di bawah untuk semakan anda.",
  },
  notans: { en: "Not answered.", bm: "Tidak dijawab." },
  // BM is a draft: "mod semakan kendiri PBT" changed to "mod semakan oleh PBT".
  notans2: {
    en: " This link came from PBT self-check mode, which does not ask B1.",
    bm: " Pautan ini datang daripada mod semakan oleh PBT, yang tidak bertanya B1.",
  },
  cont: { en: "Continue in KE mode", bm: "Teruskan dalam mod KE" },
  cont_n: {
    en: "Opens the form in KE mode with these 15 answers filled in, so you only answer B1.",
    bm: "Membuka borang dalam mod KE dengan 15 jawapan ini telah diisi, jadi anda hanya perlu menjawab B1.",
  },
  // Not in the mockup, which only says every answer is shown. BM is a draft.
  ans_h: { en: "All 15 answers", bm: "Kesemua 15 jawapan" },
  // Ticket 11: the pilot dashboard, copied from the mockup word for word, except where marked.
  d_h1: { en: "Pilot dashboard", bm: "Papan pemuka rintis" },
  d_sub: {
    en: "{low} of {n} applications would go Low exposure at LOW_MAX = {x}. The tool matched the KE officer's own route in {a} of {n}.",
    bm: "{low} daripada {n} permohonan akan disalurkan ke Pendedahan Rendah pada LOW_MAX = {x}. Laluan alat ini sepadan dengan laluan pegawai KE bagi {a} daripada {n} permohonan.",
  },
  d_load: { en: "Load pilot file (CSV)", bm: "Muat fail rintis (CSV)" },
  d_src_s: {
    en: "Showing 12 sample pilot applications, not real proposals. A loaded file is read in this browser only.",
    bm: "Memaparkan 12 permohonan rintis sampel, bukan cadangan sebenar. Fail yang dimuat hanya dibaca dalam pelayar ini.",
  },
  d_src_f: {
    en: "Showing {n} applications from your file. Read in this browser only, nothing uploaded.",
    bm: "Memaparkan {n} permohonan daripada fail anda. Dibaca dalam pelayar ini sahaja, tiada apa-apa dimuat naik.",
  },
  k1: { en: "applications screened", bm: "permohonan disaring" },
  k2: { en: "Low exposure ({low} of {n})", bm: "Pendedahan Rendah ({low} daripada {n})" },
  of: { en: "{a} of {n}", bm: "{a} daripada {n}" },
  k3: { en: "match the officer's route", bm: "sepadan dengan laluan pegawai" },
  k3c: { en: "Target: all", bm: "Sasaran: semua" },
  k4: { en: "median time per screen", bm: "masa median bagi setiap saringan" },
  under5: { en: "Under the 5 min target", bm: "Di bawah sasaran 5 minit" },
  over5: { en: "Over the 5 min target", bm: "Melebihi sasaran 5 minit" },
  k5: { en: "routes decided by Not sure", bm: "laluan ditentukan oleh Tidak pasti" },
  k5c: { en: "{u} Not sure answers in total", bm: "{u} jawapan Tidak pasti keseluruhannya" },
  min: { en: "{m} min {s} s", bm: "{m} min {s} saat" },
  d_routes: { en: "Route by project", bm: "Laluan mengikut projek" },
  d_routes_n: {
    en: "Bar = total out of 15. Coral = Higher exposure. Sorted by total.",
    bm: "Bar = jumlah daripada 15. Merah karang = Pendedahan Lebih Tinggi. Disusun mengikut jumlah.",
  },
  d_dims: { en: "Dimension ratings across the pilot", bm: "Penarafan dimensi bagi keseluruhan rintis" },
  d_dims_n: {
    en: "Applications rated High (coral) plus Moderate (ochre) in each dimension.",
    bm: "Permohonan dinilai Tinggi (merah karang) dan Sederhana (oker) bagi setiap dimensi.",
  },
  d_uh: { en: "Where Not sure was answered", bm: "Soalan yang dijawab Tidak pasti" },
  d_usub: {
    en: "Count of applications answering Not sure, by question",
    bm: "Bilangan permohonan yang menjawab Tidak pasti, mengikut soalan",
  },
  d_uins: {
    en: "{a} and {b} drew the most Not sure answers: candidates for clearer help text or a new intake field.",
    bm: "{a} dan {b} paling banyak dijawab Tidak pasti: calon untuk teks bantuan yang lebih jelas atau medan baharu dalam borang permohonan.",
  },
  d_unone: { en: "No Not sure answers.", bm: "Tiada jawapan Tidak pasti." },
  d_apps: { en: "Applications", bm: "Permohonan" },
  th_ref: { en: "Ref", bm: "Ruj." },
  th_proj: { en: "Project", bm: "Projek" },
  th_tot: { en: "Total", bm: "Jumlah" },
  th_tool: { en: "Tool route", bm: "Laluan alat" },
  th_off: { en: "Officer route", bm: "Laluan pegawai" },
  th_time: { en: "Time", bm: "Masa" },
  lo_s: { en: "Low", bm: "Rendah" },
  hi_s: { en: "Higher", bm: "Lebih tinggi" },
  usd: { en: "Not sure decided", bm: "Ditentukan oleh Tidak pasti" },
  differs: { en: "differs", bm: "berbeza" },
  d_paste_s: { en: "Paste pilot data instead of loading a file", bm: "Tampal data rintis tanpa memuat fail" },
  d_apply: { en: "Use pasted data", bm: "Guna data yang ditampal" },
  d_reset: { en: "Back to sample", bm: "Kembali ke sampel" },
  d_nov: { en: "No valid rows found. Check the format above.", bm: "Tiada baris yang sah ditemui. Semak format di atas." },
  d_ld: { en: "Loaded {n} rows.", bm: "{n} baris telah dimuat." },
  d_skip: { en: " Skipped line {l}: wrong format.", bm: " Baris {l} dilangkau: format salah." },
  d_back: { en: "Back to sample data.", bm: "Kembali ke data sampel." },
  // Not in the mockup, or reworded from it. BM is a draft.
  // A badge, so the samples cannot be mistaken for pilot results (acceptance check).
  d_badge: { en: "Sample data", bm: "Data sampel" },
  d_src_p: {
    en: "Showing {n} applications from pasted data. Read in this browser only, nothing uploaded.",
    bm: "Memaparkan {n} permohonan daripada data yang ditampal. Dibaca dalam pelayar ini sahaja, tiada apa-apa dimuat naik.",
  },
  // The mockup's d_fmt holds HTML. Here {cols}, {low} and {higher} mark where the page puts code
  // text, so no HTML is kept in text. The BM keeps the mockup's "(y = Ya, n = Tidak, u = Tidak pasti)".
  d_fmt: {
    en: "One row per application: {cols}. Answers are 15 letters in question order (y, n, u). Officer route is {low} or {higher}, the route the KE officer would have chosen. Commas inside a field are not supported.",
    bm: "Satu baris bagi setiap permohonan: {cols}. Jawapan ialah 15 huruf mengikut susunan soalan (y = Ya, n = Tidak, u = Tidak pasti). Laluan pegawai ialah {low} atau {higher}, iaitu laluan yang akan dipilih oleh pegawai KE. Koma dalam medan tidak disokong.",
  },
  d_paste_l: { en: "Pilot data (CSV)", bm: "Data rintis (CSV)" },
  // The mockup names the top two questions even when the second has no Not sure answers.
  d_uins1: {
    en: "{a} drew the most Not sure answers: a candidate for clearer help text or a new intake field.",
    bm: "{a} paling banyak dijawab Tidak pasti: calon untuk teks bantuan yang lebih jelas atau medan baharu dalam borang permohonan.",
  },
  d_min0: { en: "{m} min", bm: "{m} min" },
  th_pbt: { en: "PBT", bm: "PBT" },
  d_more: { en: " and {n} more", bm: " dan {n} lagi" },
  d_kept: { en: " The figures shown have not changed.", bm: " Angka yang dipaparkan tidak berubah." },
  d_big: {
    en: "This file is too large for the dashboard (limit 1 MB or {rows} rows). Nothing was loaded.",
    bm: "Fail ini terlalu besar untuk papan pemuka (had 1 MB atau {rows} baris). Tiada apa-apa dimuat.",
  },
  d_readfail: {
    en: "This file could not be read. Save it as CSV text and try again.",
    bm: "Fail ini tidak dapat dibaca. Simpan sebagai teks CSV dan cuba lagi.",
  },
  // Read by screen readers in each chart row; the bars themselves are hidden from them.
  d_bar_sr: { en: "{name}: total {t} of {max}, {route}", bm: "{name}: jumlah {t} daripada {max}, {route}" },
  d_dim_sr: { en: "{h} High, {m} Moderate", bm: "{h} Tinggi, {m} Sederhana" },
  // Ticket 12: the net burden worksheet, copied from the mockup word for word, except where marked.
  // Its heading is ac5: in BM, "net burden worksheet" stays in English (agreed 5 December 2026).
  w_lede: { en: "Standard Cost Model: hours per year = time per case × cases per year × officers. Net burden = added − saved. Act 867 (One-In-One-Out) is met when the net is zero or less.", bm: "Model Kos Standard: jam setahun = masa bagi setiap kes × bilangan kes setahun × bilangan pegawai. Beban bersih = ditambah − dijimatkan. Akta 867 (Satu Masuk, Satu Keluar) dipatuhi apabila beban bersih sifar atau kurang." },
  w_step: { en: "Step", bm: "Langkah" },
  w_kind: { en: "Added or saved", bm: "Ditambah atau dijimatkan" },
  w_t: { en: "Time per case (h)", bm: "Masa setiap kes (jam)" },
  w_c: { en: "Cases per year", bm: "Kes setahun" },
  w_o: { en: "Officers", bm: "Pegawai" },
  w_h: { en: "Hours per year", bm: "Jam setahun" },
  w_added: { en: "Added", bm: "Ditambah" },
  w_saved: { en: "Saved", bm: "Dijimatkan" },
  w_add: { en: "Add a step", bm: "Tambah langkah" },
  w_pilot: { en: "Fill from pilot dashboard", bm: "Isi daripada papan pemuka rintis" },
  w_reset: { en: "Reset sample", bm: "Set semula sampel" },
  w_hint: { en: "Sample figures. Replace them with the median screen time from UAT, KE's yearly application count and the officers' own estimates of time saved.", bm: "Angka sampel. Gantikan dengan masa saringan median daripada UAT, bilangan permohonan tahunan KE dan anggaran masa yang dijimatkan oleh pegawai sendiri." },
  w_restored: { en: "Sample figures restored.", bm: "Angka sampel telah dipulihkan." },
  w_filled: { en: "Filled from the pilot: median screen time {m} ({h} h), {u}% of cases with Not sure answers, {l}% routed Low exposure, applied to {c} cases a year.", bm: "Diisi daripada rintis: masa saringan median {m} ({h} jam), {u}% kes mempunyai jawapan Tidak pasti, {l}% disalurkan ke Pendedahan Rendah, digunakan pada {c} kes setahun." },
  n_h: { en: "Net burden", bm: "Beban bersih" },
  n_ok: { en: "One-In-One-Out met", bm: "Satu Masuk, Satu Keluar dipatuhi" },
  n_bad: { en: "Adds net burden", bm: "Menambah beban bersih" },
  n_sum: { en: "{a} h added − {s} h saved per year", bm: "{a} jam ditambah − {s} jam dijimatkan setahun" },
  w_hr: { en: "h", bm: "jam" },
  n_okp: { en: "The screen saves more officer time than it adds, so it can go to the panel as burden-neutral.", bm: "Saringan ini menjimatkan lebih banyak masa pegawai daripada yang ditambah, jadi ia boleh dibentangkan kepada panel sebagai tidak menambah beban." },
  n_badp: { en: "Find steps to merge or remove, or check the estimates, before claiming One-In-One-Out.", bm: "Kenal pasti langkah untuk digabungkan atau dihapuskan, atau semak semula anggaran, sebelum menuntut pematuhan Satu Masuk, Satu Keluar." },
  w_s1: { en: "Complete the SBSI screen", bm: "Melengkapkan saringan SBSI" },
  w_s2: { en: "Follow up Not sure items with the PBT", bm: "Membuat susulan item Tidak pasti dengan PBT" },
  w_s3: { en: "Collect new information flagged by B1", bm: "Mengumpul maklumat baharu yang ditanda oleh B1" },
  w_s4: { en: "Ad hoc sustainability queries sent back to the PBT", bm: "Pertanyaan ad hoc berkaitan kelestarian yang dihantar semula kepada PBT" },
  w_s5: { en: "Full appraisal effort on Low exposure projects", bm: "Usaha penilaian penuh bagi projek Pendedahan Rendah" },
  // Not in the mockup, or reworded from it. BM is a draft.
  n_evenp: {
    en: "The screen saves as much officer time as it adds, so it can go to the panel as burden-neutral.",
    bm: "Saringan ini menjimatkan masa pegawai sebanyak yang ditambah, jadi ia boleh dibentangkan kepada panel sebagai tidak menambah beban.",
  },
  // Each box is named with its column and step, so a screen reader can tell the rows apart.
  // Links between the dashboard and the worksheet: an in-app move keeps a loaded pilot file.
  d_toburden: { en: "Open the net burden worksheet", bm: "Buka net burden worksheet" },
  w_topilot: { en: "Back to the pilot dashboard", bm: "Kembali ke papan pemuka rintis" },
  w_lab: { en: "{f}, step {n}", bm: "{f}, langkah {n}" },
  w_name: { en: "Step name", bm: "Nama langkah" },
  w_del_n: { en: "Remove step {n}", bm: "Buang langkah {n}" },
  w_noname: { en: "(no name)", bm: "(tiada nama)" },
  w_copy: { en: "Copy figures", bm: "Salin angka" },
  w_copied: {
    en: "Figures copied. Paste them into a document or a spreadsheet.",
    bm: "Angka telah disalin. Tampalkannya ke dalam dokumen atau hamparan.",
  },
  w_copyfail: {
    en: "Copying did not work in this browser. Print the page instead.",
    bm: "Penyalinan tidak berjaya dalam pelayar ini. Cetak halaman ini sebagai ganti.",
  },
  w_bad: {
    en: "Some figures are not a number from 0 to 1,000,000, so they count as 0. Check the marked boxes.",
    bm: "Sesetengah angka bukan nombor dari 0 hingga 1,000,000, jadi ia dikira sebagai 0. Semak kotak yang ditanda.",
  },
  w_from_s: {
    en: " Pilot figures: the 12 sample applications on the dashboard, not real proposals.",
    bm: " Angka rintis: 12 permohonan sampel di papan pemuka, bukan cadangan sebenar.",
  },
  w_from_f: {
    en: " Pilot figures: {n} applications from the file loaded on the dashboard in this visit.",
    bm: " Angka rintis: {n} permohonan daripada fail yang dimuat di papan pemuka dalam lawatan ini.",
  },
  w_from_p: {
    en: " Pilot figures: {n} applications pasted on the dashboard in this visit.",
    bm: " Angka rintis: {n} permohonan yang ditampal di papan pemuka dalam lawatan ini.",
  },
  w_skip: {
    en: " Not filled, because the step was removed: {steps}.",
    bm: " Tidak diisi kerana langkah telah dibuang: {steps}.",
  },
  w_norows: {
    en: "Nothing was filled: the pilot dashboard has no applications.",
    bm: "Tiada apa-apa diisi: papan pemuka rintis tiada permohonan.",
  },
  w_noscreen: {
    en: "Nothing was filled. The step “{step}” was removed, and the pilot figures are applied to its cases per year. Reset the sample to bring it back.",
    bm: "Tiada apa-apa diisi. Langkah “{step}” telah dibuang, dan angka rintis digunakan pada bilangan kes setahunnya. Set semula sampel untuk mengembalikannya.",
  },
  w_nocases: {
    en: "Nothing was filled. Enter the cases per year for “{step}” first: the other figures are worked out from it.",
    bm: "Tiada apa-apa diisi. Masukkan bilangan kes setahun bagi “{step}” dahulu: angka lain dikira daripadanya.",
  },
} satisfies Record<string, Text>;

// Labels that are not in the mockup (new, or reworded on purpose). Their BM is a draft for
// a native speaker to check, unless marked as agreed below. Every other label must match the
// mockup word for word.
export const NOT_IN_MOCKUP: readonly TextKey[] = [
  "app_name",
  "lang_group",
  "foot_mockup",
  "f3",
  "nf_h",
  "nf_p",
  "error_h",
  "error_p",
  "error_retry",
  // Ticket 7
  "demo_badge",
  "li_lede",
  "li_send",
  "li_sent",
  "li_badcode",
  "li_demo_note",
  "ac_keres",
  "dn_p",
  "dn_demo",
  "li_accn",
  "scr_screenPbt",
  "scr_screenKe",
  "scr_result",
  "scr_pilot",
  "scr_burden",
  "stub_p",
  // Ticket 8. fm_lede is the mockup text with its last sentence cut, so its BM is not a draft.
  "fm_lede",
  "clr_q",
  "clr_yes",
  "clr_no",
  // Ticket 9
  "copied_ke",
  "err_ver",
  "printed",
  "tot_sr",
  "linkbox",
  "copyfail",
  // Ticket 10
  "mt_pbt",
  "banner_h",
  "banner",
  "notans2",
  "ans_h",
  // Ticket 11
  "d_badge",
  "d_src_p",
  "d_fmt",
  "d_paste_l",
  "d_uins1",
  "d_min0",
  "th_pbt",
  "d_more",
  "d_kept",
  "d_big",
  "d_readfail",
  "d_bar_sr",
  "d_dim_sr",
  // Ticket 12
  "n_evenp",
  "d_toburden",
  "w_topilot",
  "w_lab",
  "w_name",
  "w_del_n",
  "w_noname",
  "w_copy",
  "w_copied",
  "w_copyfail",
  "w_bad",
  "w_from_s",
  "w_from_f",
  "w_from_p",
  "w_skip",
  "w_norows",
  "w_noscreen",
  "w_nocases",
  // Ticket 13
  "skip",
  "title_result",
  // BM wording agreed with Affandi on 5 December 2026: not a draft. Listed here only because it
  // now differs from the mockup, which stays as it is. The English is unchanged.
  "mode_pbt",
  "pbt_go",
  "ac1",
  "rd_pbt",
  "brand",
  "st_h1",
  "ke_p",
  "ke_l2",
  "b1feeds",
  "pbt_p",
  "dn_back",
  "li_email",
  "li_empty",
  "li_gov",
  "ac5",
  "rd_lead",
  "rd_ke",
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
