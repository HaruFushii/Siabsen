<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/auth.php';

$action = trim((string)($_GET['action'] ?? 'me'));

if ($action === 'me') {
    $user = current_user();
    if (!$user) {
        api_json(['ok' => false, 'code' => 'UNAUTHENTICATED', 'error' => 'Silakan login terlebih dahulu.'], 401);
    }

    api_json([
        'ok' => true,
        'user' => [
            'id_pengguna' => $user['id_pengguna'],
            'username' => $user['username'],
            'nama' => $user['nama'],
            'initials' => user_initials($user['nama']),
            'role' => $user['role'],
            'active_portal' => $user['active_portal'],
            'allowed_portals' => $user['allowed_portals'],
            'portal_url' => portal_url($user['active_portal']),
            'portal_label' => portal_label($user['active_portal']),
            'must_change_password' => $user['must_change_password'],
            'nip' => $user['nip'],
            'walas_id_kelas' => $user['walas_id_kelas'],
            'walas_nama_kelas' => $user['walas_nama_kelas'],
            'nis' => $user['nis'],
            'id_kelas' => $user['id_kelas'],
            'nama_kelas' => $user['nama_kelas'],
            'jurusan' => $user['jurusan'],
        ],
    ]);
}

api_json(['ok' => false, 'error' => 'Action tidak dikenali.'], 404);
