<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SIABSEN - SMK Laniang</title>
    <!-- Bootstrap 5 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- Bootstrap Icons untuk ikon ceklis -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css">
    <link rel="stylesheet" href="assets/css/style.css">
    
    <style>
        /* Tambahan CSS untuk efek hover pada link agar interaktif */
        .nav-link-custom {
            color: #6c757d;
            text-decoration: none;
            transition: color 0.3s;
        }
        .nav-link-custom:hover {
            color: #2b5c55; /* Berubah hijau saat disorot */
        }
        .link-panduan {
            color: #1a1a1a;
            text-decoration: none;
            transition: color 0.3s;
        }
        .link-panduan:hover {
            color: #f07141; /* Berubah oranye saat disorot */
        }
        /* Penyesuaian posisi kartu login agar tidak terlalu menabrak kanan */
        @media (min-width: 992px) {
            .login-card-fix {
                transform: translateX(-15%);
            }
        }
    </style>
</head>
<body>
    <div class="container-fluid p-0 vh-100 overflow-hidden d-flex flex-column flex-lg-row main-wrapper">
        
        <!-- Left Section (Off-White) -->
        <div class="left-section p-4 p-md-5 d-flex flex-column justify-content-between">
            <!-- Navbar Left (SUDAH DIUBAH MENJADI LINK AKTIF) -->
            <div class="d-flex justify-content-between align-items-center mb-3">
                <h3 class="fw-bold m-0" style="color: #1a1a1a; letter-spacing: -1px;">SIABSEN.</h3>
            </div>

            <!-- Hero Content -->
            <div class="hero-text mt-4 pe-lg-5">
                <h1 class="display-4 fw-bolder mb-4" style="color: #1a1a1a; line-height: 1.15; letter-spacing: -1px;">
                    Digitalisasi<br>Presensi untuk<br>Generasi Modern
                </h1>
                <!-- Ditambahkan fs-5 agar ukuran teks proporsional -->
                <p class="lead text-muted mb-5 fs-5" style="max-width: 500px;">
                    Tingkatkan kedisiplinan dan efisiensi rekapitulasi kehadiran dengan sistem pemindaian QR Code mandiri yang cepat dan terintegrasi untuk SMK Laniang.
                </p>
                <!-- Tombol sudah diubah menjadi tag <a> yang bisa diklik -->
                <div class="d-flex align-items-center gap-3">
                    <a href="#" class="btn btn-orange px-4 py-3 fw-bold text-white rounded-3 shadow-sm text-decoration-none">Pelajari Fitur</a>
                    <a href="#" class="fw-bold ms-2 link-panduan">Lihat Panduan</a>
                </div>
            </div>
            
            <!-- Bottom logos/tags (Diubah menggunakan ikon ceklis Bootstrap) -->
            <div class="mt-5 fw-bold d-flex gap-4 align-items-center text-secondary">
                <span class="d-flex align-items-center gap-2"><i class="bi bi-check-circle-fill fs-5" style="color: #2b5c55;"></i> Inovatif</span>
                <span class="d-flex align-items-center gap-2"><i class="bi bi-check-circle-fill fs-5" style="color: #2b5c55;"></i> Mandiri</span>
                <span class="d-flex align-items-center gap-2"><i class="bi bi-check-circle-fill fs-5" style="color: #2b5c55;"></i> Real-time</span>
            </div>
        </div>

        <!-- Right Section (Dark Green) -->
        <div class="right-section position-relative d-flex align-items-center justify-content-center p-4">
            
            <!-- Login Card (Posisi overlap sudah diseimbangkan) -->
            <div class="card login-card login-card-fix shadow-lg border-0 p-4 p-md-5">
                <div class="text-center mb-4">
                    <h4 class="fw-bold mb-2">Log in ke Akun</h4>
                    <p class="text-muted small">Masukkan NIS atau Username Anda</p>
                </div>
                <!-- Form utama yang memproses login -->
                <form action="cek_login.php" method="POST">
                    <div class="mb-4">
                        <label class="form-label fw-bold text-dark small">Username / NIS</label>
                        <input type="text" class="form-control form-control-lg bg-light border-0" name="username" placeholder="Cth: 47125012" required>
                    </div>
                    <div class="mb-4">
                        <label class="form-label fw-bold text-dark small">Password</label>
                        <input type="password" class="form-control form-control-lg bg-light border-0" name="password" placeholder="••••••••" required>
                    </div>
                    <button type="submit" class="btn btn-green w-100 btn-lg rounded-3 fw-bold text-white mt-2">Log in</button>
                </form>
            </div>

        </div>
    </div>
</body>
</html>