<?php
session_start();
// Jika user sudah login, langsung arahkan ke dashboard masing-masing
if (isset($_SESSION['login']) && isset($_SESSION['role'])) {
    header("Location: " . $_SESSION['role'] . "/index.php");
    exit();
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SMK Laniang Makassar - Portal Profil Sekolah</title>
    <!-- Bootstrap 5 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- Bootstrap Icons -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css">
    
    <style>
        :root {
            --primary-green: #2b5c55;
            --dark-green: #1f443e;
            --accent-orange: #f07141;
            --off-white: #f8f9fa;
        }

        html {
            scroll-behavior: smooth;
        }

        body {
            display: block !important;
            background-color: var(--off-white);
            color: #1a1a1a;
            overflow-x: hidden;
            margin: 0;
            padding: 0;
        }

        /* Navbar */
        .navbar-custom {
            background-color: rgba(255, 255, 255, 0.96);
            backdrop-filter: blur(10px);
            border-bottom: 1px solid rgba(0, 0, 0, 0.08);
        }

        .nav-link-custom {
            color: #495057;
            font-weight: 600;
            transition: color 0.3s;
        }

        .nav-link-custom:hover {
            color: var(--primary-green);
        }

        /* Buttons */
        .btn-orange {
            background-color: var(--accent-orange);
            border: none;
            transition: all 0.3s;
        }

        .btn-orange:hover {
            background-color: #d95d2e;
            transform: translateY(-2px);
        }

        .btn-green {
            background-color: var(--primary-green);
            border: none;
            transition: all 0.3s;
        }

        .btn-green:hover {
            background-color: var(--dark-green);
            transform: translateY(-2px);
        }

        /* Hero Section */
        .hero-section {
            min-height: 88vh;
            background: linear-gradient(135deg, #f8f9fa 58%, var(--primary-green) 42%);
        }

        @media (max-width: 991.98px) {
            .hero-section {
                background: #f8f9fa;
                min-height: auto;
                padding-bottom: 3rem;
            }
        }

        /* Bingkai Foto Sekolah */
        .school-photo-wrapper {
            position: relative;
            border-radius: 1.5rem;
            padding: 0.75rem;
            background: #ffffff;
            box-shadow: 0 1.25rem 3rem rgba(0, 0, 0, 0.15);
        }

        .school-photo-wrapper img {
            width: 100%;
            height: 400px;
            object-fit: cover;
            border-radius: 1.15rem;
            display: block;
        }

        .photo-badge {
            position: absolute;
            bottom: -16px;
            left: 24px;
            background: #ffffff;
            padding: 0.75rem 1.25rem;
            border-radius: 1rem;
            box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.12);
            border-left: 4px solid var(--accent-orange);
        }

        /* Section Styling */
        .section-padding {
            padding: 5rem 0;
        }

        .badge-soft-green {
            background-color: rgba(43, 92, 85, 0.12);
            color: var(--primary-green);
        }

        .badge-soft-orange {
            background-color: rgba(240, 113, 65, 0.15);
            color: var(--accent-orange);
        }

        /* Jurusan Cards */
        .jurusan-card {
            border: none;
            border-radius: 1rem;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
            background: #ffffff;
        }

        .jurusan-card:hover {
            transform: translateY(-8px);
            box-shadow: 0 1rem 2.5rem rgba(0, 0, 0, 0.08) !important;
        }

        .icon-box {
            width: 60px;
            height: 60px;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.75rem;
        }

        /* Footer */
        .footer-custom {
            background-color: var(--dark-green);
            color: #e9ecef;
        }
    </style>
</head>
<body>

    <!-- NAVBAR -->
    <nav class="navbar navbar-expand-lg navbar-custom sticky-top py-3">
        <div class="container">
            <a class="navbar-brand fw-bolder fs-4 d-flex align-items-center gap-2" href="#" style="color: #1a1a1a; letter-spacing: -0.5px;">
                <span class="px-2 py-1 rounded-2 text-white fs-6" style="background-color: var(--primary-green);">SMK</span>
                LANIANG MAKASSAR
            </a>
            <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-3">
                    <li class="nav-item">
                        <a class="nav-link nav-link-custom" href="#beranda">Beranda</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link nav-link-custom" href="#profil">Profil Sekolah</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link nav-link-custom" href="#jurusan">Program Keahlian</a>
                    </li>
                    <li class="nav-item ms-lg-2 mt-2 mt-lg-0">
                        <a href="login.php" class="btn btn-orange text-white fw-bold px-4 py-2 rounded-3 shadow-sm">
                            <i class="bi bi-box-arrow-in-right me-1"></i> Portal Login
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <!-- HERO SECTION + FOTO SEKOLAH -->
    <section id="beranda" class="hero-section d-flex align-items-center py-5">
        <div class="container">
            <div class="row align-items-center g-5">
                
                <!-- Kolom Kiri: Profil Singkat & Hero Text -->
                <div class="col-lg-6 pe-lg-4">
                    <span class="badge badge-soft-green px-3 py-2 rounded-pill fw-bold mb-3">
                        <i class="bi bi-mortarboard-fill me-1"></i> Sekolah Menengah Kejuruan Unggulan di Makassar
                    </span>
                    <h1 class="display-4 fw-bolder mb-4" style="line-height: 1.15; letter-spacing: -1px;">
                        Mencetak Generasi <span style="color: var(--primary-green);">Kompeten, Disiplin</span> & Siap Kerja
                    </h1>
                    <p class="lead text-muted mb-4 fs-5">
                        Pengetahuan dan kemampuan didapat dari belajar, maka belajarlah di manapun dan kapanpun itu. <strong>SMK Laniang Makassar</strong> merupakan tempat yang paling tepat dalam mengembangkan keahlian Komputer, Perawat, Tata Boga, dan Otomotif di mana semua terakreditasi A.
                    </p>

                    <div class="d-flex flex-wrap align-items-center gap-3 mb-5">
                        <a href="#jurusan" class="btn btn-green px-4 py-3 fw-bold text-white rounded-3 shadow-sm">
                            Lihat Jurusan <i class="bi bi-arrow-down-short ms-1"></i>
                        </a>
                        <a href="#profil" class="btn btn-outline-dark px-4 py-3 fw-bold rounded-3">
                            Tentang Sekolah
                        </a>
                    </div>

                    <!-- Highlight Keunggulan -->
                    <div class="fw-bold d-flex flex-wrap gap-4 align-items-center text-secondary small">
                        <span class="d-flex align-items-center gap-2">
                            <i class="bi bi-check-circle-fill fs-5" style="color: var(--primary-green);"></i> 4 Kompetensi Keahlian
                        </span>
                        <span class="d-flex align-items-center gap-2">
                            <i class="bi bi-check-circle-fill fs-5" style="color: var(--primary-green);"></i> Laboratorium Praktik Lengkap
                        </span>
                    </div>
                </div>

                <!-- Kolom Kanan: Foto Sekolah -->
                <div class="col-lg-6">
                    <div class="school-photo-wrapper">
                        <img src="assets/images/IMG-20250708-WA0201.jpg">
                        <div class="photo-badge">
                            <div class="d-flex align-items-center gap-2">
                                <i class="bi bi-award-fill fs-4" style="color: var(--accent-orange);"></i>
                                <div>
                                    <div class="fw-bold text-dark small">Terakreditasi A</div>
                                    <div class="text-muted" style="font-size: 0.75rem;">SMK Laniang Makassar</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    </section>

    <!-- SECTION PROFIL SEKOLAH (VISI, MISI & TENTANG) -->
    <section id="profil" class="section-padding bg-white">
        <div class="container">
            <div class="row align-items-center g-5">
                <div class="col-lg-6">
                    <span class="badge badge-soft-orange px-3 py-2 rounded-pill fw-bold mb-2">PROFIL SEKOLAH</span>
                    <h2 class="fw-bolder mb-3">Mengenal Lebih Dekat SMK Laniang Makassar</h2>
                    <p class="text-muted mb-4" style="line-height: 1.75;">
                        <strong>SMK Laniang Makassar</strong> merupakan lembaga pendidikan menengah kejuruan yang berkomitmen menyelenggarakan pendidikan vokasi berkualitas di Kota Makassar. Kami berfokus pada pembentukan karakter disiplin, penguasaan teknologi terkini, serta keterampilan praktis yang relevan dengan kebutuhan dunia usaha dan dunia industri (DUDI).
                    </p>
                    
                    <div class="row g-3 mb-4">
                        <div class="col-sm-6">
                            <div class="p-3 rounded-3 bg-light border-start border-4" style="border-color: var(--primary-green) !important;">
                                <h5 class="fw-bold mb-1" style="color: var(--primary-green);">Berbasis Praktik</h5>
                                <p class="small text-muted mb-0">Kurikulum 70% praktik kejuruan & magang industri.</p>
                            </div>
                        </div>
                        <div class="col-sm-6">
                            <div class="p-3 rounded-3 bg-light border-start border-4" style="border-color: var(--accent-orange) !important;">
                                <h5 class="fw-bold mb-1" style="color: var(--accent-orange);">Budaya Disiplin</h5>
                                <p class="small text-muted mb-0">Pembinaan karakter dan kedisiplinan siswa secara terpadu.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Visi & Misi Card -->
                <div class="col-lg-6">
                    <div class="card border-0 shadow-sm rounded-4 p-4 p-md-5" style="background-color: var(--primary-green); color: #ffffff;">
                        <h4 class="fw-bold mb-3"><i class="bi bi-bullseye me-2 text-warning"></i>Visi Sekolah</h4>
                        <p class="mb-4 opacity-75">
                           "Menjadi Sekolah yang Berkarakter, Berprestasi, Mencetak SDM yang unggul dan berwawasan Global yang disertai pelayanan terbaik"
                        </p>
                        <hr class="border-light opacity-25 my-3">
                        <h4 class="fw-bold mb-3"><i class="bi bi-list-check me-2 text-warning"></i>Misi Utama</h4>
                        <ul class="list-unstyled mb-0 opacity-75 d-flex flex-column gap-2 small">
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan ketaqwaan terhadap Tuhan yang Maha Esa.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan Karakter Profil Pelajar Pancasila warga sekolah.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan disiplin warga sekolah.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan kerjasama dengan IDUKA (Penyelarasan Kurikulum, Guru Magang, Guru Tamu, Prakerin, UKK, dan penyerapan alumni untuk kerja).</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan keaktifan ekstrakurikuler.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan bimbingan kejuruan.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan Sarpras.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan kerjasama pihak sekolah dengan orang tua.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Melakukan pelatihan guru untuk meningkatkan profesionalisme.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Menghubungkan pelajaran dengan kehidupan nyata.</li>
                            <li><i class="bi bi-check2-circle me-2 text-warning"></i>Meningkatkan tingkat kepuasan warga sekolah.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- SECTION PROGRAM KEAHLIAN / JURUSAN -->
    <section id="jurusan" class="section-padding" style="background-color: #f4f6f8;">
        <div class="container">
            <div class="text-center mx-auto mb-5" style="max-width: 650px;">
                <span class="badge badge-soft-green px-3 py-2 rounded-pill fw-bold mb-2">PROGRAM KEAHLIAN</span>
                <h2 class="fw-bolder mb-3">Pilihan Jurusan Unggulan</h2>
                <p class="text-muted">
                    SMK Laniang Makassar membuka 4 kompetensi keahlian strategis yang dirancang khusus menjawab kebutuhan tenaga kerja profesional masa kini.
                </p>
            </div>

            <div class="row g-4">
                <!-- 1. TKJ -->
                <div class="col-md-6 col-lg-3">
                    <div class="card jurusan-card h-100 shadow-sm p-4">
                        <div class="icon-box badge-soft-green mb-4">
                            <i class="bi bi-pc-display-horizontal"></i>
                        </div>
                        <h5 class="fw-bold mb-2">Teknik Komputer & Jaringan (TKJ)</h5>
                        <p class="text-muted small mb-4">
                            Mempelajari perakitan komputer, administrasi server, jaringan nirkabel, keamanan siber dasar, serta infrastruktur telekomunikasi.
                        </p>
                        <div class="mt-auto pt-3 border-top">
                            <span class="small fw-bold" style="color: var(--primary-green);">Prospek: Network Engineer, IT Support</span>
                        </div>
                    </div>
                </div>

                <!-- 2. Asisten Keperawatan -->
                <div class="col-md-6 col-lg-3">
                    <div class="card jurusan-card h-100 shadow-sm p-4">
                        <div class="icon-box badge-soft-orange mb-4">
                            <i class="bi bi-heart-pulse-fill"></i>
                        </div>
                        <h5 class="fw-bold mb-2">Asisten Keperawatan</h5>
                        <p class="text-muted small mb-4">
                            Membekali siswa keterampilan dasar layanan kesehatan, perawatan pasien, pemeriksaan tanda vital, serta etika pelayanan medis.
                        </p>
                        <div class="mt-auto pt-3 border-top">
                            <span class="small fw-bold" style="color: var(--accent-orange);">Prospek: Asisten Perawat Klinik & RS</span>
                        </div>
                    </div>
                </div>

                <!-- 3. Otomotif -->
                <div class="col-md-6 col-lg-3">
                    <div class="card jurusan-card h-100 shadow-sm p-4">
                        <div class="icon-box badge-soft-green mb-4">
                            <i class="bi bi-tools"></i>
                        </div>
                        <h5 class="fw-bold mb-2">Teknik Otomotif (TSM & TKR)</h5>
                        <p class="text-muted small mb-4">
                            Fokus pada perawatan, perbaikan sistem mesin, kelistrikan, serta teknologi injeksi kendaraan ringan maupun sepeda motor.
                        </p>
                        <div class="mt-auto pt-3 border-top">
                            <span class="small fw-bold" style="color: var(--primary-green);">Prospek: Mekanik Profesional, Wirausaha</span>
                        </div>
                    </div>
                </div>

                <!-- 4. Tata Boga -->
                <div class="col-md-6 col-lg-3">
                    <div class="card jurusan-card h-100 shadow-sm p-4">
                        <div class="icon-box badge-soft-orange mb-4">
                            <i class="bi bi-cup-hot-fill"></i>
                        </div>
                        <h5 class="fw-bold mb-2">Tata Boga / Kuliner</h5>
                        <p class="text-muted small mb-4">
                            Menguasai seni pengolahan masakan Nusantara dan Kontinental, pastry & bakery, tata hidang, hingga manajemen usaha kuliner.
                        </p>
                        <div class="mt-auto pt-3 border-top">
                            <span class="small fw-bold" style="color: var(--accent-orange);">Prospek: Chef, Baker, Hotelier</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- FOOTER -->
    <footer class="footer-custom pt-5 pb-4">
        <div class="container">
            <div class="row g-4 pb-4 border-bottom border-light border-opacity-10">
                <div class="col-lg-6">
                    <h4 class="fw-bold text-white mb-3">Info Kontak</h4>
                    <p class="small opacity-75 mb-0">
                        <i class="bi bi-geo-alt-fill text-warning me-2"></i>Jl. Laniang BTP Blok AA No.9, Makassar 90241, Sulawesi Selatan, Indonesia.
                    </p>
                </div>
                <div class="col-lg-6">
                    <h6 class="fw-bold text-white mb-3">Program Keahlian</h6>
                    <ul class="list-unstyled small opacity-75 d-flex flex-column gap-2">
                        <li>Teknik Komputer & Jaringan</li>
                        <li>Asisten Keperawatan</li>
                        <li>Teknik Otomotif (TSM & TKR)</li>
                        <li>Tata Boga / Kuliner</li>
                    </ul>
                </div>
            </div>
            <div class="text-center pt-3 small opacity-50">
                © <?= date('Y'); ?> SMK Laniang Makassar. All rights reserved.
            </div>
        </div>
    </footer>

    <!-- Bootstrap 5 JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>