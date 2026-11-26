// 1. Daftar siswa dalam bentuk Array of Objects (pengganti sementara tabel `siswa` di MySQL)
window.SIABSEN_STUDENTS = [
  {
    nis: "2025020001",
    nama: "A.TEGAR MARALA",
    jk: "L",
    kelas: "X OTOMOTIF",
    jurusan: "Teknik Otomotif",
    wali: "SITI HAJAR HERMAN, S.Pd"
  },
  {
    nis: "2024020001",
    nama: "ADLY FAIRUS",
    jk: "L",
    kelas: "XI TSM",
    jurusan: "Teknik Sepeda Motor",
    wali: "NUR APNI, S.Pd.I"
  },
  {
    nis: "2024020003",
    nama: "ADRIAN REVI ADILAH",
    jk: "L",
    kelas: "XI TKR",
    jurusan: "Teknik Kendaraan Ringan",
    wali: "MUH. IKRAM, S.Pd"
  },
  {
    nis: "2023020036",
    nama: "A. MUH. RIZKY",
    jk: "L",
    kelas: "XII TSM",
    jurusan: "Teknik Sepeda Motor",
    wali: "YUSRIANAH THAMRIN, S.Pd., M.Pd"
  },
  {
    nis: "2023020035",
    nama: "A. FIKRA ANSAR",
    jk: "L",
    kelas: "XII TKR",
    jurusan: "Teknik Kendaraan Ringan",
    wali: "MUHAMMAD AKHYAR, S.Pd"
  }
];

// 2. Indeks pencarian cepat berdasarkan NIS
// Gunanya: nanti waktu webcam baca "2025020001", cukup panggil SIABSEN_BY_NIS["2025020001"]
// langsung ketemu nama & kelasnya tanpa perlu mencari satu per satu.
window.SIABSEN_BY_NIS = {};
window.SIABSEN_STUDENTS.forEach(function (siswa) {
  window.SIABSEN_BY_NIS[siswa.nis] = siswa;
});