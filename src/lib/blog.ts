export interface BlogChartBar {
  label: string;
  value: number; // 0 to 100
  displayValue: string;
  color: string;
}

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    title: string;
    body: string;
  };
  chart?: {
    title: string;
    subtitle: string;
    xAxisLabel: string;
    bars: BlogChartBar[];
    footnote?: string;
  };
  linkCta?: {
    label: string;
    href: string;
  };
}

export interface BlogFaq {
  q: string;
  a: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string; // YYYY-MM-DD
  readTimeMinutes: number;
  author: string;
  authorRole: string;
  coverImage: string;
  coverAlt: string;
  tldr: string;
  sections: BlogSection[];
  faqs: BlogFaq[];
  keywords: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'apa-itu-geo-cara-brand-muncul-di-chatgpt-perplexity-ai-overviews',
    title: 'Apa Itu GEO? Cara Agar Brand Anda Direkomendasikan ChatGPT, Perplexity & Google AI Overviews',
    description:
      'Cerita nyata bagaimana cara orang mencari informasi berubah dari 10 link biru ke jawaban AI, lengkap dengan data faktor visibilitas dan checklist GEO praktis untuk website Indonesia & Asia.',
    category: 'AI Search & GEO',
    publishedAt: '2026-12-28',
    readTimeMinutes: 6,
    author: 'Tim AMEX SEO',
    authorRole: 'SEO & AI Search Research • PT KASIO KARYA BANGSA',
    coverImage: '/blog/geo-ai-search-2026.jpg',
    coverAlt: 'Ilustrasi Generative Engine Optimization (GEO) dan visibilitas AI Search bergaya minimalis Apple',
    tldr: 'GEO (Generative Engine Optimization) adalah praktik mengoptimalkan konten, struktur data, dan reputasi brand agar dikutip langsung oleh ChatGPT, Perplexity, Gemini, serta Google AI Overviews — bukan sekadar mengejar peringkat di 10 link biru.',
    keywords: [
      'apa itu GEO',
      'Generative Engine Optimization Indonesia',
      'cara muncul di ChatGPT',
      'Google AI Overviews SEO',
      'llms.txt',
      'AMEX SEO',
    ],
    sections: [
      {
        id: 'cerita-perubahan-pencarian',
        heading: 'Dulu klik 5 tab Google, sekarang cukup 1 pertanyaan ke AI',
        paragraphs: [
          'Coba ingat terakhir kali Anda mencari rekomendasi produk — misalnya aplikasi kasir untuk kedai kopi atau software akuntansi untuk UMKM. Dua tahun lalu, hampir semua orang mengetik kata kunci pendek di Google, membuka lima tab berbeda, lalu membandingkan harga satu per satu.',
          'Hari ini, kebiasaan itu berubah drastis. Semakin banyak calon pembeli di Indonesia dan Asia langsung bertanya ke ChatGPT, Perplexity, atau membaca ringkasan Google AI Overviews: "Aplikasi kasir apa yang ringan, ada QRIS, dan cocok untuk cabang kecil?" Jika brand Anda tidak pernah disebut di jawaban itu, Anda tidak hanya kehilangan klik — Anda bahkan tidak masuk ke daftar pertimbangan pembeli.',
          'Di sinilah GEO (Generative Engine Optimization) mengambil peran penting melengkapi SEO klasik.',
        ],
      },
      {
        id: 'apa-itu-geo',
        heading: 'Apa itu GEO dan bedanya dengan SEO biasa?',
        paragraphs: [
          'SEO tradisional berfokus membuat halaman Anda berada di posisi teratas hasil pencarian Google. Sementara itu, GEO berfokus memastikan mesin jawaban AI memahami, mempercayai, dan mengutip brand Anda saat merangkum jawaban untuk pengguna.',
          'Kabar baiknya: GEO tidak menggantikan SEO. Website yang rapi secara teknis, cepat di Google PageSpeed Insights, dan menjawab pertanyaan dengan jelas hampir selalu lebih mudah dipilih oleh crawler AI.',
        ],
        bullets: [
          'SEO mengoptimalkan peringkat link di SERP Google untuk mendapatkan klik organik.',
          'GEO mengoptimalkan kejelasan fakta, struktur heading, schema JSON-LD, dan sebutan brand agar dikutip AI.',
          'Pemenang tahun 2026 menggabungkan keduanya: struktur teknis cepat + jawaban padat yang mudah dikutip.',
        ],
      },
      {
        id: 'faktor-ai-memilih-brand',
        heading: 'Faktor apa yang membuat AI memilih sebuah brand?',
        paragraphs: [
          'Asisten AI tidak menebak secara acak. Saat merangkai jawaban, model AI menggabungkan dua hal: kemudahan membaca struktur halaman Anda dan seberapa sering brand Anda dibicarakan di sumber tepercaya di luar website sendiri.',
          'Visual di bawah merangkum pola sinyal visibilitas yang paling sering ditemukan pada website dan brand yang rutin dikutip di hasil pencarian AI:',
        ],
        chart: {
          title: 'Sinyal Utama yang Paling Memengaruhi Visibilitas Brand di AI Search',
          subtitle: 'Indeks pengaruh relatif (skala 0–100) berdasarkan audit struktur GEO & atribusi brand',
          xAxisLabel: 'Kekuatan Sinyal',
          bars: [
            { label: 'Struktur Jawaban & TL;DR Jelas', value: 88, displayValue: '0.88', color: '#0071e3' },
            { label: 'Sebutan Brand di Web & Review', value: 81, displayValue: '0.81', color: '#5e5ce6' },
            { label: 'Schema JSON-LD (FAQ / Org)', value: 74, displayValue: '0.74', color: '#34c759' },
            { label: 'Akses Crawler AI di robots.txt', value: 69, displayValue: '0.69', color: '#0071e3' },
            { label: 'Sebutan di YouTube & Video', value: 63, displayValue: '0.63', color: '#ff3b30' },
            { label: 'Diskusi TikTok / Threads / Sosmed', value: 59, displayValue: '0.59', color: '#ff9f0a' },
          ],
          footnote: 'Ilustrasi kerangka evaluasi internal AMEX SEO untuk membantu prioritas optimasi GEO.',
        },
        callout: {
          title: 'Pelajaran Penting',
          body: 'Jangan bergantung pada satu kanal saja. Pastikan website Anda rapi secara teknis, hadir di video YouTube atau diskusi komunitas seperti Threads/TikTok, dan selalu menyertakan fakta yang konsisten tentang produk serta harga.',
        },
      },
      {
        id: 'checklist-praktis-geo',
        heading: 'Checklist praktis: 5 langkah agar website Anda siap dikutip AI',
        paragraphs: [
          'Anda tidak perlu merombak seluruh website dalam semalam. Mulailah dari lima langkah ringan yang paling cepat memberi dampak nyata:',
        ],
        bullets: [
          'Buka akses crawler AI di robots.txt — pastikan GPTBot, PerplexityBot, ClaudeBot, dan Google-Extended tidak terblokir secara tidak sengaja.',
          'Tambahkan Schema JSON-LD — minimal Organization, SoftwareApplication/Product, dan FAQPage agar mesin AI langsung membaca fakta bisnis Anda.',
          'Tulis paragraf pembuka & TL;DR yang tegas — jawab pertanyaan utama dalam 2 kalimat jelas sebelum masuk ke cerita panjang.',
          'Terbitkan file /llms.txt — ringkasan bersih berisi deskripsi produk, fitur utama, halaman harga, dan dokumentasi API Anda.',
          'Perbaiki kecepatan halaman & struktur heading — gunakan Live Site Audit dengan Google PageSpeed Insights agar konten mudah di-crawl.',
        ],
        linkCta: {
          label: 'Coba Live Site Audit Gratis di AMEX SEO',
          href: '/#free-tools',
        },
      },
      {
        id: 'cara-mengukur-visibilitas-ai',
        heading: 'Bagaimana cara mengukur trafik dari AI Search?',
        paragraphs: [
          'Optimasi tanpa pengukuran hanya akan jadi tebakan. Sayangnya, banyak pemilik website masih belum memisahkan berapa pengunjung yang datang dari ChatGPT, Perplexity, Gemini, atau Claude dibanding pencarian Google biasa.',
          'Dengan memasang script cookie-free AMEX SEO (hanya 1 baris di dalam <head>), setiap pengunjung yang datang dari platform AI maupun media sosial (Threads, Instagram, TikTok, YouTube, Facebook) langsung tercatat otomatis di dashboard — tanpa memperlambat Core Web Vitals.',
          'Untuk tim developer dan agensi, seluruh pemeriksaan kesiapan GEO juga bisa diotomatisasi lewat endpoint Public API v1 (/api/v1/geo-check) hanya dengan 3 kredit per pengecekan.',
        ],
        linkCta: {
          label: 'Lihat Dokumentasi & Harga Public API v1',
          href: '/#public-api',
        },
      },
      {
        id: 'kesimpulan',
        heading: 'Kesimpulan: Mulai lebih awal selagi kompetisi di Asia masih terbuka',
        paragraphs: [
          'Di pasar Indonesia dan Asia, sebagian besar website bisnis masih hanya mengejar kata kunci lama tanpa memikirkan bagaimana AI membaca dan merekomendasikan brand mereka. Artinya, Anda punya keuntungan besar jika mulai merapikan struktur GEO hari ini.',
          'Gabungkan cerita yang jujur, visual data yang mudah dipahami pembaca, akses teknis yang terbuka bagi crawler AI, serta pelacakan atribusi yang jelas. Dari sanalah trafik organik modern dan rekomendasi AI tumbuh secara konsisten.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Apakah GEO akan menggantikan SEO di tahun 2026?',
        a: 'Tidak. GEO melengkapi SEO. Halaman yang cepat, memiliki struktur heading rapi, dan menjawab niat pencarian dengan baik tetap menjadi fondasi utama agar bisa dikutip oleh AI Search maupun muncul di peringkat atas Google.',
      },
      {
        q: 'Apakah file llms.txt wajib untuk muncul di ChatGPT atau Perplexity?',
        a: 'Belum wajib secara mutlak, namun sangat disarankan karena membantu crawler AI memahami ringkasan produk, fitur, dan URL penting website Anda dengan lebih akurat.',
      },
      {
        q: 'Bagaimana cara mengecek skor GEO website saya secara cepat?',
        a: 'Anda dapat memakai Live Site Audit di AMEX SEO untuk memeriksa struktur teknis dan PageSpeed, atau memanggil endpoint Public API POST /api/v1/geo-check untuk mengecek izin crawler AI, Schema JSON-LD, llms.txt, dan jumlah referral AI 30 hari terakhir.',
      },
    ],
  },
  {
    slug: 'kenapa-strategi-seo-keyword-indonesia-berbeda-dari-pasar-global',
    title: 'Kenapa Strategi SEO & Keyword di Indonesia Berbeda dari Pasar Global',
    description:
      'Menerjemahkan keyword bahasa Inggris mentah-mentah sering gagal di Indonesia. Simak cerita nyata, pola intent lokal, grafik modifier paling dicari, dan cara riset keyword lintas Asia yang tepat.',
    category: 'Riset Keyword',
    publishedAt: '2026-12-28',
    readTimeMinutes: 5,
    author: 'Tim AMEX SEO',
    authorRole: 'SEO & AI Search Research • PT KASIO KARYA BANGSA',
    coverImage: '/blog/keyword-strategy-indonesia-asia.jpg',
    coverAlt: 'Ilustrasi riset keyword Indonesia dan Asia bergaya minimalis Apple dengan bola dunia kaca buram',
    tldr: 'Strategi SEO di Indonesia tidak bisa menyalin mentah keyword global karena pengguna lokal lebih banyak mencari dengan kata kunci mobile-first, menggabungkan bahasa Indonesia & Inggris, serta memakai modifier harga/gratis/terbaik sebelum menghubungi WhatsApp atau checkout.',
    keywords: [
      'riset keyword Indonesia',
      'strategi SEO Indonesia vs global',
      'keyword explorer Asia',
      'search intent Indonesia',
      'SEO lokal Indonesia',
      'AMEX SEO',
    ],
    sections: [
      {
        id: 'jebakan-terjemahan-langsung',
        heading: 'Jebakan klasik: menerjemahkan keyword Amerika mentah-mentah',
        paragraphs: [
          'Banyak pemilik startup dan tim marketing di Indonesia memulai strategi SEO dengan cara yang terlihat rapi: membuka artikel SEO luar negeri, mengambil daftar keyword berbahasa Inggris, lalu menerjemahkannya satu per satu ke bahasa Indonesia.',
          'Masalahnya, hasil di lapangan hampir selalu meleset. Traffic mungkin naik tipis, tetapi konversi nyaris nol. Contoh paling mudah adalah produk kasir digital: di Amerika orang mengetik "retail cloud POS system pricing", sementara di Indonesia calon pembeli justru mengetik "aplikasi kasir gratis untuk hp android" atau "kasir toko tanpa biaya bulanan".',
          'Perbedaan itu bukan cuma soal bahasa — melainkan cara berpikir, kebiasaan perangkat, dan jalur membeli.',
        ],
      },
      {
        id: 'pola-pencarian-indonesia-asia',
        heading: '3 kebiasaan pencarian unik pengguna di Indonesia & Asia',
        paragraphs: [
          'Saat Anda membandingkan perilaku pencarian Indonesia, Malaysia, atau Thailand dengan Amerika dan Eropa, ada tiga pola besar yang konsisten muncul:',
        ],
        bullets: [
          'Campuran bahasa (Code-Switching) — pengguna mengetik gabungan kata lokal & Inggris seperti "tools SEO terbaik gratis", "download aplikasi kasir offline", atau "review software HRIS".',
          'Dominasi mobile-first — lebih dari 70% pencarian dilakukan dari smartphone dengan layar kecil, sehingga halaman yang lambat di mobile langsung kehilangan posisi dan klik.',
          'Modifier transaksional & perbandingan yang kuat — kata seperti "gratis", "murah", "terbaik", "rekomendasi", dan "untuk UMKM" jauh lebih sering dipakai di tahap pertimbangan.',
        ],
      },
      {
        id: 'grafik-modifier-intent-lokal',
        heading: 'Modifier keyword mana yang paling kuat menarik klik di Indonesia?',
        paragraphs: [
          'Ketika menyusun klaster konten atau halaman landing page, memahami jenis modifier membantu Anda membedakan mana keyword yang sekadar mendatangkan pembaca dan mana yang benar-benar siap mencoba produk.',
          'Berikut gambaran relatif kekuatan intent komersial & tingkat pencarian dari pola modifier yang paling sering ditemui pada riset keyword pasar Indonesia:',
        ],
        chart: {
          title: 'Proporsi Minat & Kekuatan Intent Modifier Keyword di Pasar Indonesia',
          subtitle: 'Ilustrasi pola pencarian organik lokal berdasarkan klaster intent (skala 0–100)',
          xAxisLabel: 'Indeks Minat Lokal',
          bars: [
            { label: 'Modifier "Gratis / Free Trial"', value: 91, displayValue: '0.91', color: '#0071e3' },
            { label: 'Modifier "Terbaik / Rekomendasi"', value: 84, displayValue: '0.84', color: '#5e5ce6' },
            { label: 'Pertanyaan "Cara / Tutorial"', value: 78, displayValue: '0.78', color: '#34c759' },
            { label: 'Modifier Perangkat "Android / HP"', value: 72, displayValue: '0.72', color: '#ff9f0a' },
            { label: 'Modifier "Murah / Harga"', value: 66, displayValue: '0.66', color: '#ff3b30' },
            { label: 'Perbandingan "vs / Alternatif"', value: 54, displayValue: '0.54', color: '#0071e3' },
          ],
          footnote: 'Kerangka riset internal AMEX SEO untuk membantu pemetaan topik & search intent.',
        },
        callout: {
          title: 'Tips Konversi Cepat',
          body: 'Keyword "gratis" memiliki volume tinggi di Indonesia, tetapi tidak harus selalu dijual langsung. Arahkan pengunjung ke alat gratis (seperti Free SEO Tools), lalu tawarkan upgrade otomatis saat mereka butuh fitur lebih lengkap.',
        },
      },
      {
        id: 'cara-riset-keyword-lintas-asia',
        heading: 'Cara riset keyword lintas negara Asia secara praktis',
        paragraphs: [
          'Jika produk atau jasa Anda mulai menyasar Singapura, Malaysia, Filipina, atau Vietnam, jangan pernah menyatukan semua data ke satu daftar keyword global. Selalu pisahkan lokasi (gl) dan bahasa (hl) saat melakukan riset.',
        ],
        bullets: [
          'Mulai dari Google Suggest lokal — tangkap frasa asli yang diketik manusia, bukan terjemahan kamus.',
          'Kelompokkan berdasarkan Search Intent — pisahkan artikel edukasi (Informational), perbandingan (Commercial), dan halaman harga/daftar (Transactional).',
          'Pantau kecepatan mobile halaman Anda — gunakan Live Site Audit karena skor LCP & CLS mobile sangat memengaruhi performa di jaringan seluler Asia.',
          'Otomatiskan riset di aplikasi Anda — developer dapat memanggil Public API GET /api/v1/keywords?q=...&hl=id&gl=ID dengan biaya hanya Rp10 (1 kredit) per permintaan.',
        ],
        linkCta: {
          label: 'Coba Keyword Explorer Lintas 28+ Negara',
          href: '/#free-tools',
        },
      },
      {
        id: 'kesimpulan-keyword-lokal',
        heading: 'Kesimpulan: Pahami bahasa calon pembeli, bukan bahasa kamus',
        paragraphs: [
          'SEO di Indonesia dan Asia bukan soal siapa yang paling banyak menulis artikel panjang, melainkan siapa yang paling tepat menangkap bahasa asli calon pembeli dan menjawabnya dengan cepat di perangkat mobile.',
          'Dengan memisahkan riset berdasarkan negara, mengelompokkan intent dengan rapi, dan mendukung pengalaman baca yang ringan, website Anda punya peluang besar mengungguli kompetitor global yang masih memakai pola generik.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Apakah saya sebaiknya memakai keyword bahasa Indonesia atau bahasa Inggris?',
        a: 'Untuk pasar Indonesia, gunakan kombinasi alami (code-switching) sesuai yang benar-benar muncul di Google Suggest lokal — misalnya menggabungkan istilah produk populer seperti "SEO", "POS", atau "analytics" dengan modifier Indonesia seperti "terbaik", "gratis", dan "cara".',
      },
      {
        q: 'Bagaimana cara riset keyword khusus negara Indonesia atau Singapura di AMEX SEO?',
        a: 'Buka Keyword Explorer gratis di beranda AMEX SEO, masukkan kata kunci, lalu pilih lokasi negara Asia yang ditargetkan (tersedia 28+ negara Asia & global).',
      },
      {
        q: 'Apakah data Google Suggest lokal bisa diakses lewat API?',
        a: 'Ya. Endpoint GET /api/v1/keywords?q=aplikasi+kasir&hl=id&gl=ID tersedia di AMEX SEO Public API v1 dengan biaya hanya 1 kredit (Rp10) per request.',
      },
    ],
  },
  {
    slug: 'cara-melacak-trafik-tiktok-threads-instagram-youtube-facebook-tanpa-cookie',
    title: 'Cara Melacak Trafik dari TikTok, Threads, Instagram, YouTube & Facebook Tanpa Cookie',
    description:
      'Bingung konten sosial media mana yang benar-benar mendatangkan pengunjung dan pembeli? Simak panduan praktis UTM, pelacakan cookie-free, dan grafik atribusi trafik sosmed untuk bisnis modern.',
    category: 'Web Analytics',
    publishedAt: '2026-12-28',
    readTimeMinutes: 5,
    author: 'Tim AMEX SEO',
    authorRole: 'SEO & AI Search Research • PT KASIO KARYA BANGSA',
    coverImage: '/blog/social-referral-analytics-cookie-free.jpg',
    coverAlt: 'Ilustrasi analitik trafik media sosial bebas cookie bergaya minimalis Apple',
    tldr: 'Untuk mengetahui konten TikTok, Threads, Instagram, YouTube, atau Facebook mana yang benar-benar menghasilkan pengunjung tanpa banner cookie yang mengganggu, gunakan kombinasi script analytics cookie-free dan parameter utm_source sederhana di setiap link bio atau deskripsi.',
    keywords: [
      'cara melacak trafik TikTok ke website',
      'analytics cookie-free Indonesia',
      'UTM Instagram Threads YouTube Facebook',
      'social referral tracking',
      'web analytics ringan',
      'AMEX SEO',
    ],
    sections: [
      {
        id: 'masalah-views-tinggi-tapi-bingung',
        heading: 'Views ratusan ribu, tapi platform mana yang benar-benar membawa pembeli?',
        paragraphs: [
          'Hampir semua kreator dan pemilik bisnis pernah mengalami momen ini: sebuah video di TikTok ramai, unggahan Threads ikut viral, dan link di bio Instagram juga sering diklik. Di akhir bulan, pengunjung website naik — tetapi tidak ada yang tahu pasti platform mana yang paling banyak membawa pendaftar.',
          'Lebih buruk lagi, browser modern dan in-app browser media sosial sering menyembunyikan referrer asli atau memblokir script pelacakan berat berbasis cookie. Akibatnya, banyak kunjungan sosmed malah tercatat sebagai "Direct / None" di analytics tradisional.',
        ],
      },
      {
        id: 'kenapa-analytics-cookie-free',
        heading: 'Kenapa analitik bebas cookie (cookie-free) lebih unggul?',
        paragraphs: [
          'Pelacakan modern tidak lagi harus bergantung pada cookie pihak ketiga yang memicu popup persetujuan mengganggu dan memperlambat waktu muat halaman (Core Web Vitals).',
        ],
        bullets: [
          'Lebih ringan (~2 KB) — tidak menurunkan skor Performance di Google PageSpeed Insights.',
          'Tidak butuh banner cookie yang mengganggu — pengunjung langsung membaca konten atau klik daftar.',
          'Lebih akurat untuk AI & Sosmed — langsung memisahkan pengunjung dari ChatGPT, Perplexity, Gemini, Threads, Instagram, TikTok, YouTube, dan Facebook.',
        ],
      },
      {
        id: 'panduan-utm-sederhana',
        heading: 'Trik sederhana: pakai utm_source rapi di setiap link bio',
        paragraphs: [
          'Karena aplikasi seperti Instagram dan TikTok sering membuka website lewat browser bawaan (in-app browser), menambahkan satu parameter pendek di belakang URL membuat atribusi jauh lebih rapi dan konsisten:',
        ],
        bullets: [
          'Link bio TikTok: domainkamu.com/?utm_source=tiktok',
          'Link bio Instagram: domainkamu.com/?utm_source=instagram',
          'Link postingan Threads: domainkamu.com/?utm_source=threads',
          'Link deskripsi YouTube: domainkamu.com/?utm_source=youtube',
          'Link halaman Facebook: domainkamu.com/?utm_source=facebook',
        ],
        chart: {
          title: 'Keunggulan Akurasi Atribusi & Ringannya Script (Ilustrasi Perbandingan)',
          subtitle: 'Skala 0–100 untuk kecepatan muat, kenyamanan privasi, dan keterbacaan trafik sosmed/AI',
          xAxisLabel: 'Skor Performa Relatif',
          bars: [
            { label: 'Cookie-Free + UTM (Rekomendasi)', value: 94, displayValue: '0.94', color: '#0071e3' },
            { label: 'Referrer Standar Tanpa UTM', value: 64, displayValue: '0.64', color: '#5e5ce6' },
            { label: 'Script Berat Berbasis Cookie', value: 52, displayValue: '0.52', color: '#ff9f0a' },
            { label: 'Tanpa Pelacakan Atribusi', value: 18, displayValue: '0.18', color: '#ff3b30' },
          ],
          footnote: 'Ilustrasi kerangka evaluasi teknis AMEX SEO untuk website modern & mobile-first.',
        },
      },
      {
        id: 'pasang-1-baris-script-amex',
        heading: 'Cara mengaktifkan pelacakan otomatis di AMEX SEO',
        paragraphs: [
          'Anda tidak perlu konfigurasi rumit. Cukup tempelkan satu baris script cookie-free AMEX SEO di dalam tag head website Anda. Setiap kunjungan dari kelima platform sosial media tersebut — termasuk parameter utm_source — otomatis tercatat rapi di dashboard Web Analytics.',
          'Jika ingin melacak aksi penting seperti klik tombol daftar atau WhatsApp, cukup tambahkan event kustom ringan window.amexSeo?.track("klik_daftar") pada tombol Anda. Developer juga dapat menarik ringkasan datanya lewat Public API GET /api/v1/analytics hanya dengan 1 kredit (Rp10) per request.',
        ],
        callout: {
          title: 'Bonus: Deteksi AI Referrals Otomatis',
          body: 'Script yang sama juga langsung mengenali pengunjung yang datang dari ChatGPT, Perplexity, Gemini, Claude, dan Copilot tanpa perlu instalasi tambahan.',
        },
        linkCta: {
          label: 'Lihat Detail API Analytics & Social Referrals',
          href: '/#public-api',
        },
      },
      {
        id: 'kesimpulan-social-analytics',
        heading: 'Kesimpulan: Fokus pada kanal yang terbukti membawa hasil',
        paragraphs: [
          'Anda tidak harus viral di semua platform sekaligus. Dengan mengetahui secara pasti apakah konversi terbaik datang dari Threads, TikTok, Instagram, YouTube, atau Facebook, waktu dan anggaran konten Anda bisa difokuskan ke kanal yang paling menguntungkan.',
          'Mulai rapikan link bio dengan utm_source hari ini, pasang pelacakan ringan tanpa cookie, dan biarkan data nyata yang memandu strategi konten berikutnya.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Apakah menambahkan utm_source memengaruhi peringkat SEO website di Google?',
        a: 'Tidak, selama halaman utama Anda memiliki tag canonical yang mengarah ke URL bersih (tanpa parameter UTM).',
      },
      {
        q: 'Platform sosial media apa saja yang otomatis dikenali oleh AMEX SEO?',
        a: 'AMEX SEO otomatis mengelompokkan pengunjung dari Threads, Instagram, TikTok, YouTube, dan Facebook — baik lewat document.referrer maupun parameter utm_source.',
      },
      {
        q: 'Apakah data social referral bisa diambil lewat API untuk laporan klien?',
        a: 'Ya. Endpoint GET /api/v1/analytics?site=domainkamu.com&days=30 mengembalikan ringkasan pageview, AI referrals, socialBreakdown (5 platform), negara teratas, dan custom events dengan biaya hanya 1 kredit (Rp10).',
      },
    ],
  },
  {
    slug: 'apa-itu-aeo-answer-engine-optimization-featured-snippet-ai',
    title: 'Apa Itu AEO (Answer Engine Optimization)? Cara Menang di Featured Snippet, Voice Search & Mesin Jawaban AI',
    description:
      'Pahami perbedaan SEO, AEO, dan GEO secara sederhana. Lengkap dengan grafik sinyal AEO, format jawaban langsung yang disukai Google Featured Snippet, dan checklist praktis untuk website Indonesia.',
    category: 'AI Search & GEO',
    publishedAt: '2026-12-28',
    readTimeMinutes: 5,
    author: 'Tim AMEX SEO',
    authorRole: 'SEO & AI Search Research • PT KASIO KARYA BANGSA',
    coverImage: '/blog/aeo-answer-engine-optimization.jpg',
    coverAlt: 'Ilustrasi Answer Engine Optimization (AEO) dan voice search bergaya minimalis Apple',
    tldr: 'AEO (Answer Engine Optimization) adalah praktik mengoptimalkan konten agar langsung dipilih sebagai jawaban instan oleh Google Featured Snippets, People Also Ask, asisten suara (Siri/Google Assistant), dan mesin penjawab AI.',
    keywords: [
      'apa itu AEO',
      'Answer Engine Optimization Indonesia',
      'perbedaan SEO AEO GEO',
      'cara masuk Featured Snippet Google',
      'voice search SEO',
      'AMEX SEO',
    ],
    sections: [
      {
        id: 'era-zero-click-dan-jawaban-instan',
        heading: 'Pengguna tidak lagi ingin menggulir — mereka ingin jawaban langsung',
        paragraphs: [
          'Saat seseorang bertanya ke ponselnya, "berapa lama waktu ideal LCP website?" atau mengetik "cara daftar QRIS untuk toko", mereka tidak ingin membaca tiga paragraf pembukaan yang berputar-putar. Mereka ingin jawaban tegas tepat di detik pertama.',
          'Fenomena inilah yang melahirkan AEO (Answer Engine Optimization). Bahkan ketika pencarian berakhir tanpa klik (zero-click search), brand yang jawabannya muncul paling atas di kotak Featured Snippet atau dibacakan asisten suara tetap membangun kepercayaan tertinggi.',
        ],
      },
      {
        id: 'perbedaan-seo-aeo-geo',
        heading: 'Bedanya SEO, AEO, dan GEO dalam satu pandangan',
        paragraphs: [
          'Ketiga istilah ini sering terdengar membingungkan, padahal perbedaannya sangat sederhana:',
        ],
        bullets: [
          'SEO (Search Engine Optimization) — mengejar peringkat teratas daftar link biru di Google.',
          'AEO (Answer Engine Optimization) — mengejar posisi jawaban langsung (Featured Snippet, People Also Ask, dan pencarian suara).',
          'GEO (Generative Engine Optimization) — memastikan brand disebut dan direkomendasikan di ringkasan AI (ChatGPT, Perplexity, Gemini, Google AI Overviews).',
        ],
      },
      {
        id: 'sinyal-utama-aeo',
        heading: 'Elemen konten yang paling disukai mesin penjawab',
        paragraphs: [
          'Mesin penjawab bekerja dengan memindai pola teks yang ringkas, terstruktur, dan bebas ambiguitas. Grafik di bawah menggambarkan elemen konten yang paling memengaruhi peluang halaman Anda terpilih sebagai jawaban langsung:',
        ],
        chart: {
          title: 'Elemen Konten yang Paling Memengaruhi Peluang Terpilih di Answer Engine',
          subtitle: 'Indeks efektivitas relatif (skala 0–100) untuk Featured Snippet & People Also Ask',
          xAxisLabel: 'Kekuatan Sinyal AEO',
          bars: [
            { label: 'Jawaban Langsung 1–2 Kalimat (TL;DR)', value: 92, displayValue: '0.92', color: '#0071e3' },
            { label: 'Subjudul Berbentuk Pertanyaan', value: 85, displayValue: '0.85', color: '#5e5ce6' },
            { label: 'Schema JSON-LD FAQPage', value: 80, displayValue: '0.80', color: '#34c759' },
            { label: 'Daftar Bernomor / Bullet Rapi', value: 76, displayValue: '0.76', color: '#ff9f0a' },
            { label: 'Bahasa Alami (Ramah Voice Search)', value: 68, displayValue: '0.68', color: '#ff3b30' },
          ],
          footnote: 'Ilustrasi kerangka evaluasi struktur AEO internal AMEX SEO.',
        },
        callout: {
          title: 'Rumus AEO Paling Sederhana',
          body: 'Gunakan pertanyaan asli pengguna sebagai H2/H3, jawab langsung dalam 40–55 kata tepat di bawahnya, lalu lanjutkan dengan penjelasan detail atau contoh nyata.',
        },
      },
      {
        id: 'empat-langkah-menerapkan-aeo',
        heading: '4 langkah praktis menerapkan AEO di website Anda',
        paragraphs: [
          'Anda tidak perlu membuat website baru. Cukup perbaiki halaman dan artikel yang sudah ada dengan empat langkah ringan berikut:',
        ],
        bullets: [
          'Ambil pertanyaan asli dari Keyword Explorer — buka tab Questions untuk melihat kalimat pertanyaan yang paling sering diketik pengguna Indonesia.',
          'Tambahkan kotak Ringkasan Cepat (TL;DR) di awal artikel agar pembaca dan bot langsung menangkap inti jawaban.',
          'Pasang Schema JSON-LD FAQPage — memudahkan Google dan AI membaca pasangan pertanyaan serta jawaban tanpa menebak.',
          'Jaga kecepatan mobile & Core Web Vitals lewat Live Site Audit agar halaman Anda layak tampil di posisi nol Google.',
        ],
        linkCta: {
          label: 'Cari Pertanyaan Google di Keyword Explorer Gratis',
          href: '/#free-tools',
        },
      },
      {
        id: 'kesimpulan-aeo',
        heading: 'Kesimpulan: Jadilah jawaban terjelas di niche Anda',
        paragraphs: [
          'Di era pencarian modern, menulis artikel paling panjang tidak lagi menjamin kemenangan. Halaman yang paling cepat memberi jawaban jernih, terstruktur, dan jujur adalah yang akan selalu dipilih Google Featured Snippet, asisten suara, maupun AI Search.',
          'Gabungkan praktik AEO ini bersama kurikulum 6 bab di AMEX SEO Learn untuk membangun fondasi trafik organik yang kokoh di Indonesia dan Asia.',
        ],
        linkCta: {
          label: 'Pelajari Dasar SEO & GEO Lengkap di AMEX SEO Learn',
          href: '/learn',
        },
      },
    ],
    faqs: [
      {
        q: 'Apakah AEO cocok untuk website bisnis kecil atau UMKM?',
        a: 'Sangat cocok. Website bisnis kecil justru lebih mudah memenangkan pertanyaan spesifik (long-tail) di Featured Snippet dan People Also Ask dibanding bersaing di kata kunci umum.',
      },
      {
        q: 'Berapa panjang ideal jawaban langsung untuk Featured Snippet?',
        a: 'Idealnya 1–2 kalimat padat sekitar 40–55 kata tepat di bawah subjudul berbentuk pertanyaan, lalu dilengkapi bullet atau contoh di paragraf berikutnya.',
      },
      {
        q: 'Apakah AMEX SEO mendukung optimasi SEO, AEO, dan GEO sekaligus?',
        a: 'Ya. Keyword Explorer menyediakan daftar pertanyaan Google, Live Site Audit memeriksa struktur teknis & PageSpeed, sementara halaman Blog & Learn otomatis menggunakan kotak TL;DR dan schema FAQPage JSON-LD.',
      },
    ],
  },
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
