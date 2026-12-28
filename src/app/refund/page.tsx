import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function RefundPage() {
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
          <h1 className="text-3xl font-semibold tracking-tight">Kebijakan Refund & Pembatalan</h1>
          <p className="text-xs text-[var(--text-tertiary)]">Terakhir diperbarui: 28 Desember 2026</p>

          <div className="flex flex-col gap-4 text-sm text-[var(--text-secondary)] leading-relaxed">
            <p>
              Seluruh transaksi berlangganan <strong>AMEX SEO</strong> diproses oleh{' '}
              <strong>PT KASIO KARYA BANGSA</strong> melalui Midtrans.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              1. Pembatalan Langganan
            </h2>
            <p>
              Anda dapat berhenti memperpanjang paket kapan saja sebelum siklus tagihan berikutnya.
              Akses fitur tetap aktif hingga akhir periode yang sudah dibayar.
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              2. Pengajuan Refund
            </h2>
            <p>
              Refund dapat diajukan maksimal <strong>7 hari</strong> setelah pembayaran apabila terjadi
              kendala teknis yang membuat layanan tidak dapat digunakan dan tidak terselesaikan oleh
              tim kami, atau apabila terjadi pembayaran ganda (double charge).
            </p>
            <h2 className="text-base font-semibold text-[var(--text-primary)] mt-2">
              3. Cara Pengajuan
            </h2>
            <p>
              Kirimkan <strong>Order ID</strong> (contoh <code>AMEX-PRO-...</code>) dan email akun ke{' '}
              <a href="mailto:yanuarganipratamax@gmail.com" className="text-[var(--accent-text)] underline">
                yanuarganipratamax@gmail.com
              </a>
              . Proses verifikasi dan pengembalian dana memakan waktu 3–7 hari kerja.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
