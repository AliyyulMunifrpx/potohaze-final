import LegalPage, {
  Bagian,
  Daftar,
  Email,
} from "../../../components/home/legal/legal-page.jsx";

export const metadata = {
  title: "Kebijakan Privasi | potomanager",
  description:
    "Data apa yang dikumpulkan potomanager, untuk apa, dan hak kamu.",
};

// cek lagi dua nilai ini sebelum tayang
const DIPERBARUI = "21 Desember 2026";
const HARI_HAPUS = 30;

export default function PrivacyPolicy() {
  return (
    <LegalPage
      judul="Kebijakan Privasi"
      diperbarui={DIPERBARUI}
      pengantar="Kebijakan ini menjelaskan data apa yang dikumpulkan potomanager.com, untuk apa digunakan, dan hak yang kamu miliki."
    >
      <Bagian judul="1. Data yang kami kumpulkan">
        <p>
          <strong>Data akun.</strong> Nama, email, nama usaha, foto profil, zona
          waktu, waktu login terakhir, dan pengenal akun dari sistem
          autentikasi.
        </p>
        <p>
          <strong>Data usaha.</strong> Akun media sosial, nomor WhatsApp,
          alamat, tautan Google Maps/Business, logo, dan rekening bank atau
          e-wallet yang kamu simpan untuk ditampilkan kepada klien.
        </p>
        <p>
          <strong>Data klien dan pekerjaan yang kamu masukkan.</strong> Nama,
          WhatsApp, email, Instagram, alamat, asal klien, instansi, dan catatan
          tentang klienmu. Juga data booking: paket, harga, jadwal, lokasi, nama
          fotografer dan editor, catatan, pembayaran, biaya tambahan, modal,
          checklist, tautan Google Drive untuk seleksi foto, dan foto yang
          dipilih klien.
        </p>
        <p>
          <strong>Konten profil usaha (compro).</strong> Teks dan gambar yang
          kamu unggah untuk halaman profil usahamu.
        </p>
        <p>
          <strong>Data pembayaran langganan.</strong> Nomor pesanan, paket,
          nominal, metode pembayaran, status, dan ID transaksi dari Fintar.
        </p>
        <p>
          <strong>Data teknis dasar.</strong> Informasi yang dibutuhkan agar
          layanan aman dan berjalan, seperti perangkat, browser, dan alamat IP.
        </p>
        <p>
          <strong>Yang tidak kami simpan.</strong> File foto hasil sesi (hanya
          tautan yang kamu masukkan) serta detail rekening atau e-wallet yang
          kamu pakai untuk membayar. Itu diproses langsung oleh Fintar dan bank
          atau penyedia pembayaranmu.
        </p>
      </Bagian>

      <Bagian judul="2. Untuk apa data digunakan">
        <Daftar>
          <li>Membuat dan mengelola akunmu serta menjalankan fitur layanan.</li>
          <li>Memproses pembayaran langganan dan mengaktifkan paket.</li>
          <li>
            Menghubungimu soal layanan, pembayaran, atau perubahan penting.
          </li>
          <li>
            Menjaga keamanan, mencegah penyalahgunaan, dan memperbaiki layanan.
          </li>
          <li>Memenuhi kewajiban hukum.</li>
        </Daftar>
        <p>
          <strong>Kami tidak menjual datamu.</strong>
        </p>
      </Bagian>

      <Bagian judul="3. Peran kami atas data klienmu">
        <p>
          Untuk data klien dan booking yang kamu masukkan, kamulah yang
          menentukan tujuan penggunaannya. Kami memprosesnya atas namamu hanya
          untuk menjalankan layanan. Pastikan kamu punya dasar yang sah dan izin
          dari klienmu.
        </p>
      </Bagian>

      <Bagian judul="4. Dengan siapa data dibagikan">
        <Daftar>
          <li>
            Supabase untuk autentikasi dan penyimpanan berkas (avatar, logo,
            gambar profil).
          </li>
          <li>
            Fintar untuk memproses pembayaran langganan (kami juga menanyakan
            status pembayaranmu ke Fintar untuk memastikan paketmu aktif).
          </li>{" "}
          <li>Penyedia hosting dan infrastruktur yang menjalankan layanan.</li>
          <li>
            Google Drive, hanya bila kamu menautkan folder untuk seleksi foto.
            Isi folder tetap berada di akun Google milikmu.
          </li>
          <li>Pihak berwenang, bila diwajibkan oleh hukum.</li>
        </Daftar>
      </Bagian>

      <Bagian judul="5. Halaman publik">
        <p>
          Beberapa bagian bisa diakses lewat tautan, yaitu halaman profil usaha
          (compro) dan tautan pelacakan progres untuk klien. Hanya orang yang
          memiliki tautannya yang dapat membuka tautan pelacakan, dan kamu yang
          mengaktifkannya. Jangan membagikan tautan itu ke pihak yang tidak
          berkepentingan.
        </p>
      </Bagian>

      <Bagian judul="6. Penyimpanan dan keamanan">
        <p>
          Data disimpan selama akunmu aktif. Kami menerapkan langkah keamanan
          yang wajar untuk melindungi data, tetapi tidak ada sistem yang
          sepenuhnya bebas risiko. Setelah akun dihapus atau kamu meminta
          penghapusan, data dihapus dalam {HARI_HAPUS} hari, kecuali yang wajib
          kami simpan menurut hukum, misalnya catatan transaksi pembayaran.
        </p>
      </Bagian>

      <Bagian judul="7. Hakmu">
        <p>
          Sesuai peraturan yang berlaku di Indonesia, termasuk Undang-Undang
          Pelindungan Data Pribadi, kamu dapat meminta akses, perbaikan, atau
          penghapusan datamu, serta menarik persetujuan. Kirim permintaan ke{" "}
          <Email />. Kami akan menanggapi dalam waktu yang wajar.
        </p>
      </Bagian>

      <Bagian judul="8. Cookie dan penyimpanan lokal">
        <p>
          Kami memakai cookie atau penyimpanan lokal yang diperlukan untuk
          menjaga kamu tetap login dan mengingat preferensi seperti tema
          tampilan.
        </p>
      </Bagian>

      <Bagian judul="9. Anak di bawah umur">
        <p>Layanan ini tidak ditujukan untuk anak di bawah 18 tahun.</p>
      </Bagian>

      <Bagian judul="10. Perubahan kebijakan">
        <p>
          Bila kebijakan ini diperbarui, tanggalnya di bagian atas akan berubah.
          Untuk perubahan penting, kami akan memberi tahu lewat website atau
          email.
        </p>
      </Bagian>

      <Bagian judul="11. Kontak">
        <p>
          Pertanyaan soal privasi: <Email />.
        </p>
      </Bagian>
    </LegalPage>
  );
}
