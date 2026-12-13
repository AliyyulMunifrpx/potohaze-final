import Link from "next/link.js";
import LegalPage, {
  Bagian,
  Daftar,
  Email,
  Pendiri,
  Alamat,
} from "../../../components/home/legal/legal-page.jsx";

export const metadata = {
  title: "Syarat dan Ketentuan | potomanager",
  description: "Syarat penggunaan layanan potomanager.",
};

// isi dan cek nilai-nilai ini sebelum tayang
const DIPERBARUI = "13 Desember 2026";
const RUTE_REFUND = "/payment-policy";

export default function TermsAndConditions() {
  return (
    <LegalPage
      judul="Syarat dan Ketentuan"
      diperbarui={DIPERBARUI}
      pengantar={
        <>
          Syarat dan Ketentuan ini mengatur penggunaan potomanager.com
          (“potomanager”, “layanan”) yang dioperasikan oleh <Pendiri />{" "}
          (“kami”). Dengan mendaftar atau menggunakan layanan, kamu menyatakan
          sudah membaca dan menyetujui syarat ini.
        </>
      }
    >
      <Bagian judul="1. Tentang layanan">
        <p>
          potomanager adalah aplikasi web untuk membantu fotografer mengelola
          pekerjaannya: data klien, booking, paket dan harga, pembayaran klien,
          biaya tambahan, checklist dan alur kerja, tautan seleksi foto,
          template pesan, serta halaman profil usaha (compro). Kami tidak
          menyimpan file foto hasil sesi. Yang tersimpan hanya data kerja dan
          tautan yang kamu masukkan sendiri.
        </p>
      </Bagian>

      <Bagian judul="2. Akun">
        <Daftar>
          <li>
            Kamu harus berusia minimal 18 tahun atau cakap hukum menurut hukum
            Indonesia.
          </li>
          <li>
            Data yang kamu berikan saat mendaftar harus benar dan dijaga tetap
            terbaru.
          </li>
          <li>
            Kamu bertanggung jawab menjaga kerahasiaan akun dan semua aktivitas
            yang terjadi di dalamnya.
          </li>
          <li>
            Satu akun digunakan oleh satu pengguna, dan satu akun memiliki satu
            halaman profil usaha (compro).
          </li>
        </Daftar>
      </Bagian>

      <Bagian judul="3. Paket dan batas penggunaan">
        <p>
          Kami menyediakan paket Free, Pro bulanan, dan Pro tahunan. Fitur serta
          batas tiap paket (misalnya jumlah booking, jenis layanan, klien, dan
          template) mengikuti yang tertera di halaman harga. Kami dapat mengubah
          fitur, batas, atau harga dengan pemberitahuan di website. Perubahan
          harga tidak berlaku untuk periode yang sudah kamu bayar.
        </p>
      </Bagian>

      <Bagian judul="4. Masa percobaan">
        <p>
          Bila tersedia, masa percobaan (trial) berlaku selama 7 hari dan hanya
          satu kali untuk setiap pengguna. Setelah masa percobaan berakhir, akun
          mengikuti batas paket yang aktif. Data kamu tidak dihapus hanya karena
          masa percobaan berakhir.
        </p>
      </Bagian>

      <Bagian judul="5. Pembayaran dan masa langganan">
        <Daftar>
          <li>
            Pembayaran dilakukan dalam Rupiah melalui Midtrans sebagai penyedia
            payment gateway.
          </li>
          <li>
            Paket Pro bulanan berlaku 30 hari dan Pro tahunan berlaku 365 hari,
            dihitung sejak pembayaran berhasil.
          </li>
          <li>
            Langganan tidak diperpanjang otomatis. Kamu membayar kembali bila
            ingin melanjutkan.
          </li>
          <li>
            Dengan membayar, kamu menyetujui{" "}
            <Link
              href={RUTE_REFUND}
              className="text-accent underline underline-offset-4"
            >
              Kebijakan Pembayaran dan Pengembalian Dana
            </Link>
            .
          </li>
        </Daftar>
      </Bagian>

      <Bagian judul="6. Penggunaan yang diizinkan">
        <p>Kamu setuju tidak akan:</p>
        <Daftar>
          <li>
            menggunakan layanan untuk kegiatan yang melanggar hukum atau
            merugikan pihak lain;
          </li>
          <li>memasukkan data orang lain tanpa dasar yang sah;</li>
          <li>mencoba mengakses akun, data, atau sistem milik orang lain;</li>
          <li>mengganggu, membebani, atau merusak layanan;</li>
          <li>menjual ulang atau membagikan akses akunmu kepada pihak lain.</li>
        </Daftar>
      </Bagian>

      <Bagian judul="7. Data klien milik kamu">
        <p>
          Data klien dan booking yang kamu masukkan tetap menjadi tanggung
          jawabmu. Kamu wajib memastikan sudah mendapat izin dari klienmu untuk
          menyimpan dan mengolah datanya, serta menggunakannya sesuai hukum yang
          berlaku. Kami hanya memproses data tersebut untuk menjalankan layanan
          bagimu.
        </p>
      </Bagian>

      <Bagian judul="8. Konten dan halaman profil">
        <p>
          Foto, logo, teks, dan konten lain yang kamu unggah tetap milikmu. Kamu
          memberi kami izin terbatas untuk menyimpan dan menampilkannya hanya
          sebatas yang dibutuhkan untuk menjalankan layanan, termasuk
          menayangkan halaman profil usahamu. Kamu bertanggung jawab atas isi
          yang kamu tayangkan dan menjamin kamu berhak menggunakannya. Kami
          dapat menurunkan konten yang melanggar hukum atau syarat ini.
        </p>
      </Bagian>

      <Bagian judul="9. Ketersediaan layanan">
        <p>
          Kami berusaha menjaga layanan tetap berjalan baik, tetapi tidak dapat
          menjamin layanan selalu bebas gangguan atau error. Kami dapat
          melakukan pemeliharaan atau pembaruan sewaktu-waktu. Simpan salinan
          data penting milikmu secara berkala. Tanggung jawab kami dibatasi
          sejauh diizinkan hukum dan tidak menghilangkan hak-hakmu sebagai
          konsumen menurut peraturan yang berlaku.
        </p>
      </Bagian>

      <Bagian judul="10. Penangguhan dan penghentian">
        <p>
          Kamu dapat berhenti menggunakan layanan kapan saja. Kami dapat
          menangguhkan atau menutup akun yang melanggar syarat ini setelah
          pemberitahuan yang wajar, kecuali pelanggarannya serius atau mendesak.
        </p>
      </Bagian>

      <Bagian judul="11. Perubahan syarat">
        <p>
          Kami dapat memperbarui syarat ini. Tanggal pembaruan terbaru tercantum
          di bagian atas dokumen. Dengan tetap menggunakan layanan setelah
          pembaruan, kamu dianggap menyetujui syarat yang baru.
        </p>
      </Bagian>

      <Bagian judul="12. Hukum yang berlaku dan penyelesaian sengketa">
        <p>
          Syarat ini tunduk pada hukum Republik Indonesia. Bila ada
          perselisihan, kita selesaikan dulu secara musyawarah. Jika tidak
          tercapai, penyelesaian dilakukan melalui pengadilan yang berwenang di{" "}
          {<Alamat />}.
        </p>
      </Bagian>

      <Bagian judul="13. Kontak">
        <p>
          Pertanyaan tentang syarat ini dapat dikirim ke <Email />.
        </p>
      </Bagian>
    </LegalPage>
  );
}
