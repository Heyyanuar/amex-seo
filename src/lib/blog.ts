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
];

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
