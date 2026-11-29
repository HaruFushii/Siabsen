<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/auth.php';

$admin = api_require_auth(['admin'], false);
$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];
$resource = trim((string)($_GET['resource'] ?? ''));

function fetch_sekolah_data(PDO $pdo): array
{
    $jurusan = $pdo->query('SELECT id_jurusan AS id, nama_jurusan AS nama FROM jurusan ORDER BY nama_jurusan ASC')->fetchAll();
    $kelas = $pdo->query(
        'SELECT k.id_kelas AS id, k.nama_kelas AS nama, k.tingkat, k.jurusan, k.tahun_ajaran AS tahun,
                k.id_guru, g.nama_guru AS wali_kelas
         FROM kelas k
         LEFT JOIN guru g ON g.id_guru = k.id_guru
         ORDER BY FIELD(k.tingkat, "X", "XI", "XII"), k.nama_kelas ASC'
    )->fetchAll();
    $mapel = $pdo->query('SELECT id_mapel AS id, kode_mapel AS kode, nama_mapel AS nama FROM mata_pelajaran ORDER BY nama_mapel ASC')->fetchAll();

    foreach ($jurusan as &$j) {
        $j['id'] = (int)$j['id'];
    }
    foreach ($kelas as &$k) {
        $k['id'] = (int)$k['id'];
        $k['id_guru'] = $k['id_guru'] !== null ? (int)$k['id_guru'] : null;
    }
    foreach ($mapel as &$m) {
        $m['id'] = (int)$m['id'];
        $m['kode'] = $m['kode'] ?? '';
    }

    return ['jurusan' => $jurusan, 'kelas' => $kelas, 'mapel' => $mapel];
}

function fetch_guru_list(PDO $pdo): array
{
    $rows = $pdo->query(
        'SELECT g.id_guru, g.id_pengguna, g.nip, g.nama_guru, g.roles, g.jenis_kelamin,
                u.username, u.must_change_password,
                k.id_kelas AS walas_id_kelas, k.nama_kelas AS walas_kelas
         FROM guru g
         LEFT JOIN `user` u ON u.id_pengguna = g.id_pengguna
         LEFT JOIN kelas k ON k.id_guru = g.id_guru
         ORDER BY g.id_guru DESC'
    )->fetchAll();

    $jadwalRows = $pdo->query(
        'SELECT j.id_jadwal, j.id_guru, j.id_kelas, j.id_mapel, k.nama_kelas AS kelas, m.nama_mapel AS mapel
         FROM jadwal_mapel j
         JOIN kelas k ON k.id_kelas = j.id_kelas
         JOIN mata_pelajaran m ON m.id_mapel = j.id_mapel
         ORDER BY k.nama_kelas ASC, m.nama_mapel ASC'
    )->fetchAll();

    $assignmentsByGuru = [];
    foreach ($jadwalRows as $jr) {
        $gid = (int)$jr['id_guru'];
        $assignmentsByGuru[$gid][] = [
            'id_jadwal' => (int)$jr['id_jadwal'],
            'id_kelas' => (int)$jr['id_kelas'],
            'id_mapel' => (int)$jr['id_mapel'],
            'kelas' => $jr['kelas'],
            'mapel' => $jr['mapel'],
        ];
    }

    $out = [];
    foreach ($rows as $r) {
        $gid = (int)$r['id_guru'];
        $roles = parse_guru_roles($r['roles'] ?? '');
        $out[] = [
            'id' => $gid,
            'type' => 'guru',
            'code' => $r['nip'] ?? '',
            'name' => $r['nama_guru'],
            'gender' => $r['jenis_kelamin'] ?? 'L',
            'roles' => $roles,
            'role' => derive_guru_summary_role($roles),
            'walasIdKelas' => $r['walas_id_kelas'] !== null ? (int)$r['walas_id_kelas'] : null,
            'walasKelas' => $r['walas_kelas'] ?? '',
            'assignments' => $assignmentsByGuru[$gid] ?? [],
            'hasAccount' => $r['id_pengguna'] !== null,
            'username' => $r['username'] ?? '',
            'mustChangePassword' => $r['id_pengguna'] !== null ? (bool)$r['must_change_password'] : false,
        ];
    }
    return $out;
}

function fetch_siswa_list(PDO $pdo): array
{
    $rows = $pdo->query(
        'SELECT s.id_siswa, s.id_pengguna, s.id_kelas, s.nis, s.nama_siswa, s.jenis_kelamin,
                k.nama_kelas, k.jurusan, k.tingkat, k.tahun_ajaran,
                g.nama_guru AS wali_kelas,
                u.username, u.must_change_password
         FROM siswa s
         JOIN kelas k ON k.id_kelas = s.id_kelas
         LEFT JOIN guru g ON g.id_guru = k.id_guru
         LEFT JOIN `user` u ON u.id_pengguna = s.id_pengguna
         ORDER BY s.id_siswa DESC'
    )->fetchAll();

    $out = [];
    foreach ($rows as $r) {
        $out[] = [
            'id' => (int)$r['id_siswa'],
            'type' => 'siswa',
            'code' => $r['nis'],
            'name' => $r['nama_siswa'],
            'gender' => $r['jenis_kelamin'] ?? 'L',
            'id_kelas' => (int)$r['id_kelas'],
            'kelas' => $r['nama_kelas'],
            'jurusan' => $r['jurusan'],
            'tingkat' => $r['tingkat'],
            'wali' => $r['wali_kelas'] ?? '-',
            'role' => 'siswa',
            'hasAccount' => $r['id_pengguna'] !== null,
            'username' => $r['username'] ?? '',
            'mustChangePassword' => $r['id_pengguna'] !== null ? (bool)$r['must_change_password'] : false,
        ];
    }
    return $out;
}

try {
    if ($method === 'GET') {
        if ($resource === 'bootstrap' || $resource === 'all') {
            $sekolah = fetch_sekolah_data($pdo);
            $guru = fetch_guru_list($pdo);
            $siswa = fetch_siswa_list($pdo);
            api_json([
                'ok' => true,
                'admin' => ['nama' => $admin['nama'], 'username' => $admin['username']],
                'sekolah' => $sekolah,
                'guru' => $guru,
                'siswa' => $siswa,
            ]);
        }

        if ($resource === 'sekolah') {
            api_json(['ok' => true, 'sekolah' => fetch_sekolah_data($pdo)]);
        }

        if ($resource === 'guru') {
            api_json(['ok' => true, 'guru' => fetch_guru_list($pdo)]);
        }

        if ($resource === 'siswa' || $resource === 'kartu_siswa') {
            api_json([
                'ok' => true,
                'siswa' => fetch_siswa_list($pdo),
                'kelas' => fetch_sekolah_data($pdo)['kelas'],
            ]);
        }

        api_json(['ok' => false, 'error' => 'Resource tidak ditemukan.'], 404);
    }

    if ($method !== 'POST') {
        api_json(['ok' => false, 'error' => 'Method tidak didukung.'], 405);
    }

    $body = api_read_json();
    $op = trim((string)($body['op'] ?? 'save'));

    // =========================================================================
    // JURUSAN CRUD
    // =========================================================================
    if ($resource === 'jurusan') {
        if ($op === 'delete') {
            $id = (int)($body['id'] ?? 0);
            $st = $pdo->prepare('SELECT id_jurusan, nama_jurusan FROM jurusan WHERE id_jurusan = ?');
            $st->execute([$id]);
            $item = $st->fetch();
            if (!$item) {
                api_json(['ok' => false, 'error' => 'Data jurusan tidak ditemukan.'], 404);
            }
            $usedSt = $pdo->prepare('SELECT COUNT(*) FROM kelas WHERE jurusan = ?');
            $usedSt->execute([$item['nama_jurusan']]);
            $used = (int)$usedSt->fetchColumn();
            if ($used > 0) {
                api_json(['ok' => false, 'error' => '"' . $item['nama_jurusan'] . '" tidak bisa dihapus karena dipakai oleh ' . $used . ' kelas.'], 400);
            }
            $pdo->prepare('DELETE FROM jurusan WHERE id_jurusan = ?')->execute([$id]);
            api_json(['ok' => true, 'message' => 'Jurusan "' . $item['nama_jurusan'] . '" telah dihapus.']);
        }

        $id = (int)($body['id'] ?? 0);
        $nama = trim((string)($body['nama'] ?? ''));
        if ($nama === '') {
            api_json(['ok' => false, 'error' => 'Nama jurusan wajib diisi.'], 400);
        }

        $dup = $pdo->prepare('SELECT id_jurusan FROM jurusan WHERE LOWER(nama_jurusan) = LOWER(?) AND id_jurusan <> ?');
        $dup->execute([$nama, $id]);
        if ($dup->fetch()) {
            api_json(['ok' => false, 'error' => 'Jurusan "' . $nama . '" sudah ada.'], 400);
        }

        if ($id > 0) {
            $oldSt = $pdo->prepare('SELECT nama_jurusan FROM jurusan WHERE id_jurusan = ?');
            $oldSt->execute([$id]);
            $old = $oldSt->fetch();
            if (!$old) {
                api_json(['ok' => false, 'error' => 'Jurusan tidak ditemukan.'], 404);
            }
            $pdo->beginTransaction();
            $pdo->prepare('UPDATE jurusan SET nama_jurusan = ? WHERE id_jurusan = ?')->execute([$nama, $id]);
            $pdo->prepare('UPDATE kelas SET jurusan = ? WHERE jurusan = ?')->execute([$nama, $old['nama_jurusan']]);
            $pdo->commit();
            api_json(['ok' => true, 'message' => 'Jurusan "' . $nama . '" berhasil diperbarui.']);
        }

        $pdo->prepare('INSERT INTO jurusan (nama_jurusan) VALUES (?)')->execute([$nama]);
        api_json(['ok' => true, 'message' => 'Jurusan "' . $nama . '" berhasil ditambahkan.']);
    }

    // =========================================================================
    // KELAS CRUD
    // =========================================================================
    if ($resource === 'kelas') {
        if ($op === 'delete') {
            $id = (int)($body['id'] ?? 0);
            $st = $pdo->prepare('SELECT id_kelas, nama_kelas, id_guru FROM kelas WHERE id_kelas = ?');
            $st->execute([$id]);
            $item = $st->fetch();
            if (!$item) {
                api_json(['ok' => false, 'error' => 'Data kelas tidak ditemukan.'], 404);
            }
            $siswaCnt = (int)$pdo->query("SELECT COUNT(*) FROM siswa WHERE id_kelas = {$id}")->fetchColumn();
            $jadwalCnt = (int)$pdo->query("SELECT COUNT(*) FROM jadwal_mapel WHERE id_kelas = {$id}")->fetchColumn();
            $walasCnt = $item['id_guru'] !== null ? 1 : 0;
            $used = $siswaCnt + $jadwalCnt + $walasCnt;
            if ($used > 0) {
                api_json(['ok' => false, 'error' => '"' . $item['nama_kelas'] . '" tidak bisa dihapus karena masih dipakai oleh siswa/guru/jadwal.'], 400);
            }
            $pdo->prepare('DELETE FROM kelas WHERE id_kelas = ?')->execute([$id]);
            api_json(['ok' => true, 'message' => 'Kelas "' . $item['nama_kelas'] . '" telah dihapus.']);
        }

        $id = (int)($body['id'] ?? 0);
        $nama = trim((string)($body['nama'] ?? ''));
        $tingkat = (string)($body['tingkat'] ?? 'X');
        $jurusan = trim((string)($body['jurusan'] ?? ''));
        $tahun = trim((string)($body['tahun'] ?? '2025/2026')) ?: '2025/2026';

        if (!in_array($tingkat, ['X', 'XI', 'XII'], true)) {
            $tingkat = 'X';
        }
        if ($nama === '' || $jurusan === '') {
            api_json(['ok' => false, 'error' => 'Nama kelas dan jurusan wajib diisi.'], 400);
        }

        $dup = $pdo->prepare('SELECT id_kelas FROM kelas WHERE LOWER(nama_kelas) = LOWER(?) AND id_kelas <> ?');
        $dup->execute([$nama, $id]);
        if ($dup->fetch()) {
            api_json(['ok' => false, 'error' => 'Kelas "' . $nama . '" sudah ada.'], 400);
        }

        if ($id > 0) {
            $pdo->prepare('UPDATE kelas SET nama_kelas = ?, tingkat = ?, jurusan = ?, tahun_ajaran = ? WHERE id_kelas = ?')
                ->execute([$nama, $tingkat, $jurusan, $tahun, $id]);
            api_json(['ok' => true, 'message' => 'Kelas "' . $nama . '" berhasil diperbarui.']);
        }

        $pdo->prepare('INSERT INTO kelas (nama_kelas, tingkat, jurusan, tahun_ajaran) VALUES (?, ?, ?, ?)')
            ->execute([$nama, $tingkat, $jurusan, $tahun]);
        api_json(['ok' => true, 'message' => 'Kelas "' . $nama . '" berhasil ditambahkan.']);
    }

    // =========================================================================
    // MATA PELAJARAN CRUD
    // =========================================================================
    if ($resource === 'mapel') {
        if ($op === 'delete') {
            $id = (int)($body['id'] ?? 0);
            $st = $pdo->prepare('SELECT id_mapel, nama_mapel FROM mata_pelajaran WHERE id_mapel = ?');
            $st->execute([$id]);
            $item = $st->fetch();
            if (!$item) {
                api_json(['ok' => false, 'error' => 'Data mata pelajaran tidak ditemukan.'], 404);
            }
            $used = (int)$pdo->query("SELECT COUNT(*) FROM jadwal_mapel WHERE id_mapel = {$id}")->fetchColumn();
            if ($used > 0) {
                api_json(['ok' => false, 'error' => '"' . $item['nama_mapel'] . '" tidak bisa dihapus karena masih dipakai oleh ' . $used . ' penugasan guru.'], 400);
            }
            $pdo->prepare('DELETE FROM mata_pelajaran WHERE id_mapel = ?')->execute([$id]);
            api_json(['ok' => true, 'message' => 'Mata pelajaran "' . $item['nama_mapel'] . '" telah dihapus.']);
        }

        $id = (int)($body['id'] ?? 0);
        $kode = trim((string)($body['kode'] ?? ''));
        $nama = trim((string)($body['nama'] ?? ''));
        if ($nama === '') {
            api_json(['ok' => false, 'error' => 'Nama mata pelajaran wajib diisi.'], 400);
        }

        if ($kode !== '') {
            $dupKode = $pdo->prepare('SELECT id_mapel FROM mata_pelajaran WHERE LOWER(kode_mapel) = LOWER(?) AND id_mapel <> ?');
            $dupKode->execute([$kode, $id]);
            if ($dupKode->fetch()) {
                api_json(['ok' => false, 'error' => 'Kode mapel "' . $kode . '" sudah dipakai.'], 400);
            }
        }
        $dupNama = $pdo->prepare('SELECT id_mapel FROM mata_pelajaran WHERE LOWER(nama_mapel) = LOWER(?) AND id_mapel <> ?');
        $dupNama->execute([$nama, $id]);
        if ($dupNama->fetch()) {
            api_json(['ok' => false, 'error' => 'Mata pelajaran "' . $nama . '" sudah ada.'], 400);
        }

        $kodeDb = $kode === '' ? null : $kode;
        if ($id > 0) {
            $pdo->prepare('UPDATE mata_pelajaran SET kode_mapel = ?, nama_mapel = ? WHERE id_mapel = ?')
                ->execute([$kodeDb, $nama, $id]);
            api_json(['ok' => true, 'message' => 'Mata pelajaran "' . $nama . '" berhasil diperbarui.']);
        }

        $pdo->prepare('INSERT INTO mata_pelajaran (kode_mapel, nama_mapel) VALUES (?, ?)')->execute([$kodeDb, $nama]);
        api_json(['ok' => true, 'message' => 'Mata pelajaran "' . $nama . '" berhasil ditambahkan.']);
    }

    // =========================================================================
    // GURU CRUD
    // =========================================================================
    if ($resource === 'guru') {
        if ($op === 'delete') {
            $id = (int)($body['id'] ?? 0);
            $st = $pdo->prepare('SELECT id_guru, id_pengguna, nama_guru FROM guru WHERE id_guru = ?');
            $st->execute([$id]);
            $item = $st->fetch();
            if (!$item) {
                api_json(['ok' => false, 'error' => 'Data guru tidak ditemukan.'], 404);
            }
            $pdo->beginTransaction();
            $pdo->prepare('UPDATE kelas SET id_guru = NULL WHERE id_guru = ?')->execute([$id]);
            $pdo->prepare('DELETE FROM guru WHERE id_guru = ?')->execute([$id]);
            if ($item['id_pengguna'] !== null) {
                $pdo->prepare('DELETE FROM `user` WHERE id_pengguna = ?')->execute([(int)$item['id_pengguna']]);
            }
            $pdo->commit();
            api_json(['ok' => true, 'message' => 'Data guru "' . $item['nama_guru'] . '" telah dihapus.']);
        }

        $id = (int)($body['id'] ?? 0);
        $nip = trim((string)($body['code'] ?? ''));
        $name = trim((string)($body['name'] ?? ''));
        $gender = in_array(($body['gender'] ?? 'L'), ['L', 'P'], true) ? (string)$body['gender'] : 'L';
        $rawRoles = is_array($body['roles'] ?? null) ? $body['roles'] : [];
        $roles = array_values(array_intersect(VALID_GURU_ROLES, $rawRoles));
        $walasKelasNama = trim((string)($body['walasKelas'] ?? ''));
        $assignments = is_array($body['assignments'] ?? null) ? $body['assignments'] : [];
        $hasAccount = !empty($body['hasAccount']);
        $rawPassword = (string)($body['password'] ?? '');

        if ($name === '') {
            api_json(['ok' => false, 'error' => 'Nama guru wajib diisi.'], 400);
        }
        if (empty($roles)) {
            api_json(['ok' => false, 'error' => 'Pilih minimal 1 role untuk guru ini.'], 400);
        }

        $hasWalas = in_array('guru_walas', $roles, true);
        $hasMapel = in_array('guru_mapel', $roles, true);

        $walasIdKelas = null;
        if ($hasWalas) {
            if ($walasKelasNama === '') {
                api_json(['ok' => false, 'error' => 'Pilih kelas wali. Isi dulu kelas di menu Data Sekolah.'], 400);
            }
            $kst = $pdo->prepare('SELECT id_kelas, id_guru FROM kelas WHERE nama_kelas = ? LIMIT 1');
            $kst->execute([$walasKelasNama]);
            $kRow = $kst->fetch();
            if (!$kRow) {
                api_json(['ok' => false, 'error' => 'Kelas wali "' . $walasKelasNama . '" tidak ditemukan.'], 400);
            }
            if ($kRow['id_guru'] !== null && (int)$kRow['id_guru'] !== $id) {
                api_json(['ok' => false, 'error' => 'Kelas "' . $walasKelasNama . '" sudah memiliki Wali Kelas lain.'], 400);
            }
            $walasIdKelas = (int)$kRow['id_kelas'];
        }

        // Resolve assignment pairs to (id_kelas, id_mapel)
        $resolvedAssignments = [];
        if ($hasWalas || $hasMapel) {
            foreach ($assignments as $a) {
                $kName = trim((string)($a['kelas'] ?? ''));
                $mName = trim((string)($a['mapel'] ?? ''));
                if ($kName === '' || $mName === '') {
                    continue;
                }
                $kId = $pdo->prepare('SELECT id_kelas FROM kelas WHERE nama_kelas = ? LIMIT 1');
                $kId->execute([$kName]);
                $kidVal = $kId->fetchColumn();
                $mId = $pdo->prepare('SELECT id_mapel FROM mata_pelajaran WHERE nama_mapel = ? LIMIT 1');
                $mId->execute([$mName]);
                $midVal = $mId->fetchColumn();
                if ($kidVal && $midVal) {
                    $key = $kidVal . '-' . $midVal;
                    $resolvedAssignments[$key] = ['id_kelas' => (int)$kidVal, 'id_mapel' => (int)$midVal];
                }
            }
        }
        if ($hasMapel && empty($resolvedAssignments)) {
            api_json(['ok' => false, 'error' => 'Guru Mata Pelajaran wajib memiliki minimal 1 kelas & mapel.'], 400);
        }

        if ($nip !== '') {
            $dupNip = $pdo->prepare('SELECT id_guru FROM guru WHERE nip = ? AND id_guru <> ?');
            $dupNip->execute([$nip, $id]);
            if ($dupNip->fetch()) {
                api_json(['ok' => false, 'error' => 'NIP "' . $nip . '" sudah dipakai guru lain.'], 400);
            }
        }

        $existing = null;
        if ($id > 0) {
            $exSt = $pdo->prepare('SELECT id_guru, id_pengguna FROM guru WHERE id_guru = ?');
            $exSt->execute([$id]);
            $existing = $exSt->fetch();
            if (!$existing) {
                api_json(['ok' => false, 'error' => 'Data guru tidak ditemukan.'], 404);
            }
        }
        $existingUserId = $existing && $existing['id_pengguna'] !== null ? (int)$existing['id_pengguna'] : null;

        if ($hasAccount) {
            if ($nip === '') {
                api_json(['ok' => false, 'error' => 'NIP wajib diisi untuk membuat akun login guru (username = NIP).'], 400);
            }
            if ($existingUserId === null && trim($rawPassword) === '') {
                api_json(['ok' => false, 'error' => 'Password awal wajib diisi saat membuat akun login guru.'], 400);
            }
            if (trim($rawPassword) !== '' && strlen($rawPassword) < 4) {
                api_json(['ok' => false, 'error' => 'Password minimal 4 karakter.'], 400);
            }
            $dupUser = $pdo->prepare('SELECT id_pengguna FROM `user` WHERE username = ? AND id_pengguna <> ?');
            $dupUser->execute([$nip, $existingUserId ?? 0]);
            if ($dupUser->fetch()) {
                api_json(['ok' => false, 'error' => 'Username/NIP "' . $nip . '" sudah dipakai oleh akun lain.'], 400);
            }
        }

        $pdo->beginTransaction();

        // Sync user account
        $targetUserId = $existingUserId;
        if ($hasAccount) {
            if ($existingUserId !== null) {
                if (trim($rawPassword) !== '') {
                    // Admin mereset password -> wajib ganti password lagi saat login
                    $hash = password_hash($rawPassword, PASSWORD_DEFAULT);
                    $pdo->prepare('UPDATE `user` SET username = ?, password = ?, must_change_password = 1 WHERE id_pengguna = ?')
                        ->execute([$nip, $hash, $existingUserId]);
                } else {
                    $pdo->prepare('UPDATE `user` SET username = ? WHERE id_pengguna = ?')
                        ->execute([$nip, $existingUserId]);
                }
            } else {
                $hash = password_hash($rawPassword, PASSWORD_DEFAULT);
                $pdo->prepare('INSERT INTO `user` (username, password, role, must_change_password) VALUES (?, ?, ?, 1)')
                    ->execute([$nip, $hash, 'guru']);
                $targetUserId = (int)$pdo->lastInsertId();
            }
        } else {
            $targetUserId = null;
        }

        $rolesStr = implode(',', $roles);
        $nipDb = $nip === '' ? null : $nip;

        if ($id > 0) {
            $pdo->prepare('UPDATE guru SET id_pengguna = ?, nip = ?, nama_guru = ?, roles = ?, jenis_kelamin = ? WHERE id_guru = ?')
                ->execute([$targetUserId, $nipDb, $name, $rolesStr, $gender, $id]);
            if (!$hasAccount && $existingUserId !== null) {
                $pdo->prepare('DELETE FROM `user` WHERE id_pengguna = ?')->execute([$existingUserId]);
            }
            $guruId = $id;
            $msg = 'Data guru "' . $name . '" berhasil diperbarui.';
        } else {
            $pdo->prepare('INSERT INTO guru (id_pengguna, nip, nama_guru, roles, jenis_kelamin) VALUES (?, ?, ?, ?, ?)')
                ->execute([$targetUserId, $nipDb, $name, $rolesStr, $gender]);
            $guruId = (int)$pdo->lastInsertId();
            $msg = 'Guru "' . $name . '" berhasil ditambahkan.';
        }

        // Sync Wali Kelas on `kelas`
        $pdo->prepare('UPDATE kelas SET id_guru = NULL WHERE id_guru = ?')->execute([$guruId]);
        if ($hasWalas && $walasIdKelas !== null) {
            $pdo->prepare('UPDATE kelas SET id_guru = ? WHERE id_kelas = ?')->execute([$guruId, $walasIdKelas]);
        }

        // Sync jadwal_mapel incrementally so existing absensi_mapel isn't lost for unchanged pairs
        $curJadwalSt = $pdo->prepare('SELECT id_jadwal, id_kelas, id_mapel FROM jadwal_mapel WHERE id_guru = ?');
        $curJadwalSt->execute([$guruId]);
        $curMap = [];
        foreach ($curJadwalSt->fetchAll() as $cj) {
            $k = $cj['id_kelas'] . '-' . $cj['id_mapel'];
            $curMap[$k] = (int)$cj['id_jadwal'];
        }
        foreach ($curMap as $k => $jid) {
            if (!isset($resolvedAssignments[$k])) {
                $pdo->prepare('DELETE FROM jadwal_mapel WHERE id_jadwal = ?')->execute([$jid]);
            }
        }
        $insJadwal = $pdo->prepare(
            'INSERT INTO jadwal_mapel (id_kelas, id_mapel, id_guru, hari, jam_mulai, jam_selesai) VALUES (?, ?, ?, ?, ?, ?)'
        );
        foreach ($resolvedAssignments as $k => $pair) {
            if (!isset($curMap[$k])) {
                $insJadwal->execute([$pair['id_kelas'], $pair['id_mapel'], $guruId, 'Senin', '07:30:00', '09:00:00']);
            }
        }

        $pdo->commit();
        api_json(['ok' => true, 'message' => $msg]);
    }

    // =========================================================================
    // SISWA CRUD
    // =========================================================================
    if ($resource === 'siswa') {
        if ($op === 'delete') {
            $id = (int)($body['id'] ?? 0);
            $st = $pdo->prepare('SELECT id_siswa, id_pengguna, nama_siswa FROM siswa WHERE id_siswa = ?');
            $st->execute([$id]);
            $item = $st->fetch();
            if (!$item) {
                api_json(['ok' => false, 'error' => 'Data siswa tidak ditemukan.'], 404);
            }
            $pdo->beginTransaction();
            $pdo->prepare('DELETE FROM siswa WHERE id_siswa = ?')->execute([$id]);
            if ($item['id_pengguna'] !== null) {
                $pdo->prepare('DELETE FROM `user` WHERE id_pengguna = ?')->execute([(int)$item['id_pengguna']]);
            }
            $pdo->commit();
            api_json(['ok' => true, 'message' => 'Data siswa "' . $item['nama_siswa'] . '" telah dihapus.']);
        }

        $id = (int)($body['id'] ?? 0);
        $nis = trim((string)($body['code'] ?? ''));
        $name = trim((string)($body['name'] ?? ''));
        $gender = in_array(($body['gender'] ?? 'L'), ['L', 'P'], true) ? (string)$body['gender'] : 'L';
        $kelasNama = trim((string)($body['kelas'] ?? ''));
        $hasAccount = !empty($body['hasAccount']);
        $rawPassword = (string)($body['password'] ?? '');

        if ($nis === '' || $name === '') {
            api_json(['ok' => false, 'error' => 'NIS dan Nama siswa wajib diisi.'], 400);
        }
        if ($kelasNama === '') {
            api_json(['ok' => false, 'error' => 'Kelas wajib dipilih. Isi dulu kelas di menu Data Sekolah.'], 400);
        }

        $kst = $pdo->prepare('SELECT id_kelas FROM kelas WHERE nama_kelas = ? LIMIT 1');
        $kst->execute([$kelasNama]);
        $idKelas = $kst->fetchColumn();
        if (!$idKelas) {
            api_json(['ok' => false, 'error' => 'Kelas "' . $kelasNama . '" tidak ditemukan.'], 400);
        }

        $dupNis = $pdo->prepare('SELECT id_siswa FROM siswa WHERE nis = ? AND id_siswa <> ?');
        $dupNis->execute([$nis, $id]);
        if ($dupNis->fetch()) {
            api_json(['ok' => false, 'error' => 'NIS "' . $nis . '" sudah dipakai siswa lain.'], 400);
        }

        $existing = null;
        if ($id > 0) {
            $exSt = $pdo->prepare('SELECT id_siswa, id_pengguna FROM siswa WHERE id_siswa = ?');
            $exSt->execute([$id]);
            $existing = $exSt->fetch();
            if (!$existing) {
                api_json(['ok' => false, 'error' => 'Data siswa tidak ditemukan.'], 404);
            }
        }
        $existingUserId = $existing && $existing['id_pengguna'] !== null ? (int)$existing['id_pengguna'] : null;

        if ($hasAccount) {
            if ($existingUserId === null && trim($rawPassword) === '') {
                api_json(['ok' => false, 'error' => 'Password awal wajib diisi saat membuat akun login siswa.'], 400);
            }
            if (trim($rawPassword) !== '' && strlen($rawPassword) < 4) {
                api_json(['ok' => false, 'error' => 'Password minimal 4 karakter.'], 400);
            }
            $dupUser = $pdo->prepare('SELECT id_pengguna FROM `user` WHERE username = ? AND id_pengguna <> ?');
            $dupUser->execute([$nis, $existingUserId ?? 0]);
            if ($dupUser->fetch()) {
                api_json(['ok' => false, 'error' => 'Username/NIS "' . $nis . '" sudah dipakai oleh akun lain.'], 400);
            }
        }

        $pdo->beginTransaction();

        $targetUserId = $existingUserId;
        if ($hasAccount) {
            if ($existingUserId !== null) {
                if (trim($rawPassword) !== '') {
                    $hash = password_hash($rawPassword, PASSWORD_DEFAULT);
                    $pdo->prepare('UPDATE `user` SET username = ?, password = ?, must_change_password = 1 WHERE id_pengguna = ?')
                        ->execute([$nis, $hash, $existingUserId]);
                } else {
                    $pdo->prepare('UPDATE `user` SET username = ? WHERE id_pengguna = ?')
                        ->execute([$nis, $existingUserId]);
                }
            } else {
                $hash = password_hash($rawPassword, PASSWORD_DEFAULT);
                $pdo->prepare('INSERT INTO `user` (username, password, role, must_change_password) VALUES (?, ?, ?, 1)')
                    ->execute([$nis, $hash, 'siswa']);
                $targetUserId = (int)$pdo->lastInsertId();
            }
        } else {
            $targetUserId = null;
        }

        if ($id > 0) {
            $pdo->prepare('UPDATE siswa SET id_pengguna = ?, id_kelas = ?, nis = ?, nama_siswa = ?, jenis_kelamin = ? WHERE id_siswa = ?')
                ->execute([$targetUserId, (int)$idKelas, $nis, $name, $gender, $id]);
            if (!$hasAccount && $existingUserId !== null) {
                $pdo->prepare('DELETE FROM `user` WHERE id_pengguna = ?')->execute([$existingUserId]);
            }
            $msg = 'Data siswa "' . $name . '" berhasil diperbarui.';
        } else {
            $pdo->prepare('INSERT INTO siswa (id_pengguna, id_kelas, nis, nama_siswa, jenis_kelamin) VALUES (?, ?, ?, ?, ?)')
                ->execute([$targetUserId, (int)$idKelas, $nis, $name, $gender]);
            $msg = 'Siswa "' . $name . '" berhasil ditambahkan.';
        }

        $pdo->commit();
        api_json(['ok' => true, 'message' => $msg]);
    }

    api_json(['ok' => false, 'error' => 'Resource tidak dikenali.'], 404);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    api_json(['ok' => false, 'error' => 'Kesalahan server: ' . $e->getMessage()], 500);
}
