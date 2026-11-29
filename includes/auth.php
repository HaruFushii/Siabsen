<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

const VALID_GURU_ROLES = ['guru_walas', 'guru_bk', 'guru_mapel'];
const VALID_PORTALS = ['admin', 'guru_walas', 'guru_bk', 'guru_mapel', 'siswa'];

function e(mixed $value): string
{
    return htmlspecialchars((string)($value ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function parse_guru_roles(?string $raw): array
{
    if (!$raw) {
        return [];
    }
    $parts = array_filter(array_map('trim', explode(',', $raw)));
    $out = [];
    foreach (VALID_GURU_ROLES as $role) {
        if (in_array($role, $parts, true)) {
            $out[] = $role;
        }
    }
    return $out;
}

function derive_guru_summary_role(array $roles): string
{
    $hasWalas = in_array('guru_walas', $roles, true);
    $hasBk = in_array('guru_bk', $roles, true);
    $hasMapel = in_array('guru_mapel', $roles, true);
    if ($hasBk && ($hasWalas || $hasMapel)) {
        return 'guru_walas_mapel_BK';
    }
    if ($hasWalas) {
        return 'guru_walas';
    }
    if ($hasBk) {
        return 'guru_bk';
    }
    if ($hasMapel) {
        return 'guru_mapel';
    }
    return '';
}

function portal_url(string $portal): string
{
    return match ($portal) {
        'admin' => 'admin/index.html',
        'guru_walas' => 'guru_walas/index.html',
        'guru_bk' => 'guru_bk/index.html',
        'guru_mapel' => 'guru_mapel/index.html',
        'siswa' => 'siswa/index.html',
        default => 'login.php',
    };
}

function portal_label(string $portal): string
{
    return match ($portal) {
        'admin' => 'Admin',
        'guru_walas' => 'Guru Wali Kelas',
        'guru_bk' => 'Guru BK',
        'guru_mapel' => 'Guru Mata Pelajaran',
        'siswa' => 'Siswa',
        default => 'Pengguna',
    };
}

function load_user_context_by_id(int $userId): ?array
{
    $pdo = db();
    $stmt = $pdo->prepare('SELECT id_pengguna, username, role, must_change_password FROM `user` WHERE id_pengguna = ? LIMIT 1');
    $stmt->execute([$userId]);
    $u = $stmt->fetch();
    if (!$u) {
        return null;
    }

    $ctx = [
        'id_pengguna' => (int)$u['id_pengguna'],
        'username' => $u['username'],
        'role' => $u['role'],
        'must_change_password' => (bool)$u['must_change_password'],
        'nama' => $u['username'],
        'allowed_portals' => [],
        'guru_roles' => [],
        'id_admin' => null,
        'id_guru' => null,
        'nip' => null,
        'walas_id_kelas' => null,
        'walas_nama_kelas' => null,
        'id_siswa' => null,
        'nis' => null,
        'id_kelas' => null,
        'nama_kelas' => null,
        'jurusan' => null,
    ];

    if ($u['role'] === 'admin') {
        $st = $pdo->prepare('SELECT id_admin, nama_admin FROM admin WHERE id_pengguna = ? LIMIT 1');
        $st->execute([$ctx['id_pengguna']]);
        $adm = $st->fetch();
        if ($adm) {
            $ctx['id_admin'] = (int)$adm['id_admin'];
            $ctx['nama'] = $adm['nama_admin'];
        }
        $ctx['allowed_portals'] = ['admin'];
    } elseif ($u['role'] === 'guru') {
        $st = $pdo->prepare('SELECT id_guru, nip, nama_guru, roles, jenis_kelamin FROM guru WHERE id_pengguna = ? LIMIT 1');
        $st->execute([$ctx['id_pengguna']]);
        $g = $st->fetch();
        if (!$g) {
            return null;
        }
        $roles = parse_guru_roles($g['roles'] ?? '');
        $ctx['id_guru'] = (int)$g['id_guru'];
        $ctx['nip'] = $g['nip'];
        $ctx['nama'] = $g['nama_guru'];
        $ctx['guru_roles'] = $roles;
        $ctx['allowed_portals'] = $roles;

        $kw = $pdo->prepare('SELECT id_kelas, nama_kelas FROM kelas WHERE id_guru = ? LIMIT 1');
        $kw->execute([$ctx['id_guru']]);
        $walas = $kw->fetch();
        if ($walas) {
            $ctx['walas_id_kelas'] = (int)$walas['id_kelas'];
            $ctx['walas_nama_kelas'] = $walas['nama_kelas'];
        }
    } elseif ($u['role'] === 'siswa') {
        $st = $pdo->prepare(
            'SELECT s.id_siswa, s.nis, s.nama_siswa, s.jenis_kelamin, s.id_kelas, k.nama_kelas, k.jurusan, k.tingkat, k.tahun_ajaran
             FROM siswa s
             JOIN kelas k ON k.id_kelas = s.id_kelas
             WHERE s.id_pengguna = ? LIMIT 1'
        );
        $st->execute([$ctx['id_pengguna']]);
        $s = $st->fetch();
        if (!$s) {
            return null;
        }
        $ctx['id_siswa'] = (int)$s['id_siswa'];
        $ctx['nis'] = $s['nis'];
        $ctx['nama'] = $s['nama_siswa'];
        $ctx['id_kelas'] = (int)$s['id_kelas'];
        $ctx['nama_kelas'] = $s['nama_kelas'];
        $ctx['jurusan'] = $s['jurusan'];
        $ctx['allowed_portals'] = ['siswa'];
    }

    return $ctx;
}

function current_user(): ?array
{
    if (empty($_SESSION['login']) || empty($_SESSION['id_pengguna'])) {
        return null;
    }

    $ctx = load_user_context_by_id((int)$_SESSION['id_pengguna']);
    if (!$ctx || empty($ctx['allowed_portals'])) {
        session_unset();
        session_destroy();
        return null;
    }

    $activePortal = $_SESSION['active_portal'] ?? $ctx['allowed_portals'][0];
    if (!in_array($activePortal, $ctx['allowed_portals'], true)) {
        $activePortal = $ctx['allowed_portals'][0];
        $_SESSION['active_portal'] = $activePortal;
    }
    $ctx['active_portal'] = $activePortal;
    $_SESSION['role'] = $ctx['role'];
    $_SESSION['nama'] = $ctx['nama'];
    $_SESSION['must_change_password'] = $ctx['must_change_password'] ? 1 : 0;

    return $ctx;
}

function require_login(string $basePrefix = '../'): array
{
    $user = current_user();
    if (!$user) {
        header('Location: ' . $basePrefix . 'login.php?pesan=belum_login');
        exit();
    }
    return $user;
}

function require_portal(string $portal, bool $requirePasswordChanged = false): array
{
    $user = require_login('../');

    if (!in_array($portal, $user['allowed_portals'], true) || $user['active_portal'] !== $portal) {
        header('Location: ../' . portal_url($user['active_portal']) . '?pesan=akses_ditolak');
        exit();
    }

    if ($requirePasswordChanged && $user['role'] !== 'admin' && $user['must_change_password']) {
        header('Location: ../ganti_password.php?wajib=1');
        exit();
    }

    return $user;
}

function api_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit();
}

function api_read_json(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return $_POST;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : $_POST;
}

function api_require_auth(array $allowedPortals = [], bool $requirePasswordChanged = false): array
{
    $user = current_user();
    if (!$user) {
        api_json(['ok' => false, 'code' => 'UNAUTHENTICATED', 'error' => 'Sesi login telah berakhir. Silakan login kembali.'], 401);
    }

    if (!empty($allowedPortals)) {
        if (!in_array($user['active_portal'], $allowedPortals, true) || !in_array($user['active_portal'], $user['allowed_portals'], true)) {
            api_json(['ok' => false, 'code' => 'FORBIDDEN', 'error' => 'Anda tidak memiliki hak akses untuk fitur ini.'], 403);
        }
    }

    if ($requirePasswordChanged && $user['role'] !== 'admin' && $user['must_change_password']) {
        api_json([
            'ok' => false,
            'code' => 'MUST_CHANGE_PASSWORD',
            'error' => 'Anda wajib mengganti password default dari Admin terlebih dahulu sebelum mengakses absensi.',
        ], 403);
    }

    return $user;
}

function user_initials(string $name): string
{
    $trimmed = trim($name);
    if ($trimmed === '') {
        return 'U';
    }
    return strtoupper(mb_substr($trimmed, 0, 1, 'UTF-8'));
}
