<?php
// Dipanggil di halaman dashboard guru / siswa ketika user masih memakai password default dari admin
?>
<div class="content-card" style="max-width: 640px; margin: 24px auto; text-align: center; padding: 36px 28px;">
    <div style="width: 68px; height: 68px; border-radius: 50%; background: #fef3c7; color: #d97706; display: inline-flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 16px;">
        <i class="fa-solid fa-shield-halved"></i>
    </div>
    <h2 style="margin: 0 0 10px; font-size: 20px; color: #0f172a;">Akses Absensi Terkunci</h2>
    <p style="margin: 0 auto 20px; max-width: 480px; font-size: 14px; color: #475569; line-height: 1.6;">
        Akun Anda (<strong><?= e($user['nama']) ?></strong> / <code><?= e($user['username']) ?></code>) masih menggunakan
        <strong>password awal yang dibuat oleh Admin</strong>. Demi keamanan, Anda wajib mengganti password terlebih dahulu
        sebelum dapat melakukan maupun melihat data absensi.
    </p>
    <a href="../ganti_password.php?wajib=1" class="btn-submit" style="text-decoration: none; display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; font-size: 14px;">
        <i class="fa-solid fa-key"></i> Ganti Password Sekarang
    </a>
</div>
