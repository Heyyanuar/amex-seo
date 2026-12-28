import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen py-12 px-4 sm:px-6">
      <div className="max-w-[780px] mx-auto flex flex-col gap-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline w-fit"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Beranda
        </Link>

        <div className="bento-card p-7 sm:p-10 flex flex-col gap-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0071e3]">
            <Sparkles className="w-4 h-4" />
            AMEX SEO • PT KASIO KARYA BANGSA
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">Kebijakan Privasi</h1>
          <p className="text-xs text-[var(--text-tertiary)]">Terakhir diperbarui: 28 Desember 2026</p>

          <div className="flex flex-col gap-4 text-sm text-[var(--text-secondary)] leading-relaxed">
            <p>
              <strong>AMEX SEO</strong> merupakan produk digital yang dioperasikan oleh{' '}
              <strong>PT KASIO KARYA BANGSA</strong>. Kami menghormati privasi setiap pengunjung dan
              pelanggan kami.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              1. Data yang Kami Kumpulkan
            </h2>
            <p>
              Saat Anda mendaftar atau masuk menggunakan Firebase Authentication (Email/Password atau
              Google), kami menyimpan nama tampilan, alamat email, dan UID akun untuk mengidentifikasi
              paket layanan Anda.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              2. Web Analytics Bebas Cookie
            </h2>
            <p>
              Script analitik <code>analytics.js</code> AMEX SEO tidak menggunakan cookie pelacakan
              lintas situs dan tidak menyimpan alamat IP mentah pengunjung.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              3. Pembayaran
            </h2>
            <p>
              Seluruh pembayaran langganan diproses secara aman melalui <strong>Midtrans</strong> atas
              nama <strong>PT KASIO KARYA BANGSA</strong>. Kami tidak pernah menyimpan detail kartu
              kredit atau kredensial rekening bank Anda.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              4. Kontak
            </h2>
            <p>
              Pertanyaan terkait privasi dapat dikirimkan ke email resmi kami:{' '}
              <a href="mailto:yanuarganipratamax@gmail.com" className="text-[var(--accent-text)] underline">
                yanuarganipratamax@gmail.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
