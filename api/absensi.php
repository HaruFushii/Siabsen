<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/auth.php';

// Semua akses absensi (melakukan & melihat) mewajibkan login guru/siswa DAN sudah mengganti password default dari admin!
$user = api_require_auth(['guru_walas', 'guru_bk', 'guru_mapel', 'siswa'], true);
$pdo = db();
$portal = $user['active_portal'];
$method = $_SERVER['REQUEST_METHOD'];
$action = trim((string)($_GET['action'] ?? ''));

function get_guru_accessible_harian_kelas(PDO $pdo, array $user): array
{
    $portal = $user['active_portal'];
    if ($portal === 'guru_bk') {
        return $pdo->query('SELECT id_kelas, nama_kelas, jurusan FROM kelas ORDER BY nama_kelas ASC')->fetchAll();
    }
    if ($portal === 'guru_walas' && $user['walas_id_kelas']) {
        $st = $pdo->prepare('SELECT id_kelas, nama_kelas, jurusan FROM kelas WHERE id_kelas = ?');
        $st->execute([$user['walas_id_kelas']]);
        return $st->fetchAll();
    }
    return [];
}

function get_guru_jadwal(PDO $pdo, array $user, bool $includeWalasAllMapel = false): array
{
    $portal = $user['active_portal'];
    $idGuru = (int)$user['id_guru'];

    if ($portal === 'guru_walas' && $includeWalasAllMapel && $user['walas_id_kelas']) {
        $st = $pdo->prepare(
            'SELECT j.id_jadwal, j.id_kelas, j.id_mapel, j.id_guru, k.nama_kelas, m.nama_mapel
             FROM jadwal_mapel j
             JOIN kelas k ON k.id_kelas = j.id_kelas
             JOIN mata_pelajaran m ON m.id_mapel = j.id_mapel
             WHERE j.id_guru = ? OR j.id_kelas = ?
             ORDER BY k.nama_kelas ASC, m.nama_mapel ASC'
        );
        $st->execute([$idGuru, (int)$user['walas_id_kelas']]);
        return $st->fetchAll();
    }

    $st = $pdo->prepare(
        'SELECT j.id_jadwal, j.id_kelas, j.id_mapel, j.id_guru, k.nama_kelas, m.nama_mapel
         FROM jadwal_mapel j
         JOIN kelas k ON k.id_kelas = j.id_kelas
         JOIN mata_pelajaran m ON m.id_mapel = j.id_mapel
         WHERE j.id_guru = ?
         ORDER BY k.nama_kelas ASC, m.nama_mapel ASC'
    );
    $st->execute([$idGuru]);
    return $st->fetchAll();
}

function check_harian_kelas_allowed(PDO $pdo, array $user, int $idKelas): bool
{
    foreach (get_guru_accessible_harian_kelas($pdo, $user) as $k) {
        if ((int)$k['id_kelas'] === $idKelas) {
            return true;
        }
    }
    return false;
}

try {
    // =========================================================================
    // META (PROFIL + KELAS + MAPEL SESUAI ROLE)
    // =========================================================================
    if ($method === 'GET' && $action === 'meta') {
        if ($portal === 'siswa') {
            $st = $pdo->prepare(
                'SELECT DISTINCT m.id_mapel, m.nama_mapel
                 FROM jadwal_mapel j
                 JOIN mata_pelajaran m ON m.id_mapel = j.id_mapel
                 WHERE j.id_kelas = ?
                 ORDER BY m.nama_mapel ASC'
            );
            $st->execute([(int)$user['id_kelas']]);
            api_json([
                'ok' => true,
                'profile' => [
                    'nama' => $user['nama'],
                    'nis' => $user['nis'],
                    'id_kelas' => $user['id_kelas'],
                    'kelas' => $user['nama_kelas'],
                    'jurusan' => $user['jurusan'],
                ],
                'mapel' => $st->fetchAll(),
            ]);
        }

        $harianKelas = get_guru_accessible_harian_kelas($pdo, $user);
        $jadwalOwn = get_guru_jadwal($pdo, $user, false);
        $jadwalRekap = get_guru_jadwal($pdo, $user, true);

        api_json([
            'ok' => true,
            'profile' => [
                'id_guru' => $user['id_guru'],
                'nama' => $user['nama'],
                'nip' => $user['nip'] ?? '-',
                'portal' => $portal,
                'walas_id_kelas' => $user['walas_id_kelas'],
                'walas_kelas' => $user['walas_nama_kelas'] ?? '-',
            ],
            'harian_kelas' => $harianKelas,
            'jadwal' => $jadwalOwn,
            'jadwal_rekap' => $jadwalRekap,
        ]);
    }

    // =========================================================================
    // DASHBOARD (STATISTIK + CHART REAL DARI DB)
    // =========================================================================
    if ($method === 'GET' && $action === 'dashboard') {
        $today = date('Y-m-d');
        $year = (int)($_GET['tahun'] ?? date('Y'));
        $filterKelas = (int)($_GET['id_kelas'] ?? 0);

        if ($portal === 'siswa') {
            $idSiswa = (int)$user['id_siswa'];
            $st = $pdo->prepare(
                'SELECT status, COUNT(*) AS cnt FROM absensi_harian WHERE id_siswa = ? GROUP BY status'
            );
            $st->execute([$idSiswa]);
            $counts = ['Hadir' => 0, 'Terlambat' => 0, 'Sakit' => 0, 'Izin' => 0, 'Alpa' => 0];
            foreach ($st->fetchAll() as $row) {
                $counts[$row['status']] = (int)$row['cnt'];
            }
            $totalRec = array_sum($counts);
            $hadirAll = $counts['Hadir'] + $counts['Terlambat'];
            $persen = $totalRec > 0 ? (int)round(($hadirAll / $totalRec) * 100) : 0;

            $mSt = $pdo->prepare(
                'SELECT MONTH(tanggal) AS bln,
                        SUM(CASE WHEN status = "Hadir" THEN 1 ELSE 0 END) AS tepat,
                        SUM(CASE WHEN status = "Terlambat" THEN 1 ELSE 0 END) AS telat,
                        COUNT(*) AS total
                 FROM absensi_harian
                 WHERE id_siswa = ? AND YEAR(tanggal) = ?
                 GROUP BY MONTH(tanggal)'
            );
            $mSt->execute([$idSiswa, $year]);
            $chartKehadiran = array_fill(0, 12, 0);
            $chartTepat = array_fill(0, 12, 0);
            $chartTelat = array_fill(0, 12, 0);
            foreach ($mSt->fetchAll() as $mr) {
                $idx = (int)$mr['bln'] - 1;
                $tot = (int)$mr['total'];
                $tepat = (int)$mr['tepat'];
                $telat = (int)$mr['telat'];
                $chartTepat[$idx] = $tepat;
                $chartTelat[$idx] = $telat;
                $chartKehadiran[$idx] = $tot > 0 ? (int)round((($tepat + $telat) / $tot) * 100) : 0;
            }

            api_json([
                'ok' => true,
                'portal' => 'siswa',
                'stats' => [
                    'alpa' => $counts['Alpa'],
                    'sakit' => $counts['Sakit'],
                    'izin' => $counts['Izin'],
                    'kehadiran_persen' => $persen,
                    'terlambat' => $counts['Terlambat'],
                ],
                'chart_kehadiran' => $chartKehadiran,
                'chart_kedatangan' => ['tepat' => $chartTepat, 'telat' => $chartTelat],
            ]);
        }

        if ($portal === 'guru_bk') {
            $kelasList = get_guru_accessible_harian_kelas($pdo, $user);
            $todaySt = $pdo->prepare(
                'SELECT SUM(CASE WHEN status = "Hadir" THEN 1 ELSE 0 END) AS tepat,
                        SUM(CASE WHEN status = "Terlambat" THEN 1 ELSE 0 END) AS telat
                 FROM absensi_harian WHERE tanggal = ?'
            );
            $todaySt->execute([$today]);
            $tRow = $todaySt->fetch();

            $sql = 'SELECT MONTH(ah.tanggal) AS bln,
                           SUM(CASE WHEN ah.status = "Hadir" THEN 1 ELSE 0 END) AS tepat,
                           SUM(CASE WHEN ah.status = "Terlambat" THEN 1 ELSE 0 END) AS telat
                    FROM absensi_harian ah
                    JOIN siswa s ON s.id_siswa = ah.id_siswa
                    WHERE YEAR(ah.tanggal) = ?';
            $params = [$year];
            if ($filterKelas > 0) {
                $sql .= ' AND s.id_kelas = ?';
                $params[] = $filterKelas;
            }
            $sql .= ' GROUP BY MONTH(ah.tanggal)';
            $mSt = $pdo->prepare($sql);
            $mSt->execute($params);
            $tepatArr = array_fill(0, 12, 0);
            $telatArr = array_fill(0, 12, 0);
            foreach ($mSt->fetchAll() as $mr) {
                $idx = (int)$mr['bln'] - 1;
                $tepatArr[$idx] = (int)$mr['tepat'];
                $telatArr[$idx] = (int)$mr['telat'];
            }

            api_json([
                'ok' => true,
                'portal' => 'guru_bk',
                'kelas' => $kelasList,
                'stats' => [
                    'tepat_waktu' => (int)($tRow['tepat'] ?? 0),
                    'terlambat' => (int)($tRow['telat'] ?? 0),
                ],
                'chart_kedatangan' => ['tepat' => $tepatArr, 'telat' => $telatArr],
            ]);
        }

        if ($portal === 'guru_walas') {
            $kelasList = get_guru_accessible_harian_kelas($pdo, $user);
            $walasIdKelas = $user['walas_id_kelas'] ? (int)$user['walas_id_kelas'] : 0;
            $targetKelas = ($filterKelas > 0 && $filterKelas === $walasIdKelas) ? $filterKelas : $walasIdKelas;

            $counts = ['Hadir' => 0, 'Terlambat' => 0, 'Sakit' => 0, 'Izin' => 0, 'Alpa' => 0];
            $chartKehadiran = array_fill(0, 12, 0);

            if ($targetKelas > 0) {
                $todaySt = $pdo->prepare(
                    'SELECT ah.status, COUNT(*) AS cnt
                     FROM absensi_harian ah
                     JOIN siswa s ON s.id_siswa = ah.id_siswa
                     WHERE s.id_kelas = ? AND ah.tanggal = ?
                     GROUP BY ah.status'
                );
                $todaySt->execute([$targetKelas, $today]);
                foreach ($todaySt->fetchAll() as $r) {
                    $counts[$r['status']] = (int)$r['cnt'];
                }

                $mSt = $pdo->prepare(
                    'SELECT MONTH(ah.tanggal) AS bln,
                            SUM(CASE WHEN ah.status IN ("Hadir","Terlambat") THEN 1 ELSE 0 END) AS hadir,
                            COUNT(*) AS total
                     FROM absensi_harian ah
                     JOIN siswa s ON s.id_siswa = ah.id_siswa
                     WHERE s.id_kelas = ? AND YEAR(ah.tanggal) = ?
                     GROUP BY MONTH(ah.tanggal)'
                );
                $mSt->execute([$targetKelas, $year]);
                foreach ($mSt->fetchAll() as $mr) {
                    $idx = (int)$mr['bln'] - 1;
                    $tot = (int)$mr['total'];
                    $chartKehadiran[$idx] = $tot > 0 ? (int)round(((int)$mr['hadir'] / $tot) * 100) : 0;
                }
            }
            $totToday = array_sum($counts);
            $persenToday = $totToday > 0 ? (int)round((($counts['Hadir'] + $counts['Terlambat']) / $totToday) * 100) : 0;

            api_json([
                'ok' => true,
                'portal' => 'guru_walas',
                'kelas' => $kelasList,
                'stats' => [
                    'alpa' => $counts['Alpa'],
                    'sakit' => $counts['Sakit'],
                    'izin' => $counts['Izin'],
                    'kehadiran_persen' => $persenToday,
                    'terlambat' => $counts['Terlambat'],
                ],
                'chart_kehadiran' => $chartKehadiran,
            ]);
        }

        // guru_mapel
        $jadwal = get_guru_jadwal($pdo, $user, false);
        $kelasMap = [];
        $jadwalIds = [];
        foreach ($jadwal as $j) {
            $kelasMap[(int)$j['id_kelas']] = ['id_kelas' => (int)$j['id_kelas'], 'nama_kelas' => $j['nama_kelas']];
            $jadwalIds[] = (int)$j['id_jadwal'];
        }
        $kelasList = array_values($kelasMap);

        $counts = ['Hadir' => 0, 'Sakit' => 0, 'Izin' => 0, 'Alpa' => 0];
        $chartKehadiran = array_fill(0, 12, 0);

        if (!empty($jadwalIds)) {
            $in = implode(',', array_fill(0, count($jadwalIds), '?'));
            $todaySt = $pdo->prepare(
                "SELECT status, COUNT(*) AS cnt FROM absensi_mapel WHERE id_jadwal IN ($in) AND tanggal = ? GROUP BY status"
            );
            $todaySt->execute([...$jadwalIds, $today]);
            foreach ($todaySt->fetchAll() as $r) {
                $counts[$r['status']] = (int)$r['cnt'];
            }

            $sql = "SELECT MONTH(am.tanggal) AS bln,
                           SUM(CASE WHEN am.status = 'Hadir' THEN 1 ELSE 0 END) AS hadir,
                           COUNT(*) AS total
                    FROM absensi_mapel am
                    JOIN jadwal_mapel j ON j.id_jadwal = am.id_jadwal
                    WHERE am.id_jadwal IN ($in) AND YEAR(am.tanggal) = ?";
            $params = [...$jadwalIds, $year];
            if ($filterKelas > 0 && isset($kelasMap[$filterKelas])) {
                $sql .= ' AND j.id_kelas = ?';
                $params[] = $filterKelas;
            }
            $sql .= ' GROUP BY MONTH(am.tanggal)';
            $mSt = $pdo->prepare($sql);
            $mSt->execute($params);
            foreach ($mSt->fetchAll() as $mr) {
                $idx = (int)$mr['bln'] - 1;
                $tot = (int)$mr['total'];
                $chartKehadiran[$idx] = $tot > 0 ? (int)round(((int)$mr['hadir'] / $tot) * 100) : 0;
            }
        }

        api_json([
            'ok' => true,
            'portal' => 'guru_mapel',
            'kelas' => $kelasList,
            'stats' => [
                'alpa' => $counts['Alpa'],
                'sakit' => $counts['Sakit'],
                'izin' => $counts['Izin'],
            ],
            'chart_kehadiran' => $chartKehadiran,
        ]);
    }

    // =========================================================================
    // INPUT ABSEN KEDATANGAN (GURU BK & GURU WALAS)
    // =========================================================================
    if ($method === 'GET' && $action === 'harian_form') {
        if (!in_array($portal, ['guru_bk', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak memiliki akses absen kedatangan.'], 403);
        }
        $idKelas = (int)($_GET['id_kelas'] ?? 0);
        $tanggal = trim((string)($_GET['tanggal'] ?? date('Y-m-d')));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            $tanggal = date('Y-m-d');
        }
        if ($idKelas <= 0 || !check_harian_kelas_allowed($pdo, $user, $idKelas)) {
            api_json(['ok' => true, 'siswa' => [], 'tanggal' => $tanggal]);
        }

        $st = $pdo->prepare(
            'SELECT s.id_siswa, s.nis, s.nama_siswa, ah.status, ah.menit_terlambat
             FROM siswa s
             LEFT JOIN absensi_harian ah ON ah.id_siswa = s.id_siswa AND ah.tanggal = ?
             WHERE s.id_kelas = ?
             ORDER BY s.nama_siswa ASC'
        );
        $st->execute([$tanggal, $idKelas]);
        api_json(['ok' => true, 'tanggal' => $tanggal, 'siswa' => $st->fetchAll()]);
    }

    if ($method === 'POST' && $action === 'harian_save') {
        if (!in_array($portal, ['guru_bk', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak memiliki akses absen kedatangan.'], 403);
        }
        $body = api_read_json();
        $idKelas = (int)($body['id_kelas'] ?? 0);
        $tanggal = trim((string)($body['tanggal'] ?? date('Y-m-d')));
        $items = is_array($body['items'] ?? null) ? $body['items'] : [];

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            api_json(['ok' => false, 'error' => 'Format tanggal tidak valid.'], 400);
        }
        if ($idKelas <= 0 || !check_harian_kelas_allowed($pdo, $user, $idKelas)) {
            api_json(['ok' => false, 'error' => 'Anda tidak memiliki akses ke kelas ini.'], 403);
        }
        if (empty($items)) {
            api_json(['ok' => false, 'error' => 'Tidak ada data absensi siswa untuk disimpan.'], 400);
        }

        $validStatus = ['H' => 'Hadir', 'T' => 'Terlambat', 'S' => 'Sakit', 'I' => 'Izin', 'A' => 'Alpa',
                        'Hadir' => 'Hadir', 'Terlambat' => 'Terlambat', 'Sakit' => 'Sakit', 'Izin' => 'Izin', 'Alpa' => 'Alpa'];

        $checkSiswa = $pdo->prepare('SELECT id_siswa FROM siswa WHERE id_siswa = ? AND id_kelas = ?');
        $upsert = $pdo->prepare(
            'INSERT INTO absensi_harian (id_guru, id_siswa, tanggal, status, menit_terlambat)
             VALUES (?, ?, ?, ?, 0)
             ON DUPLICATE KEY UPDATE id_guru = VALUES(id_guru), status = VALUES(status)'
        );

        $pdo->beginTransaction();
        $saved = 0;
        foreach ($items as $item) {
            $idSiswa = (int)($item['id_siswa'] ?? 0);
            $rawSt = (string)($item['status'] ?? '');
            if ($idSiswa <= 0 || !isset($validStatus[$rawSt])) {
                continue;
            }
            $checkSiswa->execute([$idSiswa, $idKelas]);
            if (!$checkSiswa->fetch()) {
                continue;
            }
            $upsert->execute([(int)$user['id_guru'], $idSiswa, $tanggal, $validStatus[$rawSt]]);
            $saved++;
        }
        $pdo->commit();

        api_json(['ok' => true, 'message' => "Absensi kedatangan berhasil disimpan untuk {$saved} siswa."]);
    }

    // =========================================================================
    // INPUT ABSEN MAPEL (GURU MAPEL & GURU WALAS)
    // =========================================================================
    if ($method === 'GET' && $action === 'mapel_form') {
        if (!in_array($portal, ['guru_mapel', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak memiliki akses absen mapel.'], 403);
        }
        $idJadwal = (int)($_GET['id_jadwal'] ?? 0);
        $tanggal = trim((string)($_GET['tanggal'] ?? date('Y-m-d')));
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            $tanggal = date('Y-m-d');
        }
        $jadwal = get_guru_jadwal($pdo, $user, false);
        $found = null;
        foreach ($jadwal as $j) {
            if ((int)$j['id_jadwal'] === $idJadwal) {
                $found = $j;
                break;
            }
        }
        if (!$found) {
            api_json(['ok' => true, 'siswa' => [], 'tanggal' => $tanggal]);
        }

        $st = $pdo->prepare(
            'SELECT s.id_siswa, s.nis, s.nama_siswa, am.status
             FROM siswa s
             LEFT JOIN absensi_mapel am ON am.id_siswa = s.id_siswa AND am.id_jadwal = ? AND am.tanggal = ?
             WHERE s.id_kelas = ?
             ORDER BY s.nama_siswa ASC'
        );
        $st->execute([$idJadwal, $tanggal, (int)$found['id_kelas']]);
        api_json(['ok' => true, 'tanggal' => $tanggal, 'siswa' => $st->fetchAll()]);
    }

    if ($method === 'POST' && $action === 'mapel_save') {
        if (!in_array($portal, ['guru_mapel', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak memiliki akses absen mapel.'], 403);
        }
        $body = api_read_json();
        $idJadwal = (int)($body['id_jadwal'] ?? 0);
        $tanggal = trim((string)($body['tanggal'] ?? date('Y-m-d')));
        $items = is_array($body['items'] ?? null) ? $body['items'] : [];

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            api_json(['ok' => false, 'error' => 'Format tanggal tidak valid.'], 400);
        }

        $jadwal = get_guru_jadwal($pdo, $user, false);
        $found = null;
        foreach ($jadwal as $j) {
            if ((int)$j['id_jadwal'] === $idJadwal) {
                $found = $j;
                break;
            }
        }
        if (!$found) {
            api_json(['ok' => false, 'error' => 'Anda tidak memiliki akses pada jadwal kelas/mapel ini.'], 403);
        }

        $validStatus = ['H' => 'Hadir', 'S' => 'Sakit', 'I' => 'Izin', 'A' => 'Alpa',
                        'Hadir' => 'Hadir', 'Sakit' => 'Sakit', 'Izin' => 'Izin', 'Alpa' => 'Alpa'];

        $checkSiswa = $pdo->prepare('SELECT id_siswa FROM siswa WHERE id_siswa = ? AND id_kelas = ?');
        $upsert = $pdo->prepare(
            'INSERT INTO absensi_mapel (id_jadwal, id_siswa, tanggal, status)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE status = VALUES(status)'
        );

        $pdo->beginTransaction();
        $saved = 0;
        foreach ($items as $item) {
            $idSiswa = (int)($item['id_siswa'] ?? 0);
            $rawSt = (string)($item['status'] ?? '');
            if ($idSiswa <= 0 || !isset($validStatus[$rawSt])) {
                continue;
            }
            $checkSiswa->execute([$idSiswa, (int)$found['id_kelas']]);
            if (!$checkSiswa->fetch()) {
                continue;
            }
            $upsert->execute([$idJadwal, $idSiswa, $tanggal, $validStatus[$rawSt]]);
            $saved++;
        }
        $pdo->commit();

        api_json(['ok' => true, 'message' => "Absensi mapel berhasil disimpan untuk {$saved} siswa."]);
    }

    // =========================================================================
    // REKAP KEDATANGAN KELAS (GURU BK & GURU WALAS)
    // =========================================================================
    if ($method === 'GET' && $action === 'rekap_harian') {
        if (!in_array($portal, ['guru_bk', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak memiliki akses rekap kedatangan.'], 403);
        }
        $idKelas = (int)($_GET['id_kelas'] ?? 0);
        $bulan = (int)($_GET['bulan'] ?? (date('n') - 1)); // 0..11 from JS
        $tahun = (int)($_GET['tahun'] ?? date('Y'));
        $monthNum = $bulan + 1;

        if ($idKelas <= 0 || !check_harian_kelas_allowed($pdo, $user, $idKelas)) {
            api_json(['ok' => true, 'days_in_month' => cal_days_in_month(CAL_GREGORIAN, max(1, min(12, $monthNum)), $tahun), 'rows' => []]);
        }

        $daysInMonth = cal_days_in_month(CAL_GREGORIAN, max(1, min(12, $monthNum)), $tahun);
        $siswaSt = $pdo->prepare('SELECT id_siswa, nis, nama_siswa FROM siswa WHERE id_kelas = ? ORDER BY nama_siswa ASC');
        $siswaSt->execute([$idKelas]);
        $siswaList = $siswaSt->fetchAll();

        $absSt = $pdo->prepare(
            'SELECT ah.id_siswa, DAY(ah.tanggal) AS hari, ah.status, ah.menit_terlambat
             FROM absensi_harian ah
             JOIN siswa s ON s.id_siswa = ah.id_siswa
             WHERE s.id_kelas = ? AND MONTH(ah.tanggal) = ? AND YEAR(ah.tanggal) = ?'
        );
        $absSt->execute([$idKelas, $monthNum, $tahun]);
        $map = [];
        foreach ($absSt->fetchAll() as $a) {
            $map[(int)$a['id_siswa']][(int)$a['hari']] = $a['status'];
        }

        $rows = [];
        foreach ($siswaList as $s) {
            $sid = (int)$s['id_siswa'];
            $days = $map[$sid] ?? [];
            $rows[] = [
                'id_siswa' => $sid,
                'nis' => $s['nis'],
                'nama' => $s['nama_siswa'],
                'days' => $days,
            ];
        }

        api_json(['ok' => true, 'days_in_month' => $daysInMonth, 'bulan' => $bulan, 'tahun' => $tahun, 'rows' => $rows]);
    }

    // =========================================================================
    // REKAP MAPEL (GURU MAPEL & GURU WALAS)
    // =========================================================================
    if ($method === 'GET' && $action === 'rekap_mapel') {
        if (!in_array($portal, ['guru_mapel', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak memiliki akses rekap mapel.'], 403);
        }
        $idJadwal = (int)($_GET['id_jadwal'] ?? 0);
        $bulan = (int)($_GET['bulan'] ?? (date('n') - 1));
        $tahun = (int)($_GET['tahun'] ?? date('Y'));
        $monthNum = $bulan + 1;

        $allowedJadwal = get_guru_jadwal($pdo, $user, true);
        $found = null;
        foreach ($allowedJadwal as $j) {
            if ((int)$j['id_jadwal'] === $idJadwal) {
                $found = $j;
                break;
            }
        }
        if (!$found) {
            api_json(['ok' => true, 'dates' => [], 'rows' => []]);
        }

        $siswaSt = $pdo->prepare('SELECT id_siswa, nis, nama_siswa FROM siswa WHERE id_kelas = ? ORDER BY nama_siswa ASC');
        $siswaSt->execute([(int)$found['id_kelas']]);
        $siswaList = $siswaSt->fetchAll();

        $absSt = $pdo->prepare(
            'SELECT id_siswa, tanggal, status
             FROM absensi_mapel
             WHERE id_jadwal = ? AND MONTH(tanggal) = ? AND YEAR(tanggal) = ?
             ORDER BY tanggal ASC'
        );
        $absSt->execute([$idJadwal, $monthNum, $tahun]);
        $datesSet = [];
        $map = [];
        foreach ($absSt->fetchAll() as $a) {
            $tgl = $a['tanggal'];
            $datesSet[$tgl] = true;
            $map[(int)$a['id_siswa']][$tgl] = $a['status'];
        }
        $dates = array_keys($datesSet);

        $rows = [];
        foreach ($siswaList as $s) {
            $sid = (int)$s['id_siswa'];
            $rows[] = [
                'id_siswa' => $sid,
                'nis' => $s['nis'],
                'nama' => $s['nama_siswa'],
                'records' => $map[$sid] ?? [],
            ];
        }

        api_json(['ok' => true, 'dates' => $dates, 'rows' => $rows]);
    }

    // =========================================================================
    // QR SCAN (MASUK / PULANG / MAPEL) & LOG HARIAN
    // =========================================================================
    if ($method === 'GET' && $action === 'scan_log') {
        if (!in_array($portal, ['guru_bk', 'guru_walas', 'guru_mapel'], true)) {
            api_json(['ok' => false, 'error' => 'Akses ditolak.'], 403);
        }
        $today = date('Y-m-d');
        $mode = trim((string)($_GET['mode'] ?? 'harian'));

        if ($mode === 'mapel') {
            if (!in_array($portal, ['guru_mapel', 'guru_walas'], true)) {
                api_json(['ok' => false, 'error' => 'Role Anda tidak dapat mengakses log scan mapel.'], 403);
            }
            $idJadwal = (int)($_GET['id_jadwal'] ?? 0);
            $jadwal = get_guru_jadwal($pdo, $user, false);
            $validIds = array_map(fn($j) => (int)$j['id_jadwal'], $jadwal);
            if ($idJadwal > 0 && !in_array($idJadwal, $validIds, true)) {
                api_json(['ok' => true, 'items' => []]);
            }
            $targetIds = $idJadwal > 0 ? [$idJadwal] : $validIds;
            if (empty($targetIds)) {
                api_json(['ok' => true, 'items' => []]);
            }
            $in = implode(',', array_fill(0, count($targetIds), '?'));
            $st = $pdo->prepare(
                "SELECT am.id_absen_mapel, s.nis, s.nama_siswa AS nama, k.nama_kelas AS kelas,
                        m.nama_mapel AS mapel, COALESCE(am.jam_ke, '-') AS jamKe,
                        DATE_FORMAT(COALESCE(am.waktu_scan, '00:00:00'), '%H:%i') AS jam, am.status
                 FROM absensi_mapel am
                 JOIN siswa s ON s.id_siswa = am.id_siswa
                 JOIN jadwal_mapel j ON j.id_jadwal = am.id_jadwal
                 JOIN kelas k ON k.id_kelas = j.id_kelas
                 JOIN mata_pelajaran m ON m.id_mapel = j.id_mapel
                 WHERE am.id_jadwal IN ($in) AND am.tanggal = ?
                 ORDER BY am.id_absen_mapel DESC"
            );
            $st->execute([...$targetIds, $today]);
            api_json(['ok' => true, 'items' => $st->fetchAll()]);
        }

        // Harian log (masuk & pulang)
        if (!in_array($portal, ['guru_bk', 'guru_walas'], true)) {
            api_json(['ok' => false, 'error' => 'Role Anda tidak dapat mengakses log scan harian.'], 403);
        }

        $sql = 'SELECT ah.id_absen_harian, s.nis, s.nama_siswa AS nama, k.nama_kelas AS kelas, k.jurusan,
                       ah.status, ah.menit_terlambat,
                       DATE_FORMAT(kd.jam_datang, "%H:%i") AS jam_datang,
                       DATE_FORMAT(kp.jam_pulang, "%H:%i") AS jam_pulang
                FROM absensi_harian ah
                JOIN siswa s ON s.id_siswa = ah.id_siswa
                JOIN kelas k ON k.id_kelas = s.id_kelas
                LEFT JOIN kedatangan kd ON kd.id_absen_harian = ah.id_absen_harian
                LEFT JOIN kepulangan kp ON kp.id_absen_harian = ah.id_absen_harian
                WHERE ah.tanggal = ? AND (kd.id_kedatangan IS NOT NULL OR kp.id_kepulangan IS NOT NULL)';
        $params = [$today];
        if ($portal === 'guru_walas') {
            if (!$user['walas_id_kelas']) {
                api_json(['ok' => true, 'items' => []]);
            }
            $sql .= ' AND s.id_kelas = ?';
            $params[] = (int)$user['walas_id_kelas'];
        }
        $sql .= ' ORDER BY ah.id_absen_harian DESC';
        $st = $pdo->prepare($sql);
        $st->execute($params);

        $items = [];
        foreach ($st->fetchAll() as $r) {
            if ($r['jam_pulang'] !== null) {
                $items[] = [
                    'nis' => $r['nis'],
                    'nama' => $r['nama'],
                    'kelas' => $r['kelas'],
                    'sesi' => 'pulang',
                    'status' => 'Pulang',
                    'labelStatus' => 'Absen Pulang',
                    'jam' => $r['jam_pulang'],
                ];
            }
            if ($r['jam_datang'] !== null) {
                $isLate = $r['status'] === 'Terlambat';
                $items[] = [
                    'nis' => $r['nis'],
                    'nama' => $r['nama'],
                    'kelas' => $r['kelas'],
                    'sesi' => 'masuk',
                    'status' => $r['status'],
                    'labelStatus' => $isLate ? ('Terlambat ' . (int)$r['menit_terlambat'] . ' mnt') : 'Hadir Tepat Waktu',
                    'jam' => $r['jam_datang'],
                ];
            }
        }
        api_json(['ok' => true, 'items' => $items]);
    }

    if ($method === 'POST' && $action === 'scan') {
        if (!in_array($portal, ['guru_bk', 'guru_walas', 'guru_mapel'], true)) {
            api_json(['ok' => false, 'error' => 'Akses ditolak.'], 403);
        }
        $body = api_read_json();
        $nis = trim((string)($body['nis'] ?? ''));
        $sesi = trim((string)($body['sesi'] ?? 'masuk')); // masuk | pulang | mapel
        $batasJam = trim((string)($body['batas_jam'] ?? '07:15'));
        $idJadwal = (int)($body['id_jadwal'] ?? 0);
        $jamKe = trim((string)($body['jam_ke'] ?? 'Jam 1-2'));

        if ($nis === '') {
            api_json(['ok' => false, 'kind' => 'err', 'title' => 'NIS Kosong', 'detail' => 'Masukkan atau pindai kode NIS siswa.'], 400);
        }

        $sSt = $pdo->prepare(
            'SELECT s.id_siswa, s.nis, s.nama_siswa, s.id_kelas, k.nama_kelas, k.jurusan
             FROM siswa s
             JOIN kelas k ON k.id_kelas = s.id_kelas
             WHERE s.nis = ? LIMIT 1'
        );
        $sSt->execute([$nis]);
        $siswa = $sSt->fetch();
        if (!$siswa) {
            api_json([
                'ok' => false,
                'kind' => 'err',
                'title' => 'Data QR Tidak Dikenali (' . $nis . ')',
                'detail' => 'NIS tidak ditemukan di database siswa. Arahkan siswa melapor ke Admin.',
            ], 404);
        }

        $today = date('Y-m-d');
        $nowTime = date('H:i:s');
        $nowShort = date('H:i');

        // ---- MODE MAPEL ----
        if ($sesi === 'mapel') {
            if (!in_array($portal, ['guru_mapel', 'guru_walas'], true)) {
                api_json(['ok' => false, 'kind' => 'err', 'title' => 'Akses Ditolak', 'detail' => 'Role Anda tidak memiliki akses scan mapel.'], 403);
            }
            $jadwalList = get_guru_jadwal($pdo, $user, false);
            $targetJadwal = null;
            foreach ($jadwalList as $j) {
                if ($idJadwal > 0) {
                    if ((int)$j['id_jadwal'] === $idJadwal) {
                        $targetJadwal = $j;
                        break;
                    }
                } elseif ((int)$j['id_kelas'] === (int)$siswa['id_kelas']) {
                    $targetJadwal = $j;
                    break;
                }
            }
            if (!$targetJadwal) {
                api_json([
                    'ok' => false,
                    'kind' => 'err',
                    'title' => 'Jadwal Mapel Tidak Sesuai',
                    'detail' => 'Anda tidak terdaftar mengajar mata pelajaran di kelas siswa ' . $siswa['nama_siswa'] . ' (' . $siswa['nama_kelas'] . ').',
                ], 403);
            }
            if ((int)$targetJadwal['id_kelas'] !== (int)$siswa['id_kelas']) {
                api_json([
                    'ok' => false,
                    'kind' => 'err',
                    'title' => 'Siswa Bukan Dari Kelas Ini',
                    'detail' => $siswa['nama_siswa'] . ' berada di kelas ' . $siswa['nama_kelas'] . ', bukan ' . $targetJadwal['nama_kelas'] . '.',
                ], 400);
            }

            $chk = $pdo->prepare('SELECT id_absen_mapel, DATE_FORMAT(waktu_scan, "%H:%i") AS jam FROM absensi_mapel WHERE id_jadwal = ? AND id_siswa = ? AND tanggal = ?');
            $chk->execute([(int)$targetJadwal['id_jadwal'], (int)$siswa['id_siswa'], $today]);
            $ex = $chk->fetch();
            if ($ex) {
                api_json([
                    'ok' => true,
                    'kind' => 'warn',
                    'title' => $siswa['nama_siswa'] . ' (Sudah Absen Mapel)',
                    'detail' => 'Sudah tercatat hadir di ' . $targetJadwal['nama_mapel'] . ' pada pukul ' . ($ex['jam'] ?: '-') . '.',
                ]);
            }

            $pdo->prepare(
                'INSERT INTO absensi_mapel (id_jadwal, id_siswa, tanggal, status, jam_ke, waktu_scan) VALUES (?, ?, ?, "Hadir", ?, ?)'
            )->execute([(int)$targetJadwal['id_jadwal'], (int)$siswa['id_siswa'], $today, $jamKe, $nowTime]);

            api_json([
                'ok' => true,
                'kind' => 'ok',
                'title' => $siswa['nama_siswa'] . ' — Hadir Mapel',
                'detail' => 'Mapel: ' . $targetJadwal['nama_mapel'] . ' (' . $jamKe . ') • NIS: ' . $siswa['nis'] . ' • Kelas: ' . $siswa['nama_kelas'] . ' • ' . $nowShort . ' WITA',
            ]);
        }

        // ---- MODE MASUK / PULANG ----
        if (!in_array($portal, ['guru_bk', 'guru_walas'], true)) {
            api_json(['ok' => false, 'kind' => 'err', 'title' => 'Akses Ditolak', 'detail' => 'Role Anda tidak memiliki akses scan kehadiran harian.'], 403);
        }
        if ($portal === 'guru_walas' && (int)$user['walas_id_kelas'] !== (int)$siswa['id_kelas']) {
            api_json([
                'ok' => false,
                'kind' => 'err',
                'title' => 'Bukan Anak Wali Anda',
                'detail' => $siswa['nama_siswa'] . ' berada di kelas ' . $siswa['nama_kelas'] . ', bukan kelas wali Anda (' . ($user['walas_nama_kelas'] ?: '-') . ').',
            ], 403);
        }

        $ahSt = $pdo->prepare('SELECT id_absen_harian, status, menit_terlambat FROM absensi_harian WHERE id_siswa = ? AND tanggal = ?');
        $ahSt->execute([(int)$siswa['id_siswa'], $today]);
        $ah = $ahSt->fetch();

        if ($sesi === 'masuk') {
            if ($ah) {
                $kdSt = $pdo->prepare('SELECT DATE_FORMAT(jam_datang, "%H:%i") AS jam FROM kedatangan WHERE id_absen_harian = ?');
                $kdSt->execute([(int)$ah['id_absen_harian']]);
                $kd = $kdSt->fetch();
                if ($kd) {
                    api_json([
                        'ok' => true,
                        'kind' => 'warn',
                        'title' => $siswa['nama_siswa'] . ' (Sudah Scan Masuk)',
                        'detail' => 'Sudah tercatat ' . $ah['status'] . ' pada pukul ' . $kd['jam'] . ' WITA.',
                    ]);
                }
            }

            $parts = explode(':', $batasJam);
            $bJam = (int)($parts[0] ?? 7);
            $bMin = (int)($parts[1] ?? 15);
            $nowMin = ((int)date('H') * 60) + (int)date('i');
            $selisih = $nowMin - (($bJam * 60) + $bMin);
            $isLate = $selisih > 0;
            $status = $isLate ? 'Terlambat' : 'Hadir';
            $menitTelat = $isLate ? $selisih : 0;
            $labelStatus = $isLate ? ('Terlambat ' . $menitTelat . ' mnt') : 'Hadir Tepat Waktu';

            $pdo->beginTransaction();
            if ($ah) {
                $idAbsen = (int)$ah['id_absen_harian'];
                $pdo->prepare('UPDATE absensi_harian SET id_guru = ?, status = ?, menit_terlambat = ? WHERE id_absen_harian = ?')
                    ->execute([(int)$user['id_guru'], $status, $menitTelat, $idAbsen]);
            } else {
                $pdo->prepare('INSERT INTO absensi_harian (id_guru, id_siswa, tanggal, status, menit_terlambat) VALUES (?, ?, ?, ?, ?)')
                    ->execute([(int)$user['id_guru'], (int)$siswa['id_siswa'], $today, $status, $menitTelat]);
                $idAbsen = (int)$pdo->lastInsertId();
            }
            $pdo->prepare('INSERT INTO kedatangan (id_absen_harian, jam_datang) VALUES (?, ?) ON DUPLICATE KEY UPDATE jam_datang = VALUES(jam_datang)')
                ->execute([$idAbsen, $nowTime]);
            $pdo->commit();

            api_json([
                'ok' => true,
                'kind' => $isLate ? 'late' : 'ok',
                'title' => $siswa['nama_siswa'] . ' — ' . $labelStatus,
                'detail' => 'NIS: ' . $siswa['nis'] . ' • Kelas: ' . $siswa['nama_kelas'] . ' (' . $siswa['jurusan'] . ') • Pukul ' . $nowShort . ' WITA',
            ]);
        }

        // sesi === 'pulang'
        if ($ah) {
            $kpSt = $pdo->prepare('SELECT DATE_FORMAT(jam_pulang, "%H:%i") AS jam FROM kepulangan WHERE id_absen_harian = ?');
            $kpSt->execute([(int)$ah['id_absen_harian']]);
            $kp = $kpSt->fetch();
            if ($kp) {
                api_json([
                    'ok' => true,
                    'kind' => 'warn',
                    'title' => $siswa['nama_siswa'] . ' (Sudah Scan Pulang)',
                    'detail' => 'Sudah tercatat Absen Pulang pada pukul ' . $kp['jam'] . ' WITA.',
                ]);
            }
        }

        $pdo->beginTransaction();
        if ($ah) {
            $idAbsen = (int)$ah['id_absen_harian'];
        } else {
            $pdo->prepare('INSERT INTO absensi_harian (id_guru, id_siswa, tanggal, status, menit_terlambat) VALUES (?, ?, ?, "Hadir", 0)')
                ->execute([(int)$user['id_guru'], (int)$siswa['id_siswa'], $today]);
            $idAbsen = (int)$pdo->lastInsertId();
        }
        $pdo->prepare('INSERT INTO kepulangan (id_absen_harian, jam_pulang) VALUES (?, ?) ON DUPLICATE KEY UPDATE jam_pulang = VALUES(jam_pulang)')
            ->execute([$idAbsen, $nowTime]);
        $pdo->commit();

        api_json([
            'ok' => true,
            'kind' => 'ok',
            'title' => $siswa['nama_siswa'] . ' — Absen Pulang',
            'detail' => 'NIS: ' . $siswa['nis'] . ' • Kelas: ' . $siswa['nama_kelas'] . ' • Pukul ' . $nowShort . ' WITA',
        ]);
    }

    if ($method === 'POST' && $action === 'scan_clear') {
        $body = api_read_json();
        $mode = trim((string)($body['mode'] ?? 'harian'));
        $today = date('Y-m-d');

        if ($mode === 'mapel' && in_array($portal, ['guru_mapel', 'guru_walas'], true)) {
            $idJadwal = (int)($body['id_jadwal'] ?? 0);
            $jadwal = get_guru_jadwal($pdo, $user, false);
            $validIds = array_map(fn($j) => (int)$j['id_jadwal'], $jadwal);
            $targetIds = ($idJadwal > 0 && in_array($idJadwal, $validIds, true)) ? [$idJadwal] : $validIds;
            if (!empty($targetIds)) {
                $in = implode(',', array_fill(0, count($targetIds), '?'));
                $pdo->prepare("DELETE FROM absensi_mapel WHERE id_jadwal IN ($in) AND tanggal = ?")
                    ->execute([...$targetIds, $today]);
            }
            api_json(['ok' => true, 'message' => 'Riwayat scan mapel hari ini dibersihkan.']);
        }

        if ($mode === 'harian' && in_array($portal, ['guru_bk', 'guru_walas'], true)) {
            if ($portal === 'guru_walas' && $user['walas_id_kelas']) {
                $pdo->prepare(
                    'DELETE ah FROM absensi_harian ah
                     JOIN siswa s ON s.id_siswa = ah.id_siswa
                     WHERE ah.tanggal = ? AND s.id_kelas = ?'
                )->execute([$today, (int)$user['walas_id_kelas']]);
            } elseif ($portal === 'guru_bk') {
                $pdo->prepare('DELETE FROM absensi_harian WHERE tanggal = ?')->execute([$today]);
            }
            api_json(['ok' => true, 'message' => 'Riwayat absen harian hari ini dibersihkan.']);
        }

        api_json(['ok' => false, 'error' => 'Aksi tidak diizinkan.'], 403);
    }

    // =========================================================================
    // SISWA: KALENDER KEDATANGAN & KALENDER MAPEL
    // =========================================================================
    if ($method === 'GET' && $action === 'siswa_kedatangan') {
        if ($portal !== 'siswa') {
            api_json(['ok' => false, 'error' => 'Khusus akun siswa.'], 403);
        }
        $bulan = (int)($_GET['bulan'] ?? (date('n') - 1));
        $tahun = (int)($_GET['tahun'] ?? date('Y'));
        $monthNum = max(1, min(12, $bulan + 1));

        $st = $pdo->prepare(
            'SELECT DAY(tanggal) AS hari, status, menit_terlambat
             FROM absensi_harian
             WHERE id_siswa = ? AND MONTH(tanggal) = ? AND YEAR(tanggal) = ?'
        );
        $st->execute([(int)$user['id_siswa'], $monthNum, $tahun]);
        $days = [];
        foreach ($st->fetchAll() as $r) {
            $days[(int)$r['hari']] = [
                'status' => $r['status'],
                'menit_terlambat' => (int)$r['menit_terlambat'],
            ];
        }
        api_json(['ok' => true, 'bulan' => $bulan, 'tahun' => $tahun, 'days' => $days]);
    }

    if ($method === 'GET' && $action === 'siswa_mapel') {
        if ($portal !== 'siswa') {
            api_json(['ok' => false, 'error' => 'Khusus akun siswa.'], 403);
        }
        $bulan = (int)($_GET['bulan'] ?? (date('n') - 1));
        $tahun = (int)($_GET['tahun'] ?? date('Y'));
        $idMapel = (int)($_GET['id_mapel'] ?? 0);
        $monthNum = max(1, min(12, $bulan + 1));

        $sql = 'SELECT DAY(am.tanggal) AS hari, am.status
                FROM absensi_mapel am
                JOIN jadwal_mapel j ON j.id_jadwal = am.id_jadwal
                WHERE am.id_siswa = ? AND MONTH(am.tanggal) = ? AND YEAR(am.tanggal) = ?';
        $params = [(int)$user['id_siswa'], $monthNum, $tahun];
        if ($idMapel > 0) {
            $sql .= ' AND j.id_mapel = ?';
            $params[] = $idMapel;
        }
        $st = $pdo->prepare($sql);
        $st->execute($params);
        $days = [];
        foreach ($st->fetchAll() as $r) {
            $days[(int)$r['hari']] = $r['status'];
        }
        api_json(['ok' => true, 'bulan' => $bulan, 'tahun' => $tahun, 'days' => $days]);
    }

    api_json(['ok' => false, 'error' => 'Action tidak dikenali.'], 404);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    api_json(['ok' => false, 'error' => 'Kesalahan server: ' . $e->getMessage()], 500);
}
