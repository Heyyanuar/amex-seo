export interface LearnChapter {
  number: number;
  slug: string;
  title: string;
  summary: string;
  readTimeMinutes: number;
  status: 'published' | 'coming_soon';
  tldr?: string;
  sections?: {
    id: string;
    heading: string;
    paragraphs: string[];
    bullets?: string[];
    callout?: { title: string; body: string };
  }[];
  practiceCta?: { label: string; href: string };
}

export interface GlossaryItem {
  term: string;
  category: 'Dasar' | 'Teknis' | 'Metrik' | 'AI & GEO';
  definition: string;
}

export const LEARN_CHAPTERS: LearnChapter[] = [
  {
    number: 1,
    slug: 'seo-dan-geo-101',
    title: 'SEO & GEO 101: Fondasi Pencarian Modern',
    summary:
      'Pahami apa itu SEO, apa itu GEO (Generative Engine Optimization), dan bagaimana keduanya bekerja bersama untuk mendatangkan trafik jangka panjang.',
    readTimeMinutes: 5,
    status: 'published',
    tldr: 'SEO membuat halaman Anda muncul di peringkat atas Google, sedangkan GEO memastikan brand Anda dipahami dan dikutip langsung oleh ChatGPT, Perplexity, Gemini, serta Google AI Overviews.',
    sections: [
      {
        id: 'apa-itu-seo',
        heading: 'Apa itu SEO (Search Engine Optimization)?',
        paragraphs: [
          'SEO adalah rangkaian praktik untuk membantu mesin pencari seperti Google memahami isi website Anda dan menampilkannya di posisi teratas saat seseorang mencari topik yang relevan — tanpa membayar iklan per klik.',
          'Berbeda dari iklan berbayar yang langsung berhenti begitu saldo habis, halaman SEO yang dirancang rapi dapat terus membawa pengunjung baru selama berbulan-bulan bahkan bertahun-tahun.',
        ],
      },
      {
        id: 'apa-itu-geo',
        heading: 'Apa itu GEO (Generative Engine Optimization)?',
        paragraphs: [
          'Di tahun 2026, pengguna tidak hanya mengklik 10 link biru di Google. Banyak orang langsung membaca ringkasan jawaban dari Google AI Overviews, ChatGPT, atau Perplexity.',
          'GEO adalah pendekatan mengoptimalkan struktur fakta, schema JSON-LD, keterbukaan crawler AI, dan reputasi brand agar bisnis Anda menjadi sumber yang dipilih dan direkomendasikan oleh mesin jawaban AI.',
        ],
        bullets: [
          'Fokus pada jawaban langsung (ringkasan TL;DR) di bagian awal halaman.',
          'Gunakan subjudul berbentuk pertanyaan yang jelas agar mudah dipetik AI.',
          'Lengkapi website dengan Schema JSON-LD dan file /llms.txt.',
          'Pastikan crawler AI seperti GPTBot, PerplexityBot, dan ClaudeBot tidak terblokir di robots.txt.',
        ],
      },
      {
        id: 'tiga-pilar-utama',
        heading: '3 pilar utama website yang kuat di Google & AI',
        paragraphs: [
          'Jika Anda baru memulai, bayangkan SEO & GEO seperti membangun toko fisik yang nyaman:',
        ],
        bullets: [
          'Pilar Teknis (Pondasi Bangunan) — website cepat di mobile, HTTPS aman, dan mudah di-crawl Google maupun bot AI.',
          'Pilar Konten (Isi & Jawaban) — menjawab pertanyaan asli calon pembeli memakai bahasa mereka sendiri.',
          'Pilar Otoritas (Reputasi) — disebut di artikel lain, video YouTube, atau diskusi sosial media sehingga brand Anda dipercaya.',
        ],
        callout: {
          title: 'Prinsip Sederhana untuk Pemula',
          body: 'Jangan mengejar trik pintas. Fokuslah membuat halaman yang cepat dibuka di HP, menjawab satu masalah dengan jernih, dan mudah diukur performanya.',
        },
      },
      {
        id: 'langkah-pertama',
        heading: 'Langkah pertama hari ini',
        paragraphs: [
          'Setelah memahami konsep dasarnya, cara belajar tercepat adalah langsung memeriksa website Anda sendiri: cek kecepatan mobile, meta title, description, dan kesiapan struktur heading.',
          'Gunakan alat gratis di beranda AMEX SEO untuk melihat skor kesehatan SEO pertama Anda dalam hitungan detik.',
        ],
      },
    ],
    practiceCta: {
      label: 'Praktikkan: Cek Website di Live Site Audit Gratis',
      href: '/#free-tools',
    },
  },
  {
    number: 2,
    slug: 'cara-kerja-google-dan-ai-search',
    title: 'Cara Kerja Google & AI Search: Crawling, Indexing & Citation',
    summary:
      'Bagaimana bot menemukan halaman baru, menyimpannya di indeks, menentukan peringkat, dan memilih sumber kutipan AI.',
    readTimeMinutes: 5,
    status: 'published',
    tldr: 'Agar halaman Anda muncul di Google dan dikutip AI, halaman harus melewati 3 tahap Google (Crawling, Indexing, Ranking) lalu lolos 1 tahap tambahan untuk AI Search yaitu Citation (mudah dibaca dan dipercaya model AI).',
    sections: [
      {
        id: 'crawling-menemukan-halaman',
        heading: '1. Crawling: Bagaimana bot menemukan halaman Anda',
        paragraphs: [
          'Mesin pencari seperti Google mengirim program otomatis bernama crawler (Googlebot) untuk menelusuri web lewat link dan file sitemap.xml. Crawler AI seperti GPTBot, PerplexityBot, dan ClaudeBot bekerja dengan cara yang mirip.',
          'Jika halaman baru Anda tidak terhubung oleh internal link atau file robots.txt memblokir crawler, halaman tersebut tidak akan pernah terbaca.',
        ],
      },
      {
        id: 'indexing-menyimpan-halaman',
        heading: '2. Indexing: Menyimpan dan memahami isi halaman',
        paragraphs: [
          'Setelah berhasil di-crawl, Google menganalisis teks, gambar, heading, canonical tag, dan Schema JSON-LD, lalu menyimpannya di database raksasa bernama Indeks.',
          'Pastikan setiap halaman punya satu tag canonical yang jelas dan tidak terhalang meta tag noindex agar benar-benar masuk ke indeks Google.',
        ],
      },
      {
        id: 'ranking-dan-ai-citation',
        heading: '3. Ranking & AI Citation: Siapa yang dipilih di urutan atas?',
        paragraphs: [
          'Saat seseorang mengetik pertanyaan, Google memilih halaman paling relevan, cepat di mobile, dan tepercaya untuk ditampilkan di peringkat atas (Ranking).',
          'Sementara itu, mesin AI seperti ChatGPT, Perplexity, dan Google AI Overviews melakukan satu langkah ekstra: mereka memecah teks halaman menjadi potongan fakta yang jelas lalu mengutip sumber yang paling ringkas dan akurat (Citation).',
        ],
        bullets: [
          'Rapi secara teknis — tidak ada error 404, 5xx, atau LCP mobile yang terlalu lambat.',
          'Fakta & definisi mudah dikutip — tulis jawaban langsung 1–2 kalimat di awal setiap topik.',
          'Terdaftar di Google Search Console — pastikan sitemap.xml sudah disubmit dan tidak ada isu indexing.',
        ],
        callout: {
          title: 'Fakta Penting',
          body: 'Banyak website sebenarnya tidak buruk isinya — mereka hanya gagal terindeks atau diblokir di robots.txt sehingga Google maupun AI tidak bisa membacanya.',
        },
      },
    ],
    practiceCta: {
      label: 'Cek Status Crawl & robots.txt dengan Live Site Audit',
      href: '/#free-tools',
    },
  },
  {
    number: 3,
    slug: 'riset-keyword-dan-search-intent',
    title: 'Riset Keyword & Search Intent untuk Indonesia & Asia',
    summary:
      'Cara memilih kata kunci berdasarkan volume, tingkat kesulitan (KD), intent pembeli, dan modifier lokal.',
    readTimeMinutes: 6,
    status: 'published',
    tldr: 'Riset keyword yang efektif bukan sekadar mencari volume terbesar, melainkan memilih kata kunci dengan Search Intent yang sesuai produk, tingkat kesulitan (KD) realistis, dan bahasa asli calon pembeli di negara target Anda.',
    sections: [
      {
        id: 'empat-jenis-search-intent',
        heading: '4 jenis Search Intent yang wajib Anda kenal',
        paragraphs: [
          'Sebelum menulis satu kalimat konten pun, tanyakan: "Mengapa seseorang mengetik kata kunci ini?" Google dan mesin AI selalu mencoba mencocokkan jawaban dengan niat utama pencari:',
        ],
        bullets: [
          'Informational (Belajar) — contoh: "apa itu GEO", "cara audit website gratis". Cocok untuk artikel blog & halaman Learn.',
          'Commercial (Membandingkan) — contoh: "tools SEO terbaik Indonesia", "review aplikasi kasir". Cocok untuk halaman perbandingan.',
          'Transactional (Siap Bertindak) — contoh: "harga AMEX SEO Pro", "daftar keyword explorer gratis". Cocok untuk halaman pricing & signup.',
          'Navigational (Mencari Brand) — contoh: "login amexseo", "amexseo.my.id".',
        ],
      },
      {
        id: 'membaca-volume-kd-dan-rating',
        heading: 'Cara membaca Volume, KD, dan Rating Frekuensi',
        paragraphs: [
          'Di AMEX SEO Keyword Explorer, setiap kata kunci dilengkapi estimasi Volume bulanan, Keyword Difficulty (KD 0–100), Organic CTR, serta rating frekuensi (Sangat Sering, Sering, Jarang).',
          'Untuk website baru, jangan langsung mengejar keyword dengan KD 70+. Mulailah dari keyword panjang (long-tail) dengan KD rendah di bawah 35 yang punya niat jelas.',
        ],
        callout: {
          title: 'Aturan Emas untuk Website Baru',
          body: 'Lebih baik menang di peringkat 1 untuk 10 keyword spesifik (KD rendah, intent tinggi) daripada berada di halaman 4 untuk 1 keyword raksasa.',
        },
      },
      {
        id: 'fokus-lokasi-dan-modifier-lokal',
        heading: 'Gunakan lokasi & modifier asli pasar Indonesia/Asia',
        paragraphs: [
          'Selalu atur lokasi negara yang dituju saat riset. Pengguna di Indonesia, Singapura, dan Malaysia sering memakai gabungan kata lokal dan Inggris (code-switching), serta modifier seperti "gratis", "murah", "terbaik", "android", dan "untuk UMKM".',
          'Catat juga bagian pertanyaan (Questions) dari hasil riset — karena setiap pertanyaan adalah kandidat kuat untuk subjudul artikel sekaligus kutipan AI Overviews.',
        ],
      },
    ],
    practiceCta: {
      label: 'Praktikkan: Riset di Keyword Explorer Gratis',
      href: '/#free-tools',
    },
  },
  {
    number: 4,
    slug: 'on-page-seo-dan-struktur-konten',
    title: 'On-Page SEO & Struktur Konten yang Disukai Pembaca',
    summary:
      'Panduan menulis Title Tag, Meta Description, H1–H3, internal linking, dan kotak TL;DR yang rapi.',
    readTimeMinutes: 6,
    status: 'published',
    tldr: 'On-Page SEO terbaik tidak berarti menjejali kata kunci berulang-ulang, melainkan merapikan Title Tag (40–60 karakter), Meta Description (120–155 karakter), satu H1 yang jelas, subjudul H2–H3 terstruktur, internal link relevan, dan ringkasan cepat agar enak dibaca manusia maupun AI.',
    sections: [
      {
        id: 'title-dan-meta-description',
        heading: '1. Title Tag & Meta Description: Etalase Anda di Google',
        paragraphs: [
          'Judul halaman (Title Tag) dan Meta Description adalah hal pertama yang dilihat calon pengunjung di halaman hasil pencarian Google. Judul yang jelas dan memuat kata kunci di bagian depan meningkatkan kemungkinan diklik (CTR).',
        ],
        bullets: [
          'Title Tag idealnya 40–60 karakter agar tidak terpotong di layar smartphone.',
          'Meta Description idealnya 120–155 karakter dengan manfaat jelas dan ajakan bertindak (CTA).',
          'Pastikan setiap halaman punya Title dan Meta Description yang unik — jangan sama semua.',
        ],
      },
      {
        id: 'hierarki-heading-dan-tldr',
        heading: '2. Gunakan H1–H3 rapi & kotak Ringkasan Cepat (TL;DR)',
        paragraphs: [
          'Pembaca di HP jarang membaca paragraf panjang. Pecah konten menjadi subjudul yang jelas (H2/H3), paragraf pendek 2–3 kalimat, dan poin-poin ringkas.',
          'Menaruh kotak TL;DR di bagian awal juga membantu Google Featured Snippet dan model AI (ChatGPT, Perplexity, Gemini) langsung mengambil inti jawaban halaman Anda.',
        ],
      },
      {
        id: 'internal-link-dan-alt-text',
        heading: '3. Internal linking, alt text gambar & visual pendukung',
        paragraphs: [
          'Hubungkan artikel blog Anda ke halaman panduan atau fitur produk yang relevan menggunakan teks link (anchor text) yang deskriptif. Ini membantu pembaca menjelajahi website sekaligus memudahkan Google memahami topik utama situs Anda.',
          'Setiap gambar juga wajib memakai atribut alt yang menggambarkan isi visual secara singkat dan jujur.',
        ],
        callout: {
          title: 'Checklist On-Page Sebelum Publish',
          body: 'Satu H1 per halaman, URL pendek & bersih, alt text terisi, minimal 2 internal link relevan, dan skor keterbacaan nyaman di layar mobile.',
        },
      },
    ],
    practiceCta: {
      label: 'Cek Title, Meta & H1 Halaman Anda di Live Site Audit',
      href: '/#free-tools',
    },
  },
  {
    number: 5,
    slug: 'technical-seo-dan-core-web-vitals',
    title: 'Technical SEO, Core Web Vitals & llms.txt',
    summary:
      'Memahami LCP, CLS, INP, tag canonical, robots.txt, sitemap.xml, dan cara menjaga website tetap ringan.',
    readTimeMinutes: 7,
    status: 'published',
    tldr: 'Technical SEO memastikan website Anda cepat di mobile (LCP < 2,5 detik, CLS < 0,1, INP < 200ms), bebas duplikat lewat canonical tag, serta mudah ditemukan Google & AI melalui robots.txt, sitemap.xml, dan /llms.txt.',
    sections: [
      {
        id: 'tiga-metrik-core-web-vitals',
        heading: '1. Memahami 3 metrik Core Web Vitals Google',
        paragraphs: [
          'Core Web Vitals mengukur seberapa nyaman sebuah halaman saat benar-benar dibuka pengguna di perangkat mobile maupun desktop:',
        ],
        bullets: [
          'LCP (Largest Contentful Paint) — kecepatan elemen terbesar muncul di layar. Target baik: di bawah 2,5 detik.',
          'CLS (Cumulative Layout Shift) — kestabilan tata letak agar tombol/teks tidak bergeser tiba-tiba. Target baik: di bawah 0,1.',
          'INP (Interaction to Next Paint) — kecepatan respon saat pengguna mengklik tombol atau menu. Target baik: di bawah 200 milidetik.',
        ],
      },
      {
        id: 'file-wajib-teknis',
        heading: '2. File wajib di root domain: robots.txt, sitemap.xml & llms.txt',
        paragraphs: [
          'Tiga file teks ringan ini bertindak seperti peta panduan bagi crawler Google maupun mesin AI:',
        ],
        bullets: [
          'robots.txt — mengatur crawler mana yang diizinkan membaca halaman Anda (pastikan GPTBot, PerplexityBot, ClaudeBot, dan Google-Extended diizinkan jika ingin dikutip AI).',
          'sitemap.xml — daftar seluruh URL penting website Anda agar halaman baru cepat terindeks Google.',
          'llms.txt — ringkasan bersih berisi profil produk, fitur, dan link penting agar model AI memahami website Anda secara akurat.',
        ],
      },
      {
        id: 'https-canonical-dan-kecepatan',
        heading: '3. HTTPS, tag canonical & optimasi gambar',
        paragraphs: [
          'Gunakan HTTPS di seluruh halaman, pasang tag canonical pada setiap URL utama agar halaman berparameter (seperti ?utm_source=...) tidak dianggap duplikat, dan kompres gambar agar cepat dibuka di jaringan seluler Asia.',
        ],
        callout: {
          title: 'Tips Cepat Audit Teknis',
          body: 'Jalankan Live Site Audit di AMEX SEO setiap selesai merilis halaman baru untuk mendeteksi masalah meta, canonical, heading, dan skor PageSpeed asli secara instan.',
        },
      },
    ],
    practiceCta: {
      label: 'Uji Core Web Vitals Website Anda Sekarang',
      href: '/#free-tools',
    },
  },
  {
    number: 6,
    slug: 'mengukur-performa-seo-dan-atribusi',
    title: 'Mengukur Hasil SEO, Traffic AI & Sosial Media',
    summary:
      'Cara membaca Google Search Console, Web Analytics bebas cookie, dan atribusi UTM dari TikTok/IG/Threads/YouTube/FB.',
    readTimeMinutes: 5,
    status: 'published',
    tldr: 'Optimasi SEO & GEO baru benar-benar terasa nilainya saat Anda mengukur 3 hal: performa klik organik di Google Search Console, trafik & konversi lewat Web Analytics cookie-free, serta atribusi AI Search & sosial media.',
    sections: [
      {
        id: 'google-search-console',
        heading: '1. Google Search Console: Sumber kebenaran performa Google',
        paragraphs: [
          'Hubungkan domain Anda ke Google Search Console untuk melihat data asli dari Google: berapa kali halaman tampil (Impressions), diklik (Clicks), CTR, posisi rata-rata, dan kata kunci apa yang membawa pengunjung.',
          'Di AMEX SEO, data GSC otomatis terintegrasi ke Dashboard dan Rank Tracker sehingga Anda tidak perlu bolak-balik tab.',
        ],
      },
      {
        id: 'cookie-free-dan-ai-social-referral',
        heading: '2. Melacak trafik AI Search & 5 platform sosial media',
        paragraphs: [
          'Pasang 1 baris script cookie-free AMEX SEO di dalam <head> website Anda. Tanpa banner cookie yang mengganggu, sistem langsung mencatat:',
        ],
        bullets: [
          'AI Search Referrals — pengunjung dari ChatGPT, Perplexity, Gemini, Claude, dan Copilot.',
          'Social Referrals — pengunjung dari Threads, Instagram, TikTok, YouTube, dan Facebook (termasuk parameter ?utm_source=...).',
          'Custom Event & Konversi — catat aksi penting seperti klik daftar atau tombol WhatsApp memakai window.amexSeo?.track("klik_daftar").',
        ],
      },
      {
        id: 'evaluasi-rutin-dan-penutup',
        heading: '3. Rutinitas evaluasi bulanan yang sederhana',
        paragraphs: [
          'Luangkan 15 menit setiap minggu atau awal bulan: periksa halaman mana yang naik peringkat, perbaiki isu kritis di Live Site Audit, dan tambahkan konten untuk pertanyaan baru yang muncul di keyword explorer.',
        ],
        callout: {
          title: 'Selamat! Kurikulum 6 Bab Selesai',
          body: 'Anda kini memahami seluruh fondasi SEO & GEO modern — dari riset keyword lokal, struktur On-Page, Technical SEO, hingga pelacakan atribusi AI dan sosial media.',
        },
      },
    ],
    practiceCta: {
      label: 'Mulai Pantau Website Anda di Dashboard AMEX SEO',
      href: '/login',
    },
  },
];

export const SEO_GLOSSARY: GlossaryItem[] = [
  {
    term: 'SEO (Search Engine Optimization)',
    category: 'Dasar',
    definition:
      'Proses mengoptimalkan website agar tampil lebih tinggi di hasil pencarian organik Google dan mesin pencari lain.',
  },
  {
    term: 'GEO (Generative Engine Optimization)',
    category: 'AI & GEO',
    definition:
      'Optimasi konten, struktur data, dan reputasi brand agar dikutip dalam jawaban ChatGPT, Perplexity, Gemini, dan Google AI Overviews.',
  },
  {
    term: 'SERP',
    category: 'Dasar',
    definition:
      'Search Engine Results Page — halaman hasil pencarian yang muncul setelah pengguna mengetik query di Google.',
  },
  {
    term: 'Search Intent',
    category: 'Dasar',
    definition:
      'Tujuan utama pengguna di balik suatu kata kunci: Informational (belajar), Commercial (membandingkan), Transactional (membeli), atau Navigational.',
  },
  {
    term: 'Keyword Difficulty (KD)',
    category: 'Metrik',
    definition:
      'Skor estimasi (0–100) yang menunjukkan seberapa sulit sebuah kata kunci masuk ke 10 besar hasil pencarian Google.',
  },
  {
    term: 'Organic CTR',
    category: 'Metrik',
    definition:
      'Persentase pengguna yang mengklik link organik Anda dibandingkan total tayangan (impressions) di hasil pencarian.',
  },
  {
    term: 'Core Web Vitals',
    category: 'Teknis',
    definition:
      'Tiga metrik pengalaman halaman resmi dari Google: LCP (kecepatan muat), CLS (stabilitas tata letak), dan INP (responsivitas interaksi).',
  },
  {
    term: 'LCP (Largest Contentful Paint)',
    category: 'Metrik',
    definition:
      'Waktu yang dibutuhkan hingga elemen visual terbesar di halaman selesai dimuat. Skor baik: di bawah 2,5 detik.',
  },
  {
    term: 'CLS (Cumulative Layout Shift)',
    category: 'Metrik',
    definition:
      'Ukuran seberapa sering elemen halaman bergeser tiba-tiba saat dimuat. Skor baik: di bawah 0,1.',
  },
  {
    term: 'INP (Interaction to Next Paint)',
    category: 'Metrik',
    definition:
      'Kecepatan halaman merespons klik atau ketukan pengguna. Skor baik: di bawah 200 milidetik.',
  },
  {
    term: 'Canonical Tag',
    category: 'Teknis',
    definition:
      'Tag HTML <link rel="canonical"> yang memberi tahu Google URL versi utama agar halaman berparameter tidak dianggap duplikat.',
  },
  {
    term: 'JSON-LD (Schema Markup)',
    category: 'AI & GEO',
    definition:
      'Data terstruktur berformat JSON yang membantu Google dan AI memahami entitas bisnis, artikel, harga, dan FAQ Anda.',
  },
  {
    term: 'robots.txt',
    category: 'Teknis',
    definition:
      'File di root domain yang mengatur crawler mana saja (Googlebot, GPTBot, PerplexityBot, dll.) yang diizinkan membaca halaman Anda.',
  },
  {
    term: 'llms.txt',
    category: 'AI & GEO',
    definition:
      'File ringkasan teks terstruktur di root domain yang memudahkan model AI memahami produk, dokumentasi, dan URL penting website Anda.',
  },
];

export function getLearnChapter(slug: string): LearnChapter | undefined {
  return LEARN_CHAPTERS.find((c) => c.slug === slug);
}
