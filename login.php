<?php
session_start();
if (isset($_SESSION['login']) && isset($_SESSION['role'])) {
    header("Location: " . $_SESSION['role'] . "/index.php");
    exit();
}
?>

<?php if (isset($_GET['pesan']) && $_GET['pesan'] === 'gagal'): ?>
    <div class="alert alert-danger py-2 small text-center" role="alert">
        Username/NIS atau Password salah!
    </div>
<?php elseif (isset($_GET['pesan']) && $_GET['pesan'] === 'belum_login'): ?>
    <div class="alert alert-warning py-2 small text-center" role="alert">
        Silakan login terlebih dahulu.
    </div>
<?php endif; ?> 
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login SIABSEN - SMK Laniang Makassar</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css">
    <style>
        body {
            background: linear-gradient(135deg, #f8f9fa 50%, #2b5c55 50%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        @media (max-width: 768px) {
            body { background: #2b5c55; }
        }
        .btn-green {
            background-color: #2b5c55;
            border: none;
        }
        .btn-green:hover {
            background-color: #1f443e;
        }
    </style>
</head>
<body class="p-3">
    <div class="card border-0 shadow-lg rounded-4 p-4 p-md-5" style="max-width: 440px; width: 100%;">
        <div class="text-center mb-4">
            <span class="badge rounded-pill px-3 py-1 fw-bold mb-2" style="background-color: rgba(240, 113, 65, 0.15); color: #f07141;">SIABSEN PORTAL</span>
            <h4 class="fw-bold mb-1">Log in ke Akun</h4>
            <p class="text-muted small">SMK Laniang Makassar</p>
        </div>

        <?php if (isset($_GET['pesan']) && $_GET['pesan'] === 'gagal'): ?>
            <div class="alert alert-danger py-2 small text-center rounded-3" role="alert">
                <i class="bi bi-exclamation-triangle-fill me-1"></i> Username/NIS atau Password salah!
            </div>
        <?php elseif (isset($_GET['pesan']) && $_GET['pesan'] === 'belum_login'): ?>
            <div class="alert alert-warning py-2 small text-center rounded-3" role="alert">
                <i class="bi bi-info-circle-fill me-1"></i> Silakan login terlebih dahulu.
            </div>
        <?php endif; ?>

        <form action="cek_login.php" method="POST">
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small">Username / NIS</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-person text-muted"></i></span>
                    <input type="text" class="form-control form-control-lg bg-light border-0 fs-6" name="username" placeholder="Masukkan NIS atau Username" required>
                </div>
            </div>
            <div class="mb-4">
                <label class="form-label fw-bold text-dark small">Password</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" name="password" placeholder="••••••••" required>
                </div>
            </div>
            <button type="submit" class="btn btn-green w-100 btn-lg rounded-3 fw-bold text-white shadow-sm mb-3">
                Masuk ke Sistem
            </button>
            <div class="text-center">
                <a href="index.php" class="text-decoration-none small text-muted"><i class="bi bi-arrow-left me-1"></i> Kembali ke Beranda Sekolah</a>
            </div>
        </form>
    </div>
</body>
</html>