import type {
  IdeaFormValues,
  PaletteColor,
  SceneItem,
  SeriesOption,
  SeriesType,
  StudioProject,
  UploadedSkillBundle,
  UploadedVoAudio,
} from '../types/studio';
import { formatSkillBundleForPrompt } from './skillZipParser';

export const PALETTE: PaletteColor[] = [
  { name: 'Warm Cream (BG)', hex: '#F3DFC1', darkText: true },
  { name: 'Grid Line', hex: '#DFD0B6', darkText: true },
  { name: 'Dark Charcoal', hex: '#1E1F24', darkText: false },
  { name: 'Golden Yellow', hex: '#FFC107', darkText: true },
  { name: 'Deep Amber', hex: '#FF8F00', darkText: true },
  { name: 'Crisp White', hex: '#FFFDF7', darkText: true },
];

export const DURATION_PRESETS: { value: number; label: string }[] = [
  { value: 15, label: '15 Detik (Super Singkat)' },
  { value: 30, label: '30 Detik (Shorts Kilat)' },
  { value: 45, label: '45 Detik (Shorts Standar)' },
  { value: 60, label: '60 Detik (Shorts Penuh)' },
  { value: 90, label: '90 Detik (Reels / TikTok)' },
  { value: 120, label: '2 Menit (Penjelasan Detail)' },
  { value: 180, label: '3 Menit (YouTube Mendalam)' },
];

export const INITIAL_FORM_VALUES: IdeaFormValues = {
  idea: '',
  series: 'AUTO',
  hookType: 'pertanyaan',
  ratio: '9:16',
  pacing: 'shorts',
  durationSeconds: 45,
  notes: '',
};

export function sanitizeNoNah(text: string): string {
  if (!text) return '';
  const cleaned = text
    .replace(/\b[Nn]ah+[\s,.\-!]*[Jj]adi\s+gini\b/g, 'Jadi gini')
    .replace(/^\s*[Nn]ah+[\s,.\-!]+/gm, '')
    .replace(/\b[Nn]ah+\b/g, '')
    .replace(/\s{2,}/g, ' ');
  return cleaned.trim();
}

export function hasNahViolation(project: StudioProject | null): boolean {
  if (!project || !project.scenes) return false;
  const combined = project.scenes.map((s) => s.voText).join(' ');
  return /\bnah+\b/i.test(combined);
}

export function detectSeries(idea: string, selectedSeries: SeriesOption): SeriesType {
  if (selectedSeries && selectedSeries !== 'AUTO') return selectedSeries;
  const lower = idea.toLowerCase();
  if (/what if|gimana kalau|seandainya|bagaimana jika|kalau tiba-tiba|andaikan/.test(lower)) return 'WHAT IF?';
  if (/cara kerja|gimana cara|bagaimana .* bekerja|mekanisme|proses terjadinya/.test(lower)) return 'CARA KERJA';
  if (/awal mula|asal usul|sejarah|kenapa disebut|pertama kali|asal kata/.test(lower)) return 'AWAL MULA';
  return 'KENAPA?';
}

export function cleanTopicTitle(idea: string): string {
  return idea
    .replace(/^(what if|kenapa|mengapa|cara kerja|bagaimana cara kerja|awal mula|asal usul|sejarah)\s*[:\-?]?\s*/i, '')
    .replace(/[?!.]+$/, '')
    .trim();
}

function capitalizeFirst(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function lowerFirst(str: string): string {
  if (!str) return '';
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function splitNotes(notes: string): string[] {
  return notes
    .split(/[,;\n]+/)
    .map((n) => n.trim())
    .filter(Boolean);
}

function getTargetBodyCount(durationSeconds: number, pacing: IdeaFormValues['pacing']): number {
  let count = 4;
  if (durationSeconds <= 20) count = 2;
  else if (durationSeconds <= 35) count = 3;
  else if (durationSeconds <= 55) count = 4;
  else if (durationSeconds <= 85) count = 5;
  else if (durationSeconds <= 135) count = 6;
  else count = 7;

  if (pacing === 'kilat') return Math.max(2, count - 1);
  if (pacing === 'deep') return Math.min(8, count + 1);
  return count;
}

interface SceneTemplate {
  role: string;
  voText: string;
  visual: string;
  animasi: string;
  teksLayar: string;
  sfx: string;
}

interface TopicMatch {
  hookQuestion: string;
  hookStatement: string;
  scenes: SceneTemplate[];
  visualAnchor: string;
  closingQuestion: string;
}

function matchTopicKnowledge(ideaLower: string, rawTopic: string, notePoints: string[]): TopicMatch | null {
  const extraNote = notePoints.length > 0 ? ` Ditambah lagi, ${notePoints.join(', ')}.` : '';

  if (/langit.*biru|warna langit|rayleigh/.test(ideaLower)) {
    return {
      hookQuestion: 'Cahaya matahari itu sebenarnya putih bersih—terus kenapa ya pas kita lihat ke atas, langit malah warnanya biru?',
      hookStatement: 'Cahaya matahari aslinya nggak berwarna biru, tapi langit kita terlihat biru gara-gara trik fisika di udara.',
      visualAnchor: 'Ilustrasi vektor bola matahari putih + prisma spektrum + lapisan atmosfer biru',
      scenes: [
        {
          role: 'Bongkar Mitos Pantulan Laut',
          voText: 'Banyak yang ngira warna biru langit itu pantulan dari laut, padahal bukan! Cahaya matahari yang putih sebenarnya gabungan semua warna pelangi.',
          visual: 'Fase 1: Kartu putih berselotip kuning menampilkan vektor laut dengan stempel silang merah; Fase 2: Prisma memecah sinar putih menjadi spektrum pelangi.',
          animasi: 'Stempel silang "BUKAN LAUT" jatuh membal, lalu sinar pelangi menyebar dari prisma.',
          teksLayar: 'BUKAN PANTULAN LAUT',
          sfx: 'record scratch + pop',
        },
        {
          role: 'Efek Rayleigh Scattering',
          voText: 'Saat masuk ke atmosfer, cahaya menabrak molekul gas nitrogen dan oksigen. Gelombang biru yang pendek paling mudah terpental ke segala arah.',
          visual: 'Jendela vektor datar menampilkan partikel gas udara memantulkan gelombang biru (#3B82F6) ke segala penjuru langit.',
          animasi: 'Zoom-in kaca pembesar ke molekul gas + gelombang cahaya biru memantul zig-zag.',
          teksLayar: 'RAYLEIGH SCATTERING',
          sfx: 'pop + whoosh',
        },
        {
          role: 'Kenapa Senja Jadi Oranye',
          voText: 'Uniknya, pas matahari terbenam jarak tempuh cahayanya makin jauh. Cahaya birunya keburu habis berpencar di jalan, menyisakan warna oranye dan merah.',
          visual: 'Fase 1: Matahari turun ke garis ufuk; Fase 2: Latar bergeser dari biru ke gradien oranye/amber senja.',
          animasi: 'Slider matahari turun perlahan + gelombang biru memudar diganti sinar oranye.',
          teksLayar: 'SENJA JADI ORANYE',
          sfx: 'whoosh + ding',
        },
        {
          role: 'Kesimpulan Singkat',
          voText: `Singkatnya, langit biru karena atmosfer kita paling rajin menyebarkan cahaya biru ke seluruh penjuru mata.${extraNote}`,
          visual: 'Ilustrasi vektor Bumi berselimut atmosfer biru + maskot bohlam Jadi Gini mengacungkan jempol.',
          animasi: 'Pop-in ceria + swipe penutup.',
          teksLayar: 'PENYARING CAHAYA',
          sfx: 'ding penutup',
        },
      ],
      closingQuestion: 'Menurutmu warna langit paling bagus pas jam berapa? Coba komen di bawah ya!',
    };
  }

  if (/kucing.*(kardus|kotak)|kardus.*kucing/.test(ideaLower)) {
    return {
      hookQuestion: 'Beli kasur empuk mahal-mahal buat anabul, eh ujung-ujungnya kucing malah milih tidur di kardus bekas?',
      hookStatement: 'Mau dibeliin tempat tidur semewah apa pun, kucing tetap bakal jatuh cinta sama kardus sempit yang gratis.',
      visualAnchor: 'Cutout kucing oranye duduk nyaman di dalam kardus cokelat',
      scenes: [
        {
          role: 'Insting Berburu & Mengintai',
          voText: 'Ini bukan karena kucing nggak tahu harga barang. Di alam liar, kucing adalah predator penyergap—ruang sempit seperti kardus bikin mereka merasa punya tempat ngumpet ideal buat mengintai.',
          visual: 'Cutout kucing mengintip dari balik kardus dengan mata kuning menyala.',
          animasi: 'Kucing pop-in dari dalam kardus + garis fokus kuning (#FFC107).',
          teksLayar: 'INSTING PENYERGAP',
          sfx: 'pop + swoosh',
        },
        {
          role: 'Menurunkan Stres Secara Instan',
          voText: 'Penelitian perilaku hewan juga nunjukin kardus bisa nurunin hormon stres kucing secara drastis. Dinding kardus di empat sisi bikin mereka aman karena nggak ada ancaman datang dari belakang.',
          visual: 'Ikon meteran stres turun drastis saat kucing dikelilingi 4 dinding kardus.',
          animasi: 'Bar indikator merah turun menjadi hijau dengan centang.',
          teksLayar: 'ANTI STRES ALAMI',
          sfx: 'ding + click',
        },
        {
          role: 'Penghangat Tubuh Alami',
          voText: 'Selain soal mental, kardus juga isolator panas yang jago. Suhu nyaman kucing itu sekitar 30 sampai 36 derajat Celsius, jadi meringkuk di kardus membantu tubuh mereka tetap hangat.',
          visual: 'Termometer cutout naik ke angka 30–36°C dengan aura hangat warna Amber (#FF8F00).',
          animasi: 'Kaca pembesar menyorot gelombang hangat di dalam kardus.',
          teksLayar: 'SUHU NYAMAN 30-36°C',
          sfx: 'whoosh + pop',
        },
        {
          role: 'Penutup',
          voText: `Buat kucing, kardus sempit itu paket lengkap: benteng pertahanan, tempat ngumpet, sekaligus selimut gratis.${extraNote}`,
          visual: 'Kucing tidur pulas di kardus berstempel "RUMAH TERBAIK".',
          animasi: 'Stempel emas membal + logo Jadi Gini muncul di sudut.',
          teksLayar: 'BENTENG & SELIMUT',
          sfx: 'ding penutup',
        },
      ],
      closingQuestion: 'Kamu di rumah pelihara kucing juga nggak? Coba komen di bawah ya!',
    };
  }

  if (/qris|kode qr|scan.*bayar/.test(ideaLower)) {
    return {
      hookQuestion: 'Kok bisa sih satu kotak QRIS doang di kasir warung langsung kebaca sama semua aplikasi bank dan e-wallet sekaligus?',
      hookStatement: 'Sebelum ada QRIS, meja kasir dulu penuh stiker QR berbeda-beda—sekarang cukup satu stiker untuk semuanya.',
      visualAnchor: 'Stand QRIS putih dengan ikon dompet digital dan smartphone',
      scenes: [
        {
          role: 'Masalah Sebelum Ada Standar',
          voText: 'Dulu setiap dompet digital dan bank punya format kode QR sendiri-sendiri. Kalau kamu pakai aplikasi A tapi kasir cuma punya QR aplikasi B, transaksinya langsung mentok.',
          visual: 'Meja kasir penuh 5 stiker QR berbeda + tanda silang merah di antara aplikasi.',
          animasi: 'Kursor gagal klik + shake ringan.',
          teksLayar: 'DULU BEDA FORMAT',
          sfx: 'record scratch + pop',
        },
        {
          role: 'Peran Penerjemah Universal',
          voText: 'QRIS hadir sebagai bahasa standar nasional. Di dalam kotak hitam-putih itu tersimpan ID merchant, nama toko, dan kode bank yang formatnya sama persis untuk dibaca aplikasi mana pun.',
          visual: 'Kaca pembesar membedah pola kotak QRIS menjadi data ID Merchant & Kode Bank.',
          animasi: 'Zoom-in kaca pembesar + kursor menyorot kode ID.',
          teksLayar: 'SATU BAHASA STANDAR',
          sfx: 'click + tech beep',
        },
        {
          role: 'Switching Lintas Jaringan',
          voText: 'Begitu kamu scan dan masukin nominal, aplikasi pengirim meneruskan perintah lewat jaringan switching nasional ke bank penerima, lalu mengecek saldo dalam hitungan detik.',
          visual: 'Latar Dark Charcoal (#1E1F24) menampilkan jalur paket data kuning melesat dari HP ke Server Bank.',
          animasi: 'Garis putus-putus menyala cepat + ikon perisai keamanan.',
          teksLayar: 'PROSES SWITCHING',
          sfx: 'whoosh + ding',
        },
        {
          role: 'Notifikasi Lunas Seketika',
          voText: `Hasilnya, uang berpindah secara real-time dan kasir langsung dapat notifikasi lunas tanpa perlu instal banyak aplikasi.${extraNote}`,
          visual: 'Layar HP kasir memunculkan centang hijau "PEMBAYARAN BERHASIL".',
          animasi: 'Pop-in membal + konfeti minimal warna amber.',
          teksLayar: 'LUNAS REAL-TIME!',
          sfx: 'success chime',
        },
      ],
      closingQuestion: 'Kamu lebih sering bayar pakai QRIS atau uang tunai? Coba komen di bawah ya!',
    };
  }

  if (/kopi|kafein|melek|ngantuk/.test(ideaLower)) {
    return {
      hookQuestion: 'Kenapa ya habis minum kopi mata langsung melek, tapi beberapa jam kemudian malah terasa makin capek?',
      hookStatement: 'Kopi sebenarnya nggak pernah ngasih kita energi tambahan—kafein cuma jago nge-prank otak kita sementara waktu.',
      visualAnchor: 'Cutout cangkir kopi panas + ilustrasi reseptor otak',
      scenes: [
        {
          role: 'Zat Pemicu Ngantuk (Adenosin)',
          voText: 'Sepanjang hari otak kita memproduksi zat bernama adenosin. Makin banyak adenosin yang nempel di reseptor otak, makin berat sinyal ngantuk yang kita rasain.',
          visual: 'Cutout molekul adenosin menempel di kunci reseptor otak hingga mata mengantuk.',
          animasi: 'Molekul melayang masuk ke slot reseptor satu per satu.',
          teksLayar: 'SINYAL ADENOSIN',
          sfx: 'pop + whoosh',
        },
        {
          role: 'Kafein Menyerobot Antrean',
          voText: 'Bentuk molekul kafein ternyata mirip banget sama adenosin. Begitu kopi diminum, kafein langsung menyerobot masuk dan memblokir slot reseptor supaya sinyal ngantuk nggak bisa masuk.',
          visual: 'Molekul kafein berwarna Amber (#FF8F00) menyalip dan menutup pintu reseptor.',
          animasi: 'Slide-in cepat + stempel "DIBLOKIR" di depan adenosin.',
          teksLayar: 'RESEPTOR DIBLOKIR',
          sfx: 'click + boom ringan',
        },
        {
          role: 'Efek Caffeine Crash',
          voText: 'Masalahnya, tubuh tetap memproduksi adenosin di belakang layar. Begitu efek kafein habis setelah beberapa jam, seluruh tumpukan adenosin langsung menyerbu otak sekaligus.',
          visual: 'Tumpukan adenosin jebol menerobos bendungan kafein di latar Dark Charcoal (#1E1F24).',
          animasi: 'Efek bendungan pecah + layar bergetar singkat.',
          teksLayar: 'CAFFEINE CRASH!',
          sfx: 'vine boom / whoosh',
        },
        {
          role: 'Tips & Penutup',
          voText: `Jadi kopi bukan baterai cadangan—ia cuma tombol snooze buat rasa ngantuk sebelum tidur yang sesungguhnya.${extraNote}`,
          visual: 'Cangkir kopi bersebelahan dengan ikon bantal dan jam alarm.',
          animasi: 'Pop-in bersih + ding penutup.',
          teksLayar: 'TOMBOL SNOOZE OTAK',
          sfx: 'ding penutup',
        },
      ],
      closingQuestion: 'Kamu paling sering minum kopi jam berapa nih? Coba komen di bawah ya!',
    };
  }

  if (/bumi.*berhenti.*berputar|rotasi bumi/.test(ideaLower)) {
    return {
      hookQuestion: 'Apa jadinya kalau Bumi tiba-tiba berhenti berputar cuma selama satu detik saja?',
      hookStatement: 'Kalau Bumi mendadak ngerem selama sedetik, kita nggak bakal sekadar oleng—semuanya langsung terpental ekstrem.',
      visualAnchor: 'Cutout planet Bumi berputar cepat + panah kecepatan 1.670 km/jam',
      scenes: [
        {
          role: 'Kecepatan Asli Bumi Sekarang',
          voText: 'Sekarang ini kita nggak sadar kalau permukaan Bumi di khatulistiwa lagi ngebut berputar sekitar 1.670 kilometer per jam—lebih cepat dari laju pesawat komersial.',
          visual: 'Bumi berputar dengan speedometer menunjuk angka 1.670 km/jam.',
          animasi: 'Jarum speedometer melesat ke kanan + garis angin putih.',
          teksLayar: '1.670 KM/JAM!',
          sfx: 'whoosh kencang',
        },
        {
          role: 'Hukum Inersia Saat Ngerem Mendadak',
          voText: 'Kalau tanah di bawah kita berhenti mendadak tapi udara, air laut, dan tubuh kita belum ikut berhenti, hukum inersia bakal melontarkan semua benda ke arah timur dengan kecepatan supersonik.',
          visual: 'Latar Dark Charcoal (#1E1F24): mobil, gedung, dan laut terpental ke kanan saat Bumi berhenti.',
          animasi: 'Screen shake cepat + panah vektor Amber (#FF8F00) melesat.',
          teksLayar: 'EFEK INERSIA!',
          sfx: 'vine boom + crash',
        },
        {
          role: 'Badai Atmosfer & Tsunami Raksasa',
          voText: 'Angin atmosfer yang masih melaju seribu kilometer per jam bakal menyapu permukaan seperti badai super, sementara lautan terdorong naik memicu megatsunami di garis pantai.',
          visual: 'Gelombang laut cutout tinggi menyapu daratan dengan ikon peringatan kuning.',
          animasi: 'Gelombang membesar cepat + ikon peringatan bergetar.',
          teksLayar: 'BADAI & TSUNAMI',
          sfx: 'alarm singkat + whoosh',
        },
        {
          role: 'Syukurnya Cuma Pengandaian',
          voText: `Untungnya tidak ada gaya di alam semesta yang bisa ngerem Bumi dalam sedetik—rotasi kita tetap stabil menjaga gravitasi dan ritme siang-malam.${extraNote}`,
          visual: 'Bumi kembali berputar tenang di latar Warm Cream dengan centang hijau.',
          animasi: 'Transisi swipe bersih + fade penutup.',
          teksLayar: 'ROTASI TETAP STABIL',
          sfx: 'ding penutup',
        },
      ],
      closingQuestion: 'Kamu pernah kepikiran hal-hal unik tentang Bumi nggak? Coba komen di bawah ya!',
    };
  }

  if (/petir|kilat|guntur|halilintar/.test(ideaLower)) {
    return {
      hookQuestion: 'Kenapa ya setiap mau hujan deras, kilatan petir selalu muncul duluan sebelum suara gunturnya kedengaran?',
      hookStatement: 'Petir dan guntur itu sebenarnya lahir di detik yang sama persis—tapi cahaya selalu menang balapan sampai ke telinga kita.',
      visualAnchor: 'Awan badai gelap + sambaran kilat kuning (#FFC107) + gelombang suara',
      scenes: [
        {
          role: 'Gesekan Muatan di Awan Badai',
          voText: 'Di dalam awan mendung yang tebal, butiran es dan air saling bertabrakan terus-menerus. Tabrakan ini memisahkan muatan listrik: bagian atas awan bermuatan positif, sedangkan bagian bawah bermuatan negatif.',
          visual: 'Cutout awan cumulonimbus dengan ikon plus (+) di atas dan minus (-) di bawah.',
          animasi: 'Partikel es bergetar + muatan positif dan negatif berpencar.',
          teksLayar: 'LISTRIK DI AWAN',
          sfx: 'pop + rumble ringan',
        },
        {
          role: 'Loncatan Listrik Jadi Petir',
          voText: 'Begitu beda muatannya terlalu tinggi, udara yang tadinya menahan listrik langsung jebol. Muatan negatif dari awan melesat ke bawah mencari muatan positif di tanah atau awan lain—itulah kilatan petir yang panasnya bisa lima kali lebih panas dari permukaan matahari.',
          visual: 'Sambaran petir kuning (#FFC107) menyambar dari awan ke tanah di latar Dark Charcoal (#1E1F24).',
          animasi: 'Kilatan petir menyambar cepat dengan screen flash singkat.',
          teksLayar: '5X LEBIH PANAS',
          sfx: 'thunder crack + whoosh',
        },
        {
          role: 'Kenapa Guntur Datangnya Belakangan',
          voText: `Panas ekstrem tadi bikin udara di sekitar petir mengembang dan meledak jadi suara guntur. Karena kecepatan cahaya jauh lebih ngebut daripada kecepatan suara, kita selalu lihat kilatnya dulu baru dengar gelegarnya beberapa detik kemudian.${extraNote}`,
          visual: 'Perbandingan dua lintasan: cahaya (300.000 km/detik) vs suara (343 m/detik).',
          animasi: 'Panah cahaya melesat instan, disusul gelombang suara menyusul dari belakang.',
          teksLayar: 'CAHAYA VS SUARA',
          sfx: 'whoosh + thunder boom',
        },
      ],
      closingQuestion: 'Kamu pernah lihat petir? Coba komen di bawah ya!',
    };
  }

  void rawTopic;
  return null;
}

function buildGenericTopicScenes(
  rawTopic: string,
  resolvedSeries: SeriesType,
  notePoints: string[],
  targetBodyCount: number
): { hookQuestion: string; hookStatement: string; scenes: SceneTemplate[] } {
  const topicLower = lowerFirst(rawTopic);
  const firstNote = notePoints[0] || '';
  const secondNote = notePoints[1] || '';
  const remainingNotes = notePoints.slice(2).join(', ');

  let hookQuestion = `Pernah kepikiran nggak, kenapa ${topicLower} bisa terjadi seperti itu?`;
  let hookStatement = `Banyak orang tiap hari lihat soal ${topicLower}, tapi jarang yang sadar mekanisme asli di baliknya.`;

  if (resolvedSeries === 'WHAT IF?') {
    hookQuestion = `Apa yang bakal langsung berubah kalau ${topicLower}?`;
    hookStatement = `Sekilas kedengaran sepele, padahal kalau ${topicLower}, dampaknya bisa berantai ke mana-mana.`;
  } else if (resolvedSeries === 'CARA KERJA') {
    hookQuestion = `Gimana sih cara kerja ${topicLower} sampai hasilnya bisa berjalan mulus begitu?`;
    hookStatement = `Di balik layar, proses ${topicLower} ternyata melewati beberapa tahapan penting dalam sekejap.`;
  } else if (resolvedSeries === 'AWAL MULA') {
    hookQuestion = `Pernah penasaran nggak, dari mana sih asal-usul ${topicLower}?`;
    hookStatement = `Cerita di balik lahirnya ${topicLower} ternyata berawal dari hal yang nggak terduga di masa lalu.`;
  }

  const poolBySeries: Record<SeriesType, SceneTemplate[]> = {
    'KENAPA?': [
      {
        role: 'Patahkan Dugaan Umum',
        voText: `Banyak orang ngira ${topicLower} terjadi begitu saja tanpa sebab jelas. Padahal kalau dibedah, ada pemicu utama yang bikin kondisi ini selalu berulang.`,
        visual: `Cutout ilustrasi "${rawTopic}" di tengah layar dengan stempel dugaan umum.`,
        animasi: 'Stempel merah "BUKAN KEBETULAN" jatuh membal di atas objek.',
        teksLayar: 'BUKAN KEBETULAN',
        sfx: 'record scratch + pop',
      },
      {
        role: 'Penyebab Utama',
        voText: firstNote
          ? `Faktor kuncinya ada pada ${firstNote}. Begitu elemen ini bekerja pada ${topicLower}, responsnya langsung mengarah ke hasil yang biasa kita lihat.`
          : `Penyebab utamanya datang dari interaksi unsur inti di dalam ${topicLower}. Ketika satu pemicu muncul, sistem di sekitarnya langsung menyesuaikan diri secara otomatis.`,
        visual: `Kaca pembesar menyorot bagian inti dari "${rawTopic}" dengan sorotan Golden Yellow (#FFC107).`,
        animasi: 'Zoom-in kaca pembesar + kursor menunjuk titik fokus utama.',
        teksLayar: 'FAKTOR KUNCI',
        sfx: 'pop + click',
      },
      {
        role: 'Mekanisme Lanjutan',
        voText: secondNote
          ? `Nggak berhenti di situ, ${secondNote} juga ikut memperkuat proses ${topicLower} sehingga efeknya terasa makin konsisten.`
          : `Secara sederhana, alur ${topicLower} bekerja lewat sebab-akibat berantai: kondisi awal memicu reaksi lanjutan sampai mencapai titik seimbang.`,
        visual: `Diagram cutout 2 langkah yang menghubungkan pemicu ke hasil akhir "${rawTopic}".`,
        animasi: 'Garis panah Amber (#FF8F00) tumbuh menghubungkan dua ikon.',
        teksLayar: 'SEBAB & AKIBAT',
        sfx: 'whoosh + ding',
      },
      {
        role: 'Dampak di Kehidupan Sehari-hari',
        voText: remainingNotes
          ? `Di kehidupan sehari-hari, kita juga bisa lihat pengaruh ${remainingNotes} yang bikin fenomena ${topicLower} makin mudah dikenali.`
          : `Itulah sebabnya dalam keseharian, kita hampir selalu menjumpai pola ${topicLower} yang sama kapan pun kondisi pemicunya terpenuhi.`,
        visual: `Ilustrasi situasi sehari-hari terkait "${rawTopic}" dalam bingkai Warm Cream.`,
        animasi: 'Slide-in kartu contoh nyata dari kanan layar.',
        teksLayar: 'TERJADI TIAP HARI',
        sfx: 'pop + whoosh',
      },
      {
        role: 'Analogi Sederhana',
        voText: `Biar gampang dibayangin, anggap saja ${topicLower} itu kayak sakelar otomatis: begitu syaratnya tercapai, hasilnya langsung nyala tanpa nunggu aba-aba.`,
        visual: 'Cutout sakelar kuning menyala terang saat ditekan kursor kartun.',
        animasi: 'Kursor klik tombol + kilatan cahaya kuning.',
        teksLayar: 'ANALOGI SAKELAR',
        sfx: 'click + ding',
      },
      {
        role: 'Rangkuman & Penutup',
        voText: `Sekarang jelas kan kenapa ${topicLower} bisa terjadi? Ternyata di balik hal yang kelihatan biasa, ada logika rapi yang terus bekerja.`,
        visual: `Objek "${rawTopic}" tampil utuh bersama maskot Jadi Gini dan tanda centang hijau.`,
        animasi: 'Pop-in ceria + transisi swipe keluar.',
        teksLayar: 'SEKARANG PAHAM!',
        sfx: 'ding penutup',
      },
    ],
    'WHAT IF?': [
      {
        role: 'Kondisi Normal Saat Ini',
        voText: `Sebelum ngebayangin skenario ekstremnya, sekarang ${topicLower} masih berada di kondisi seimbang berkat sistem alami yang menahannya tetap stabil.`,
        visual: `Cutout "${rawTopic}" dalam keadaan normal di tengah grid Warm Cream.`,
        animasi: 'Pop-in membal objek utama + badge status "STABIL".',
        teksLayar: 'KONDISI NORMAL',
        sfx: 'pop + whoosh',
      },
      {
        role: 'Detik Pertama Perubahan',
        voText: firstNote
          ? `Begitu ${topicLower} benar-benar kejadian, perubahan paling awal langsung menghantam ${firstNote} dan memutus keseimbangan yang ada.`
          : `Begitu skenario ${topicLower} terjadi, detik-detik pertamanya langsung memicu guncangan mendadak pada sistem di sekitarnya.`,
        visual: `Latar berubah ke Dark Charcoal (#1E1F24) dengan ikon peringatan di sekitar "${rawTopic}".`,
        animasi: 'Screen shake cepat + stempel silang merah (X).',
        teksLayar: 'DAMPAK AWAL!',
        sfx: 'vine boom / alarm',
      },
      {
        role: 'Efek Berantai',
        voText: secondNote
          ? `Akibatnya, efek domino merembet ke ${secondNote} sehingga situasi makin sulit dikendalikan dalam waktu singkat.`
          : `Dari satu perubahan itu, reaksi berantai langsung menjalar ke komponen lain—semua yang biasanya berjalan otomatis jadi kacau.`,
        visual: 'Deretan domino cutout jatuh berurutan dengan panah vektor Amber (#FF8F00).',
        animasi: 'Domino jatuh beruntun dari kiri ke kanan.',
        teksLayar: 'EFEK DOMINO',
        sfx: 'whoosh + thud',
      },
      {
        role: 'Batas Toleransi Sistem',
        voText: remainingNotes
          ? `Pada tahap puncak, ${remainingNotes} ikut terdampak karena sistem tidak punya cukup waktu untuk beradaptasi.`
          : `Secara fisika maupun logika, sistem mana pun butuh waktu adaptasi—kalau ${topicLower} terjadi mendadak, dampaknya selalu terasa paling keras di fase ini.`,
        visual: 'Kaca pembesar menyorot grafik lonjakan beban sistem berwarna merah-amber.',
        animasi: 'Zoom-in kaca pembesar + jarum meteran mentok.',
        teksLayar: 'TITIK PUNCAK',
        sfx: 'tech beep + boom',
      },
      {
        role: 'Skenario Jangka Panjang',
        voText: `Kalau kondisi ini berlangsung lebih lama, lingkungan sekitar terpaksa membentuk keseimbangan baru yang sangat berbeda dari yang kita kenal sekarang.`,
        visual: 'Split screen sebelum dan sesudah perubahan skenario.',
        animasi: 'Wipe transisi horizontal membandingkan dua kondisi.',
        teksLayar: 'KESEIMBANGAN BARU',
        sfx: 'whoosh',
      },
      {
        role: 'Kesimpulan',
        voText: `Untungnya skenario ${topicLower} ini cuma pengandaian, tapi dari sini kita sadar betapa pentingnya peran hal kecil yang sering kita anggap remeh.`,
        visual: `Objek "${rawTopic}" kembali utuh di latar Warm Cream dengan centang hijau.`,
        animasi: 'Swipe transisi bersih + fade penutup.',
        teksLayar: 'PAHAM DAMPAKNYA?',
        sfx: 'ding penutup',
      },
    ],
    'CARA KERJA': [
      {
        role: 'Tahap 1: Pemicu Awal',
        voText: `Proses ${topicLower} dimulai dari tahap input: saat pemicu pertama masuk, sistem langsung menangkap sinyal awal yang dibutuhkan.`,
        visual: `Cutout "${rawTopic}" di tengah layar + kursor tangan kartun menekan tombol mulai.`,
        animasi: 'Kursor klik tombol kuning + ripple menyebar.',
        teksLayar: 'TAHAP 1: INPUT',
        sfx: 'click + pop',
      },
      {
        role: 'Tahap 2: Proses Inti',
        voText: firstNote
          ? `Setelah sinyal diterima, bagian inti langsung memproses ${firstNote} supaya alur ${topicLower} bisa bergerak ke tahap berikutnya.`
          : `Setelah sinyal masuk, mesin atau sistem inti ${topicLower} langsung mengolah data dan mengubahnya ke format yang siap diproses.`,
        visual: `Diagram alur cutout untuk "${rawTopic}" dengan ikon roda gigi berputar.`,
        animasi: 'Kaca pembesar mengikuti paket data meluncur dari kiri ke kanan.',
        teksLayar: 'TAHAP 2: PROSES',
        sfx: 'whoosh + tech beep',
      },
      {
        role: 'Tahap 3: Koordinasi & Penyaluran',
        voText: secondNote
          ? `Di titik ini, peran ${secondNote} memastikan setiap bagian di dalam ${topicLower} tersinkronisasi tanpa tabrakan.`
          : `Bagian paling kerennya ada di jalur penghubung: setiap komponen bertukar informasi secara berurutan supaya tidak ada langkah yang terlewat.`,
        visual: 'Jalur garis putus-putus menghubungkan 3 simpul cutout berwarna kuning.',
        animasi: 'Animasi trim-path menyala berurutan dari simpul 1 ke 3.',
        teksLayar: 'SINKRONISASI',
        sfx: 'whoosh + ding',
      },
      {
        role: 'Tahap 4: Pengecekan Keamanan',
        voText: remainingNotes
          ? `Sebelum selesai, sistem melakukan validasi termasuk mengecek ${remainingNotes} agar hasilnya akurat.`
          : `Sebelum hasil akhirnya keluar, ada lapis verifikasi cepat untuk memastikan semuanya aman, akurat, dan bebas error.`,
        visual: 'Latar Dark Charcoal (#1E1F24) dengan ikon perisai dan centang hijau menyala.',
        animasi: 'Pop-in perisai + kilatan garis kuning.',
        teksLayar: 'CEK KEAMANAN',
        sfx: 'ding',
      },
      {
        role: 'Hasil Akhir',
        voText: `Begitu lolos pengecekan, hasil dari ${topicLower} langsung muncul di depan kita dalam sekejap—terlihat simpel dari luar, tapi super rapi di dalam.`,
        visual: `Layar kembali ke Warm Cream dengan hasil "${rawTopic}" berlabel BERHASIL.`,
        animasi: 'Bounce halus + konfeti minimal warna amber.',
        teksLayar: 'SELESAI KILAT!',
        sfx: 'success chime',
      },
    ],
    'AWAL MULA': [
      {
        role: 'Lompat ke Masa Lalu',
        voText: `Untuk tahu asal-usul ${topicLower}, kita perlu mundur ke masa lalu saat kondisi masyarakat masih jauh berbeda dari sekarang.`,
        visual: `Cutout bergaya arsip kertas tua bertuliskan topik "${rawTopic}".`,
        animasi: 'Efek rewind cepat + latar bergeser dengan swipe.',
        teksLayar: 'MUNDUR KE LALU',
        sfx: 'rewind whoosh',
      },
      {
        role: 'Kejadian Pemicu',
        voText: firstNote
          ? `Titik awalnya muncul dari peristiwa terkait ${firstNote}, yang waktu itu justru lahir dari kebutuhan praktis atau kebiasaan lokal.`
          : `Awalnya ${topicLower} muncul dari kebutuhan sederhana atau kebiasaan lokal yang awalnya cuma dipakai segelintir orang saja.`,
        visual: `Koran/dokumen cutout bertema "${rawTopic}" digarisbawahi marker Amber (#FF8F00).`,
        animasi: 'Highlight marker kuning menyapu teks kunci.',
        teksLayar: 'AWAL MUNCULNYA',
        sfx: 'pop + marker swipe',
      },
      {
        role: 'Kenapa Bisa Populer',
        voText: secondNote
          ? `Seiring waktu, unsur ${secondNote} bikin ${topicLower} makin gampang ditiru orang banyak hingga melampaui wilayah asalnya.`
          : `Karena praktis dan gampang diingat, kebiasaan seputar ${topicLower} ini cepat menular dari satu komunitas ke komunitas lain.`,
        visual: 'Peta/bola dunia minimalis dengan garis lengkung penyebaran.',
        animasi: 'Garis panah tumbuh + ikon pin bermunculan.',
        teksLayar: 'MENYEBAR LUAS',
        sfx: 'whoosh + ding',
      },
      {
        role: 'Evolusi Menuju Modern',
        voText: remainingNotes
          ? `Memasuki era modern, ${remainingNotes} ikut mengubah bentuk ${topicLower} sampai akhirnya jadi versi yang kita kenal sekarang.`
          : `Dari generasi ke generasi, bentuknya terus beradaptasi mengikuti zaman tanpa meninggalkan fungsi awalnya.`,
        visual: `Transisi objek jadul menuju versi modern "${rawTopic}" di tengah layar.`,
        animasi: 'Cross-swipe cepat antara objek klasik dan modern.',
        teksLayar: 'BERUBAH SESUAI ZAMAN',
        sfx: 'whoosh + pop',
      },
      {
        role: 'Relevansi Hari Ini',
        voText: `Sampai hari ini kita masih sering ketemu ${topicLower}, padahal dulu ceritanya dimulai dari kejadian yang jauh lebih sederhana.`,
        visual: `Objek "${rawTopic}" modern dengan maskot Jadi Gini di sudut kanan.`,
        animasi: 'Pop-in ceria + ding penutup.',
        teksLayar: 'TERUS DIPAKAI',
        sfx: 'ding penutup',
      },
    ],
  };

  const fullList = poolBySeries[resolvedSeries];
  let selected: SceneTemplate[];
  if (targetBodyCount <= 2) {
    selected = [fullList[1] || fullList[0], fullList[fullList.length - 1]];
  } else if (targetBodyCount === 3) {
    selected = [fullList[0], fullList[1], fullList[fullList.length - 1]];
  } else if (targetBodyCount <= fullList.length) {
    selected = [...fullList.slice(0, targetBodyCount - 1), fullList[fullList.length - 1]];
  } else {
    selected = fullList;
  }

  return { hookQuestion, hookStatement, scenes: selected };
}

export function buildInstantProject(params: IdeaFormValues): StudioProject {
  const { idea, series, hookType, ratio, pacing, durationSeconds, notes } = params;
  const resolvedSeries = detectSeries(idea, series);
  const rawTopic = cleanTopicTitle(idea) || 'Topik Menarik Ini';
  const notePoints = splitNotes(notes);
  const resolvedDuration = Math.max(15, Math.min(600, Math.round(durationSeconds || 45)));
  const targetBodyCount = getTargetBodyCount(resolvedDuration, pacing);

  const matched = matchTopicKnowledge(idea.toLowerCase(), rawTopic, notePoints);
  let hookText = '';
  let bodyTemplates: SceneTemplate[] = [];
  let visualAnchor = `Ilustrasi vektor cutout 2D "${rawTopic}" di kartu putih berselotip kuning (atau pakai foto gambar1 jika diunggah user)`;

  const bodyBudget = Math.max(2, targetBodyCount - 1);

  if (matched) {
    hookText = hookType === 'pernyataan' ? matched.hookStatement : matched.hookQuestion;
    visualAnchor = matched.visualAnchor;
    if (bodyBudget <= 2) {
      bodyTemplates = matched.scenes.slice(0, 2);
    } else if (bodyBudget <= matched.scenes.length) {
      bodyTemplates = matched.scenes.slice(0, bodyBudget);
    } else {
      const extraScene: SceneTemplate = {
        role: 'Detail Fakta Tambahan',
        voText: notePoints.length
          ? `Selain itu, poin penting tentang ${notePoints.join(' dan ')} juga membuktikan bahwa mekanisme di balik ${lowerFirst(rawTopic)} bekerja sangat terstruktur.`
          : `Menariknya lagi, jika diamati lebih dekat, pola di balik ${lowerFirst(rawTopic)} selalu mengikuti prinsip sebab-akibat yang konsisten dari waktu ke waktu.`,
        visual: `Kaca pembesar menyorot detail tambahan pada "${rawTopic}" dengan label angka 1-2-3.`,
        animasi: 'Pop-in poin angka berurutan setiap 0,4 detik.',
        teksLayar: 'DETAIL TAMBAHAN',
        sfx: 'pop x3',
      };
      bodyTemplates = [...matched.scenes, extraScene];
    }
  } else {
    const generic = buildGenericTopicScenes(rawTopic, resolvedSeries, notePoints, bodyBudget);
    hookText = hookType === 'pernyataan' ? generic.hookStatement : generic.hookQuestion;
    bodyTemplates = generic.scenes;
  }

  const coreSubject = lowerFirst(rawTopic)
    .replace(/^(terjadinya|proses|asal usul|sejarah|munculnya|penyebab)\s+/i, '')
    .split(/\s+(?:bisa|dapat|selalu|sering|terjadi|muncul|warnanya|membuat|bikin|saat|ketika|padahal|karena|tiba-tiba)\b/i)[0]
    .trim() || lowerFirst(rawTopic);

  const defaultClosingQuestion =
    resolvedSeries === 'WHAT IF?'
      ? `Kamu pernah ngebayangin tentang ${coreSubject} nggak? Coba komen di bawah ya!`
      : resolvedSeries === 'CARA KERJA'
        ? `Kamu sering pakai atau lihat ${coreSubject} nggak? Coba komen di bawah ya!`
        : resolvedSeries === 'AWAL MULA'
          ? `Kamu sering dengar atau pakai ${coreSubject} di keseharian? Coba komen di bawah ya!`
          : `Kamu pernah lihat atau ngalamin soal ${coreSubject}? Coba komen di bawah ya!`;

  const closingScene: SceneItem = {
    id: bodyTemplates.length + 3,
    label: 'CLOSING — AJAK KOMEN',
    voText: sanitizeNoNah(matched ? matched.closingQuestion : defaultClosingQuestion),
    voTagPrefix: '<chuckle> ',
    visual: `Di dalam bingkai garis Dark Charcoal (#1E1F24) berlatar Warm Cream (#F3DFC1), maskot balon bicara bohlam Jadi Gini muncul di atas, diikuti tag kuning "TULIS PENDAPATMU", banner besar "DI KOMEN!", dan panah ke bawah (↓).`,
    animasi: 'Maskot pop-in membal di atas, banner DI KOMEN! masuk snappy, lalu panah bawah memantul berulang.',
    teksLayar: 'DI KOMEN! ↓',
    sfx: 'pop + ding ceria',
  };

  const scenes: SceneItem[] = [
    {
      id: 1,
      label: 'HOOK',
      voText: sanitizeNoNah(hookText),
      voTagPrefix: hookType === 'pernyataan' ? '<gasp> ' : '',
      visual: `Bingkai garis dalam membulat Dark Charcoal (#1E1F24) + ornamen sudut (+, ×, cincin amber, titik halftone). Ilustrasi vektor cutout "${rawTopic}" tampil di kartu Crisp White berselotip kertas kuning (#FFC107) — atau gunakan foto gambar1 jika diunggah — dengan banner judul kuning-putih miring tipis di atas.`,
      animasi: 'Fase 1: Banner judul pop-in dari atas; Fase 2: Kartu ilustrasi utama membal masuk dengan tanda highlight.',
      teksLayar: hookType === 'pernyataan' ? 'FAKTA MENARIK!' : 'PERNAH KEPIKIRAN?',
      sfx: 'pop + swoosh cepat',
    },
    {
      id: 2,
      label: 'BRIDGE',
      voText: 'Jadi gini...',
      voTagPrefix: '<pause> ',
      visual: 'Latar bersih Warm Cream (#F3DFC1) berbingkai garis gelap: balon bicara putih berisi bohlam kuning + tanda tanya (?) bersinar, diikuti teks tebal "JADI GINI" diapit wajik oranye dan tanda +.',
      animasi: 'Slide-in membal (spring) dari bawah + sinar bohlam berkedip singkat.',
      teksLayar: 'JADI GINI',
      sfx: 'whoosh + ding khas Jadi Gini',
    },
    ...bodyTemplates.map((tpl, idx) => ({
      id: idx + 3,
      label: `ISI ${idx + 1} — ${tpl.role}`,
      voText: sanitizeNoNah(tpl.voText),
      voTagPrefix: '<pause> ',
      visual: `${tpl.visual} (Dibingkai frame garis Dark Charcoal + kartu ilustrasi vektor berselotip kuning / jendela vektor datar).`,
      animasi: tpl.animasi,
      teksLayar: tpl.teksLayar,
      sfx: tpl.sfx,
    })),
    closingScene,
  ];

  return {
    title: `${resolvedSeries} ${capitalizeFirst(rawTopic)}`,
    series: resolvedSeries,
    ratio,
    hookType,
    targetDuration: resolvedDuration,
    generatedBy: 'instant',
    scenes,
    assetsVisual: [
      visualAnchor,
      'Maskot signature: Ikon bohlam kuning + tanda tanya cream dalam speech bubble (Jadi Gini)',
      'Semua objek dibuat sebagai ilustrasi vektor SVG cutout 2D (atau gunakan gambar1, gambar2, dst. jika user melampirkan foto)',
      'Elemen interaktif: Kaca pembesar, kursor tangan kartun, panah merah/amber, stempel & centang hijau',
    ],
    assetsSfx: [
      'BGM: Quirky / light upbeat instrumental (volume 10-15%)',
      'Hook: Pop + vine boom ringan / record scratch (buat sintetis prosedural bila .wav tidak dilampirkan)',
      'Bridge "Jadi gini...": Whoosh + ding cerah',
      'Transisi & interaksi: Pop, click kursor, whoosh, dan ding penutup (sintetis/lewati aman bila file SFX tidak ada)',
    ],
    accuracyNote:
      'Mode Instan menyusun kerangka topik secara lokal. Untuk riset fakta paling mendalam sesuai topik bebas, gunakan engine Gemini AI Live.',
  };
}

export function buildPlainScript(project: StudioProject): string {
  return project.scenes.map((s, i) => `[SCENE ${i + 1} - ${s.label}]\n${s.voText}`).join('\n\n');
}

export function buildTaggedVo(project: StudioProject): string {
  return project.scenes.map((s) => `${s.voTagPrefix || ''}${s.voText}`.trim()).join('\n');
}

export function buildStoryboardText(project: StudioProject): string {
  return project.scenes
    .map(
      (s, i) =>
        `Scene ${i + 1} (${s.label} • ~${computeSceneSeconds(s.voText)} dtk)\n- VO: ${s.voText}\n- Visual: ${s.visual}\n- Animasi: ${s.animasi}\n- Teks Layar: ${s.teksLayar}\n- SFX: ${s.sfx}`
    )
    .join('\n\n');
}

export function computeSceneSeconds(voText: string): number {
  const words = voText.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  return Math.max(2, Math.round((words / 140) * 60));
}

export function computeMetrics(project: StudioProject) {
  const words = project.scenes
    .map((s) => s.voText)
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estSeconds = Math.max(8, Math.round((words / 140) * 60));
  const targetDuration = project.targetDuration || 45;
  return { words, estSeconds, targetDuration };
}

export const GOOGLE_AI_STUDIO_TTS_URL = 'https://aistudio.google.com/generate-speech';
const MAX_CLAUDE_URL_ENCODED_LEN = 7500;

export function willPromptFitClaudeUrl(masterPrompt: string): boolean {
  return encodeURIComponent(masterPrompt).length <= MAX_CLAUDE_URL_ENCODED_LEN;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function buildClaudeReferenceTxt(
  project: StudioProject,
  includeVoTags = true,
  skillBundle: UploadedSkillBundle | null = null,
  voAudio: UploadedVoAudio | null = null
): string {
  const resolution =
    project.ratio === '16:9' ? '16:9 (1920x1080 horizontal)' : '9:16 (1080x1920 vertikal)';
  const { words, estSeconds, targetDuration } = computeMetrics(project);

  const paletteBlock = PALETTE.map((c) => `- **${c.name}:** \`${c.hex}\``).join('\n');

  const scriptBlock = project.scenes
    .map((s, i) => `[SCENE ${i + 1}] (${s.label} • ${countWords(s.voText)} kata • ~${computeSceneSeconds(s.voText)} detik)\n${s.voText}`)
    .join('\n\n');

  const taggedVoBlock = buildTaggedVo(project);

  const storyboardBlock = project.scenes
    .map((s, i) => {
      const sceneWords = countWords(s.voText);
      const sceneSec = computeSceneSeconds(s.voText);
      const paceHint =
        sceneSec >= 7
          ? ` (Scene ~${sceneSec} dtk: bagi animasi menjadi minimal 2 fase visual bertahap agar tidak padat)`
          : '';
      return [
        `### Scene ${i + 1}: ${s.label} (${sceneWords} kata • ~${sceneSec} detik)${paceHint}`,
        `- **VO Trigger (Teks Bersih):** "${s.voText}"`,
        `- **Visual Cutout Utama:** ${s.visual}`,
        `- **Gerakan Animasi & Elemen Interaktif:** ${s.animasi}`,
        `- **Teks Layar / Callout (Jangan masukkan tag TTS):** ${s.teksLayar}`,
        `- **SFX:** ${s.sfx}`,
      ].join('\n');
    })
    .join('\n\n');

  const visualList = project.assetsVisual.map((a) => `- ${a}`).join('\n');
  const sfxList = project.assetsSfx.map((a) => `- ${a}`).join('\n');

  const voSection = includeVoTags
    ? `## 4. Teks VO Khusus Alat Text-to-Speech (JANGAN RENDER TAG KE VIDEO!)
*Catatan: Tag \`<gasp>\`, \`<pause>\`, dan \`<chuckle>\` di bawah ini HANYA untuk ditempel ke Google AI Studio Speech Playground, BUKAN untuk subtitle atau teks layar di dalam video.*
${taggedVoBlock}

`
    : '';

  const sectionOffset = includeVoTags ? 5 : 4;
  const skillNotice = skillBundle
    ? `- **SKILL WAJIB TERLAMPIR:** \`${skillBundle.fileName}\` (${skillBundle.files.length} file: ${skillBundle.files
        .map((f) => f.path)
        .join(', ')}) — baca & ikuti seluruh isi skill pada bagian paling bawah prompt ini.\n`
    : '';
  const voAudioInstruction = voAudio
    ? `   - FILE AUDIO VO TERSEDIA DARI USER: "${voAudio.fileName}"${
        voAudio.durationSeconds > 0 ? ` (durasi asli terukur: ${voAudio.durationSeconds} detik)` : ''
      }. Ukur/verifikasi panjang file audio tersebut (via durasi.sh atau pembaca durasi di skill) dan jadikan patokan utama total durasi video serta sinkronisasi tiap VO Trigger.`
    : `   - JIKA user MELAMPIRKAN file audio VO (.wav/.mp3/.m4a), ukur panjang audio tersebut (via durasi.sh atau tool pembaca durasi di skill) dan jadikan patokan total durasi serta sinkronisasi perpindahan tiap scene sesuai VO Trigger.\n   - JIKA user BELUM melampirkan file audio VO, jangan macet/error — gunakan estimasi durasi per scene (~X detik) di storyboard ini untuk menyusun draf komposisi/video terlebih dahulu (atau siapkan agar mudah disinkronkan ulang saat file VO diunggah).`;
  const voAudioSpecLine = voAudio
    ? `- **File Audio VO User:** \`${voAudio.fileName}\`${
        voAudio.durationSeconds > 0 ? ` (Durasi Asli Terukur: **${voAudio.durationSeconds} detik**)` : ''
      }`
    : `- **Mode Timing:** Ikuti panjang file audio VO jika dilampirkan; jika belum ada audio terlampir, gunakan estimasi durasi per scene di bawah ini`;
  const skillSection = skillBundle ? `\n${formatSkillBundleForPrompt(skillBundle)}\n` : '';

  return `=== INSTRUKSI EKSEKUSI UNTUK CLAUDE ===
1. ALUR KERJA (ANTI-KONFLIK DENGAN SKILL): Ikuti 100% prosedur di dalam Skill terlampir lebih dulu. Jika Skill mewajibkan menyusun & meminta persetujuan rencana adegan / cek aset sebelum render, ajukan persetujuan ringkas tersebut mengacu pada storyboard di bawah ini lalu tunggu konfirmasi user. Jika tidak ada aturan persetujuan bertahap, langsung lanjut ke tahap produksi dengan rasio ${resolution}.
2. AUDIO VO & PATOKAN DURASI:
${voAudioInstruction}
3. ASET FOTO VS ILUSTRASI VEKTOR: Claude tidak bisa mengambil foto dari internet. Jika user mengunggah gambar (gambar1, gambar2, dst.), pasang foto tersebut di dalam kartu putih berselotip kertas kuning (#FFC107). Jika tidak ada gambar yang diunggah, WAJIB gambar ilustrasi vektor SVG / Cutout 2D berkualitas tinggi bergaya Jadi Gini (jangan gunakan kotak kosong/placeholder).
4. LARANGAN TAG TTS DI LAYAR VIDEO: Tag seperti <gasp>, <pause>, <chuckle> HANYA untuk Text-to-Speech. DILARANG KERAS memunculkan tag tersebut pada subtitle, teks layar, atau elemen visual video! Gunakan teks bersih dari bagian "Naskah Voiceover (VO) Utuh" dan "Teks Layar / Callout".
5. PENANGANAN SFX (.wav): Jika file audio SFX tidak tersedia atau tidak dilampirkan user, buat SFX secara sintetis/prosedural (mis. generator audio node/python/Web Audio) sesuai arahan tiap scene, atau lewati track SFX secara bersih tanpa menggagalkan render.
6. RITME VISUAL (ANTI-PADAT): Targetkan perpindahan beat visual setiap 3–5 detik. Untuk scene berdurasi >= 7 detik atau yang memuat dua ide berurutan, bagi visualnya menjadi 2 fase animasi bertahap (Fase 1 -> Fase 2).
7. KEASLIAN NASKAH & ANTI-"NAHH": Pertahankan 100% kalimat asli naskah user dan jangan tambahkan kata "nah" atau "nahh" sebelum "Jadi gini...".
${skillNotice}
# ${project.title}

## 1. Brief & Spesifikasi Teknis (Referensi Video)
- **Kanal:** Jadi Gini (@jadi-gini-creator)
- **Seri Konten:** ${project.series}
- **Rasio Layar:** ${resolution}
- **Target Durasi:** ${targetDuration} detik (Estimasi VO: ~${estSeconds} detik • ${words} kata • ~140 kata/menit)
${voAudioSpecLine}
- **Gaya Visual:** Cutout Collage & Flat Vector Motion Graphic (Referensi Resmi Jadi Gini)

## 2. Style Guide & Referensi Motion Graphic Jadi Gini
${paletteBlock}
- **Bingkai & Ornamen Kanvas:** Latar Warm Cream (\`#F3DFC1\`) dengan **bingkai garis dalam tipis membulat Dark Charcoal (\`2px solid #1E1F24\`)**. Di keempat sudut selalu ada aksen geometris mengambang (\`+\`, \`×\`, lingkaran cincin Deep Amber \`#FF8F00\`, bulatan Golden Yellow \`#FFC107\`, persegi miring, serta pola titik halftone di pojok).
- **Spanduk Judul & Callout:** Banner kotak/pill miring tipis (\`-2deg\`) atau datar berwarna Golden Yellow (\`#FFC107\`), Dark Charcoal (\`#1E1F24\`), atau Crisp White (\`#FFFDF7\`) bertepi garis gelap + shadow tipis; teks sans-serif tebal kapital/tegas, serta highlight blok kuning pada kata kunci penting.
- **Kartu Foto/Ilustrasi & Jendela Vektor:** Ilustrasi vektor SVG cutout (atau foto \`gambar1\` bila diunggah user) dibingkai kartu putih (\`#FFFDF7\`) bertepi hitam dengan **2 selotip kertas kuning (\`#FFC107\`) miring di sudut kiri-kanan atas**; adegan penjelasan memakai jendela vektor datar berbingkai hitam (peta + pin lokasi merah + badge tahun, koran berita + karakter bereaksi tanda \`!\`, ilustrasi lingkungan gelap, atau kartu istilah putih).
- **Signature Bridge ("Jadi gini..."):** Tepat saat narator mengucapkan "Jadi gini...", tampilkan balon bicara putih bertepi hitam berisi maskot bohlam kuning + tanda tanya (\`?\`) bersinar, lalu teks tebal **\`JADI GINI\`** diapit wajik oranye dan \`+\` dengan efek pop + SFX whoosh/ding.
- **Closing CTA:** Maskot balon bicara bohlam muncul di atas, lalu banner tag kuning kecil + banner besar **\`DI KOMEN!\`** dengan panah menunjuk ke bawah (\`↓\`).

## 3. Naskah Voiceover (VO) Utuh (Teks Bersih Video)
${scriptBlock}

${voSection}## ${sectionOffset}. Storyboard & Arahan Motion Graphic
${storyboardBlock}

## ${sectionOffset + 1}. Daftar Aset Visual Cutout
${visualList}

## ${sectionOffset + 2}. Arahan Audio & SFX (Sintetis jika file .wav belum dilampirkan)
${sfxList}

## ${sectionOffset + 3}. Catatan Akurasi
- ${project.accuracyNote}
${skillSection}`;
}

export function buildClaudeRedirectUrl(masterPrompt: string): string {
  if (willPromptFitClaudeUrl(masterPrompt)) {
    return `https://claude.ai/new?q=${encodeURIComponent(masterPrompt)}`;
  }
  return 'https://claude.ai/new';
}

