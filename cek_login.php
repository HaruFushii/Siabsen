<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: login.php');
    exit();
}

$action = (string)($_POST['action'] ?? 'login');

if ($action === 'register_admin') {
    $namaAdmin = trim((string)($_POST['nama_admin'] ?? ''));
    $username = trim((string)($_POST['username'] ?? ''));
    $password = (string)($_POST['password'] ?? '');
    $confirm = (string)($_POST['password_confirm'] ?? '');

    $_SESSION['old_nama_admin'] = $namaAdmin;
    $_SESSION['old_reg_username'] = $username;

    if ($namaAdmin === '' || $username === '' || $password === '' || $confirm === '') {
        $_SESSION['auth_error'] = 'Semua kolom registrasi Admin wajib diisi.';
        header('Location: login.php?tab=register');
        exit();
    }
    if (strlen($username) < 3 || !preg_match('/^[A-Za-z0-9._-]+$/', $username)) {
        $_SESSION['auth_error'] = 'Username minimal 3 karakter dan hanya boleh huruf, angka, titik, underscore, atau strip.';
        header('Location: login.php?tab=register');
        exit();
    }
    if (strlen($password) < 6) {
        $_SESSION['auth_error'] = 'Password minimal 6 karakter.';
        header('Location: login.php?tab=register');
        exit();
    }
    if ($password !== $confirm) {
        $_SESSION['auth_error'] = 'Konfirmasi password tidak cocok.';
        header('Location: login.php?tab=register');
        exit();
    }

    try {
        $pdo = db();
        $check = $pdo->prepare('SELECT id_pengguna FROM `user` WHERE username = ? LIMIT 1');
        $check->execute([$username]);
        if ($check->fetch()) {
            $_SESSION['auth_error'] = 'Username "' . $username . '" sudah digunakan. Pilih username lain.';
            header('Location: login.php?tab=register');
            exit();
        }

        $pdo->beginTransaction();
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $insUser = $pdo->prepare('INSERT INTO `user` (username, password, role, must_change_password) VALUES (?, ?, ?, 0)');
        $insUser->execute([$username, $hash, 'admin']);
        $userId = (int)$pdo->lastInsertId();

        $insAdmin = $pdo->prepare('INSERT INTO admin (id_pengguna, nama_admin) VALUES (?, ?)');
        $insAdmin->execute([$userId, $namaAdmin]);
        $pdo->commit();

        unset($_SESSION['old_nama_admin'], $_SESSION['old_reg_username']);
        $_SESSION['old_username'] = $username;
        $_SESSION['old_role'] = 'admin';
        $_SESSION['auth_success'] = 'Registrasi Admin berhasil! Silakan login dengan akun Anda.';
        header('Location: login.php?tab=login&role=admin');
        exit();
    } catch (Throwable $e) {
        if (isset($pdo) && $pdo->inTransaction()) {
            $pdo->rollBack();
        }
        $_SESSION['auth_error'] = 'Terjadi kesalahan saat mendaftarkan akun Admin.';
        header('Location: login.php?tab=register');
        exit();
    }
}

// Default: LOGIN
$rolePortal = trim((string)($_POST['role_portal'] ?? ''));
$username = trim((string)($_POST['username'] ?? ''));
$password = (string)($_POST['password'] ?? '');

$_SESSION['old_role'] = in_array($rolePortal, VALID_PORTALS, true) ? $rolePortal : 'siswa';
$_SESSION['old_username'] = $username;

if (!in_array($rolePortal, VALID_PORTALS, true) || $username === '' || $password === '') {
    $_SESSION['auth_error'] = 'Role, username, dan password wajib diisi.';
    header('Location: login.php');
    exit();
}

try {
    $pdo = db();
    $stmt = $pdo->prepare('SELECT id_pengguna, username, password, role, must_change_password FROM `user` WHERE username = ? LIMIT 1');
    $stmt->execute([$username]);
    $userRow = $stmt->fetch();

    if (!$userRow || !password_verify($password, $userRow['password'])) {
        $_SESSION['auth_error'] = 'Username/NIS/NIP atau password salah, atau akun belum dibuat oleh Admin.';
        header('Location: login.php');
        exit();
    }

    $ctx = load_user_context_by_id((int)$userRow['id_pengguna']);
    if (!$ctx || empty($ctx['allowed_portals'])) {
        $_SESSION['auth_error'] = 'Profil pengguna tidak ditemukan atau belum memiliki role yang valid.';
        header('Location: login.php');
        exit();
    }

    // Cek ketat: user HANYA boleh login sesuai role yang dimilikinya
    if (!in_array($rolePortal, $ctx['allowed_portals'], true)) {
        $ownedLabels = array_map('portal_label', $ctx['allowed_portals']);
        $_SESSION['auth_error'] = 'Akses ditolak! Akun ini tidak memiliki role ' . portal_label($rolePortal)
            . '. Role Anda: ' . implode(', ', $ownedLabels) . '.';
        header('Location: login.php');
        exit();
    }

    session_regenerate_id(true);
    unset($_SESSION['old_role'], $_SESSION['old_username']);

    $_SESSION['login'] = true;
    $_SESSION['id_pengguna'] = $ctx['id_pengguna'];
    $_SESSION['username'] = $ctx['username'];
    $_SESSION['role'] = $ctx['role'];
    $_SESSION['active_portal'] = $rolePortal;
    $_SESSION['nama'] = $ctx['nama'];
    $_SESSION['must_change_password'] = $ctx['must_change_password'] ? 1 : 0;

    header('Location: ' . portal_url($rolePortal));
    exit();
} catch (Throwable $e) {
    $_SESSION['auth_error'] = 'Gagal terhubung ke database. Pastikan MySQL Laragon aktif.';
    header('Location: login.php');
    exit();
}
