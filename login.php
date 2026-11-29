<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

$existingUser = current_user();
if ($existingUser) {
    header('Location: ' . portal_url($existingUser['active_portal']));
    exit();
}

$activeTab = ($_GET['tab'] ?? 'login') === 'register' ? 'register' : 'login';
$selectedRole = $_GET['role'] ?? ($_SESSION['old_role'] ?? 'siswa');
if (!in_array($selectedRole, VALID_PORTALS, true)) {
    $selectedRole = 'siswa';
}
$oldUsername = $_SESSION['old_username'] ?? '';
$oldNamaAdmin = $_SESSION['old_nama_admin'] ?? '';
$oldRegUsername = $_SESSION['old_reg_username'] ?? '';
$flashError = $_SESSION['auth_error'] ?? '';
$flashSuccess = $_SESSION['auth_success'] ?? '';
unset($_SESSION['auth_error'], $_SESSION['auth_success'], $_SESSION['old_role'], $_SESSION['old_username'], $_SESSION['old_nama_admin'], $_SESSION['old_reg_username']);

$pesan = $_GET['pesan'] ?? '';
if ($flashError === '' && $pesan === 'gagal') {
    $flashError = 'Username atau password salah.';
} elseif ($flashError === '' && $pesan === 'belum_login') {
    $flashError = 'Silakan login terlebih dahulu untuk mengakses sistem.';
}
if ($flashSuccess === '' && $pesan === 'registrasi_berhasil') {
    $flashSuccess = 'Registrasi akun Admin berhasil! Silakan login menggunakan akun Admin yang baru dibuat.';
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login &amp; Registrasi Admin - SIABSEN SMK Laniang Makassar</title>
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
        .auth-tabs {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
            background: #f1f5f9;
            padding: 5px;
            border-radius: 12px;
            margin-bottom: 20px;
        }
        .auth-tab-btn {
            border: none;
            background: transparent;
            padding: 9px 12px;
            border-radius: 9px;
            font-size: 0.875rem;
            font-weight: 700;
            color: #64748b;
            transition: all 0.2s ease;
        }
        .auth-tab-btn.active {
            background: #ffffff;
            color: #2b5c55;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
        }
    </style>
</head>
<body class="p-3">
    <div class="card border-0 shadow-lg rounded-4 p-4 p-md-5" style="max-width: 460px; width: 100%;">
        <div class="text-center mb-3">
            <span class="badge rounded-pill px-3 py-1 fw-bold mb-2" style="background-color: rgba(240, 113, 65, 0.15); color: #f07141;">SIABSEN PORTAL</span>
            <h4 class="fw-bold mb-1" id="authHeading"><?= $activeTab === 'register' ? 'Registrasi Admin' : 'Masuk ke SIABSEN' ?></h4>
            <p class="text-muted small mb-0">SMK Laniang Makassar</p>
        </div>

        <div class="auth-tabs" role="tablist">
            <button type="button" class="auth-tab-btn <?= $activeTab === 'login' ? 'active' : '' ?>" data-auth-tab="login">
                <i class="bi bi-box-arrow-in-right me-1"></i> Login
            </button>
            <button type="button" class="auth-tab-btn <?= $activeTab === 'register' ? 'active' : '' ?>" data-auth-tab="register">
                <i class="bi bi-person-plus-fill me-1"></i> Registrasi Admin
            </button>
        </div>

        <?php if ($flashError !== ''): ?>
            <div class="alert alert-danger py-2 small text-center rounded-3" role="alert">
                <i class="bi bi-exclamation-triangle-fill me-1"></i> <?= e($flashError) ?>
            </div>
        <?php endif; ?>

        <?php if ($flashSuccess !== ''): ?>
            <div class="alert alert-success py-2 small text-center rounded-3" role="alert">
                <i class="bi bi-check-circle-fill me-1"></i> <?= e($flashSuccess) ?>
            </div>
        <?php endif; ?>

        <!-- FORM LOGIN -->
        <form id="loginPanel" action="cek_login.php" method="POST" style="<?= $activeTab === 'login' ? '' : 'display:none;' ?>">
            <input type="hidden" name="action" value="login">
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small" for="loginRole">Login Sebagai (Sesuai Role)</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-person-badge text-muted"></i></span>
                    <select class="form-select form-select-lg bg-light border-0 fs-6" id="loginRole" name="role_portal" required>
                        <option value="admin" <?= $selectedRole === 'admin' ? 'selected' : '' ?>>Admin</option>
                        <option value="guru_walas" <?= $selectedRole === 'guru_walas' ? 'selected' : '' ?>>Guru Wali Kelas</option>
                        <option value="guru_bk" <?= $selectedRole === 'guru_bk' ? 'selected' : '' ?>>Guru BK</option>
                        <option value="guru_mapel" <?= $selectedRole === 'guru_mapel' ? 'selected' : '' ?>>Guru Mata Pelajaran</option>
                        <option value="siswa" <?= $selectedRole === 'siswa' ? 'selected' : '' ?>>Siswa</option>
                    </select>
                </div>
            </div>
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small" id="usernameLabel" for="loginUsername">Username</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-person text-muted"></i></span>
                    <input type="text" class="form-control form-control-lg bg-light border-0 fs-6" id="loginUsername" name="username" value="<?= e($oldUsername) ?>" placeholder="Masukkan Username / NIS / NIP" required>
                </div>
            </div>
            <div class="mb-4">
                <label class="form-label fw-bold text-dark small" for="loginPassword">Password</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" id="loginPassword" name="password" placeholder="••••••••" required>
                </div>
            </div>
            <button type="submit" class="btn btn-green w-100 btn-lg rounded-3 fw-bold text-white shadow-sm mb-3">
                Masuk ke Sistem
            </button>
            <p class="text-muted text-center mb-3" style="font-size: 0.78rem;">
                Akun Guru &amp; Siswa dibuat oleh Admin. Pengguna baru Guru/Siswa wajib mengganti password bawaan Admin sebelum mengakses absensi.
            </p>
        </form>

        <!-- FORM REGISTRASI ADMIN -->
        <form id="registerPanel" action="cek_login.php" method="POST" style="<?= $activeTab === 'register' ? '' : 'display:none;' ?>">
            <input type="hidden" name="action" value="register_admin">
            <div class="alert alert-info py-2 px-3 small rounded-3 mb-3">
                <i class="bi bi-info-circle-fill me-1"></i>
                Registrasi mandiri khusus untuk role <strong>Admin</strong>. Akun Guru dan Siswa dibuat dari panel Admin.
            </div>
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small" for="regNamaAdmin">Nama Lengkap Admin</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-person-vcard text-muted"></i></span>
                    <input type="text" class="form-control form-control-lg bg-light border-0 fs-6" id="regNamaAdmin" name="nama_admin" value="<?= e($oldNamaAdmin) ?>" maxlength="100" placeholder="Nama Administrator" required>
                </div>
            </div>
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small" for="regUsername">Username Admin</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-person text-muted"></i></span>
                    <input type="text" class="form-control form-control-lg bg-light border-0 fs-6" id="regUsername" name="username" value="<?= e($oldRegUsername) ?>" minlength="3" maxlength="100" placeholder="Contoh: admin_smk" required>
                </div>
            </div>
            <div class="mb-3">
                <label class="form-label fw-bold text-dark small" for="regPassword">Password (min. 6 karakter)</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" id="regPassword" name="password" minlength="6" placeholder="••••••••" required>
                </div>
            </div>
            <div class="mb-4">
                <label class="form-label fw-bold text-dark small" for="regPasswordConfirm">Konfirmasi Password</label>
                <div class="input-group">
                    <span class="input-group-text bg-light border-0"><i class="bi bi-lock-fill text-muted"></i></span>
                    <input type="password" class="form-control form-control-lg bg-light border-0 fs-6" id="regPasswordConfirm" name="password_confirm" minlength="6" placeholder="Ulangi password" required>
                </div>
            </div>
            <button type="submit" class="btn btn-green w-100 btn-lg rounded-3 fw-bold text-white shadow-sm mb-3">
                <i class="bi bi-person-check-fill me-1"></i> Daftar Sebagai Admin
            </button>
        </form>

        <div class="text-center">
            <a href="index.php" class="text-decoration-none small text-muted"><i class="bi bi-arrow-left me-1"></i> Kembali ke Beranda Sekolah</a>
        </div>
    </div>

    <script>
        (function () {
            const tabBtns = document.querySelectorAll('[data-auth-tab]');
            const loginPanel = document.getElementById('loginPanel');
            const registerPanel = document.getElementById('registerPanel');
            const heading = document.getElementById('authHeading');
            const roleSelect = document.getElementById('loginRole');
            const userLabel = document.getElementById('usernameLabel');
            const userInput = document.getElementById('loginUsername');

            function syncRoleHints() {
                const role = roleSelect.value;
                if (role === 'admin') {
                    userLabel.textContent = 'Username Admin';
                    userInput.placeholder = 'Masukkan username admin';
                } else if (role === 'siswa') {
                    userLabel.textContent = 'NIS Siswa';
                    userInput.placeholder = 'Masukkan NIS siswa';
                } else {
                    userLabel.textContent = 'NIP Guru';
                    userInput.placeholder = 'Masukkan NIP guru';
                }
            }

            tabBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const target = btn.dataset.authTab;
                    tabBtns.forEach(b => b.classList.toggle('active', b === btn));
                    loginPanel.style.display = target === 'login' ? '' : 'none';
                    registerPanel.style.display = target === 'register' ? '' : 'none';
                    heading.textContent = target === 'register' ? 'Registrasi Admin' : 'Masuk ke SIABSEN';
                });
            });

            roleSelect.addEventListener('change', syncRoleHints);
            syncRoleHints();
        })();
    </script>
</body>
</html>
