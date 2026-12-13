import LegalPage, {
  Bagian,
  Daftar,
  Email,
  Pendiri,
  Alamat,
} from "../../../components/home/legal/legal-page.jsx";

export const metadata = {
  title: "Kebijakan Pembayaran dan Pengembalian Dana | potomanager",
  description:
    "Ketentuan pembayaran langganan potomanager dan pengembalian dana.",
};

// cek lagi nilai-nilai ini sebelum tayang
const DIPERBARUI = "13 Desember 2026";
const BATAS_PENGAJUAN = 14; // hari sejak pembayaran
const LAMA_PERIKSA = 7; // hari kerja

export default function RefundPolicy() {
  return (
    <LegalPage
      judul="Kebijakan Pembayaran dan Pengembalian Dana"
      diperbarui={DIPERBARUI}
      fan2
    >
      <Bagian judul="1. Prinsip umum">
        <p>
          Langganan potomanager dibayar untuk satu periode (30 hari untuk Pro
          bulanan, 365 hari untuk Pro tahunan). Setelah pembayaran berhasil dan
          paket aktif, pembayaran bersifat final untuk periode tersebut.
        </p>
      </Bagian>

      <Bagian judul="2. Kapan dana dikembalikan">
        <p>Kami mengembalikan dana dalam dua kondisi:</p>
        <ol className="list-decimal pl-5 flex flex-col gap-2 marker:text-accent">
          <li>
            <strong>Pembayaran ganda.</strong> Kamu membayar lebih dari sekali
            untuk pesanan atau periode yang sama. Yang dikembalikan adalah
            kelebihan pembayarannya.
          </li>
          <li>
            <strong>Kesalahan sistem.</strong> Misalnya pembayaranmu berhasil
            tetapi paket Pro tidak aktif dan tidak dapat kami aktifkan dalam
            waktu wajar, atau nominal yang ditagih berbeda dari harga yang
            tertera di halaman harga.
          </li>
        </ol>
      </Bagian>

      <Bagian judul="3. Kapan dana tidak dikembalikan">
        <p>Pengembalian dana tidak diberikan bila kamu:</p>
        <Daftar>
          <li>
            berhenti berlangganan atau tidak lagi memakai layanan saat masa Pro
            masih berjalan;
          </li>
          <li>tidak menggunakan fitur yang sudah dibayar;</li>
          <li>salah memilih paket;</li>
          <li>
            tidak memperpanjang langganan (tidak ada tagihan otomatis, jadi
            tidak ada yang perlu dibatalkan).
          </li>
        </Daftar>
        <p>
          Bila kamu berhenti di tengah periode, paket Pro tetap aktif sampai
          masa berlakunya habis. Setelah itu akunmu mengikuti batas paket Free
          dan datamu tetap tersimpan.
        </p>
      </Bagian>

      <Bagian judul="4. Cara mengajukan pengembalian dana">
        <p>
          Kirim email ke <Email /> dalam waktu {BATAS_PENGAJUAN} hari sejak
          pembayaran, dengan menyertakan:
        </p>
        <Daftar>
          <li>email akun potomanager;</li>
          <li>nomor pesanan atau ID transaksi;</li>
          <li>bukti pembayaran;</li>
          <li>penjelasan singkat (pembayaran ganda atau kesalahan sistem).</li>
        </Daftar>
        <p>
          Kami memeriksa pengajuan dalam {LAMA_PERIKSA} hari kerja. Bila
          disetujui, dana dikembalikan ke metode pembayaran yang kamu gunakan.
          Lama dana masuk bergantung pada bank atau penyedia pembayaran yang
          kamu pakai.
        </p>
      </Bagian>

      <Bagian judul="5. Coba dulu sebelum berlangganan">
        <p>
          Kamu bisa memakai paket Free, dan masa percobaan bila tersedia, untuk
          menilai apakah layanan cocok sebelum membayar.
        </p>
      </Bagian>

      <Bagian judul="6. Kontak">
        <p>
          Pertanyaan soal pembayaran: <Email />.
        </p>
      </Bagian>
    </LegalPage>
  );
}
