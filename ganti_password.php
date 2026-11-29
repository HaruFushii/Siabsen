<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

$user = require_login('');
$portal = $user['active_portal'];
$dashboardHref = portal_url($portal);
$wajib = ($user['role'] !== 'admin' && $user['must_change_password']);

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $oldPass = (string)($_POST['password_lama'] ?? '');
    $newPass = (string)($_POST['password_baru'] ?? '');
    $confirmPass = (string)($_POST['konfirmasi_password'] ?? '');

    if ($oldPass === '' || $newPass === '' || $confirmPass === '') {
        $error = 'Semua kolom password wajib diisi.';
    } elseif (strlen($newPass) < 6) {
        $error = 'Password baru minimal 6 karakter.';
    } elseif ($newPass !== $confirmPass) {
        $error = 'Konfirmasi password baru tidak cocok.';
    } elseif ($newPass === $oldPass) {
        $error = 'Password baru tidak boleh sama dengan password lama (dari Admin).';
    } else {
        $pdo = db();
        $stmt = $pdo->prepare('SELECT password FROM `user` WHERE id_pengguna = ? LIMIT 1');
        $stmt->execute([$user['id_pengguna']]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($oldPass, $row['password'])) {
            $error = 'Password lama tidak sesuai.';
        } else {
            $newHash = password_hash($newPass, PASSWORD_DEFAULT);
            $upd = $pdo->prepare('UPDATE `user` SET password = ?, must_change_password = 0 WHERE id_pengguna = ?');
            $upd->execute([$newHash, $user['id_pengguna']]);

            $_SESSION['must_change_password'] = 0;
            header('Location: ' . $dashboardHref . '?pesan=password_diganti');
            exit();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ganti Password - SIABSEN</title>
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
    <div class="card border-0 shadow-lg rounded-4 p-4 p-md-5" style="max-width: 470px; width: 100%;">
        <div class="text-center mb-3">
            <span class="badge rounded-pill px-3 py-1 fw-bold mb-2" style="background-color: rgba(240, 113, 65, 0.15); color: #f07141;">
                KEAMANAN AKUN • <?= e(strtoupper(portal_label($portal))) ?>
            </span>
            <h4 class="fw-bold mb-1">Ganti Password Akun</h4>
            <p class="text-muted small mb-0">
                <?= e($user['nama']) ?> (<code><?= e($user['username']) ?></code>)
            </p>
        </div>

        <?php if ($wajib): ?>
            <div class="alert alert-warning small rounded-3 py-2 px-3" role="alert">
                <i class="bi bi-shield-lock-fill me-1"></i>
                <strong>Wajib Ganti Password:</strong> Akun Anda masih menggunakan password bawaan dari Admin.
                Anda harus mengganti password terlebih dahulu sebelum dapat melakukan atau melihat absensi.
            </div>
        <?php endif; ?>

        <?php if ($error !== ''): ?>
            <div class="alert alert-danger py-2 small text-center rounded-3" role="alert">
                <i class="bi bi-exclamation-triangle-fill me-1"></i> <?= e($error) ?>
            </div>
        <?php endif; ?>

        <form method="POST" action="ganti_password.php" autocomplete="off">
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small">Password Lama <?= $wajib ? '(dari Admin)' : '' ?></label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-key text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" name="password_lama" placeholder="Masukkan password lama" required>
                </div>
            </div>
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small">Password Baru (min. 6 karakter)</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" name="password_baru" minlength="6" placeholder="Masukkan password baru" required>
                </div>
            </div>
            <div class="mb-4">
                <label class="form-label fw-bold text-dark small">Konfirmasi Password Baru</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock-fill text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" name="konfirmasi_password" minlength="6" placeholder="Ulangi password baru" required>
                </div>
            </div>
            <button type="submit" class="btn btn-green w-100 btn-lg rounded-3 fw-bold text-white shadow-sm mb-3">
                <i class="bi bi-check-circle me-1"></i> Simpan Password Baru
            </button>
            <div class="d-flex justify-content-between align-items-center small">
                <a href="<?= e($dashboardHref) ?>" class="text-decoration-none text-muted">
                    <i class="bi bi-arrow-left me-1"></i> Kembali ke Dashboard
                </a>
                <a href="logout.php" class="text-decoration-none text-danger fw-semibold">
                    <i class="bi bi-box-arrow-right me-1"></i> Logout
                </a>
            </div>
        </form>
    </div>
</body>
</html>
