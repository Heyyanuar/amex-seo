import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function TermsPage() {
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
          <h1 className="text-3xl font-semibold tracking-tight">Syarat & Ketentuan</h1>
          <p className="text-xs text-[var(--text-tertiary)]">Terakhir diperbarui: 28 Desember 2026</p>

          <div className="flex flex-col gap-4 text-sm text-[var(--text-secondary)] leading-relaxed">
            <p>
              Dengan mengakses atau menggunakan <strong>AMEX SEO</strong> (produk digital di bawah
              naungan <strong>PT KASIO KARYA BANGSA</strong>), Anda menyetujui syarat dan ketentuan
              berikut.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              1. Penggunaan Layanan
            </h2>
            <p>
              AMEX SEO menyediakan layanan riset kata kunci, Live Site Audit berbasis Google PageSpeed
              Insights, Web Analytics cookie-free, Rank Tracker, dan Public API. Pengguna dilarang
              menyalahgunakan endpoint untuk scraping berlebihan atau aktivitas ilegal.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              2. Paket & Pembayaran
            </h2>
            <p>
              Paket berlangganan terdiri dari <strong>Free</strong>, <strong>Pro</strong> (Rp99.000/bln),
              dan <strong>Agency</strong> (Rp399.000/bln). Pembayaran diproses melalui Midtrans atas
              nama <strong>PT KASIO KARYA BANGSA</strong>.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              3. Perubahan Layanan
            </h2>
            <p>
              Kami berhak memperbarui fitur, kuota, dan harga layanan dengan pemberitahuan yang wajar
              kepada pengguna aktif.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
