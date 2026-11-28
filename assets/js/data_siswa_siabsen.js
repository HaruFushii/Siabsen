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

// ============================================================================
// DATA PROFIL GURU & WALI KELAS (Pengganti sementara tabel `guru` di MySQL)
// Setiap guru sudah terikat otomatis dengan mapel yang diampu & kelas walinya
// ============================================================================
window.SIABSEN_GURU = [
  {
    id_guru: "G01",
    nip: "198804122015032001",
    nama: "SITI HAJAR HERMAN, S.Pd",
    role: "guru_walas",
    wali_kelas: "X OTOMOTIF",
    mapel: "Dasar-Dasar Teknik Otomotif"
  },
  {
    id_guru: "G02",
    nip: "198907152016042002",
    nama: "NUR APNI, S.Pd.I",
    role: "guru_walas",
    wali_kelas: "XI TSM",
    mapel: "Pendidikan Agama & Budi Pekerti"
  },
  {
    id_guru: "G03",
    nip: "199103202018011003",
    nama: "MUH. IKRAM, S.Pd",
    role: "guru_walas",
    wali_kelas: "XI TKR",
    mapel: "Pemeliharaan Mesin Kendaraan Ringan (PMKR)"
  },
  {
    id_guru: "G04",
    nip: "198511082012022004",
    nama: "YUSRIANAH THAMRIN, S.Pd., M.Pd",
    role: "guru_walas",
    wali_kelas: "XII TSM",
    mapel: "Bahasa Indonesia"
  },
  {
    id_guru: "G05",
    nip: "199006142017031005",
    nama: "MUHAMMAD AKHYAR, S.Pd",
    role: "guru_walas",
    wali_kelas: "XII TKR",
    mapel: "Pemeliharaan Kelistrikan Kendaraan Ringan (PKKR)"
  },
  {
    id_guru: "G06",
    nip: "199208102019021006",
    nama: "RAHMAT HIDAYAT, S.Pd",
    role: "guru_mapel",
    wali_kelas: null, // Bukan wali kelas, murni Guru Mapel
    mapel: "Pemeliharaan Mesin Sepeda Motor (PMSM)"
  }
];

// Indeks pencarian cepat guru berdasarkan ID
window.SIABSEN_GURU_BY_ID = {};
window.SIABSEN_GURU.forEach(function (g) {
  window.SIABSEN_GURU_BY_ID[g.id_guru] = g;
});