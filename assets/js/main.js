document.addEventListener('DOMContentLoaded', async () => {
    // =========================================================================
    // HELPERS UMUM
    // =========================================================================
    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function showToast(message, isError = false) {
        let container = document.getElementById('toastContainer');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toastContainer';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        const toast = document.createElement('div');
        toast.className = `toast${isError ? ' error' : ''}`;
        toast.innerHTML = `
            <i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i>
            <span>${escapeHtml(message)}</span>
        `;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }

    async function apiFetch(url, options = {}) {
        const res = await fetch(url, {
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json',
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...(options.headers || {})
            },
            ...options
        });
        let data = null;
        try {
            data = await res.json();
        } catch (err) {
            throw new Error('Respon server tidak valid.');
        }
        if (res.status === 401) {
            window.location.replace('../login.php?pesan=belum_login');
            throw new Error(data.error || 'Sesi berakhir.');
        }
        if (res.status === 403 && data?.code === 'MUST_CHANGE_PASSWORD') {
            window.location.replace('../ganti_password.php?wajib=1');
            throw new Error(data.error || 'Wajib ganti password.');
        }
        if (!res.ok || !data.ok) {
            throw new Error(data?.error || 'Permintaan gagal diproses.');
        }
        return data;
    }

    window.siabsenApiFetch = apiFetch;
    window.siabsenToast = showToast;
    window.siabsenEscapeHtml = escapeHtml;

    // =========================================================================
    // GUARD SESSION, ROLE & WAJIB GANTI PASSWORD (UNTUK SEMUA HALAMAN PORTAL HTML)
    // =========================================================================
    let currentUser = null;
    const requiredPortal = document.body.dataset.portal || '';
    const requirePasswordChanged = document.body.dataset.requirePasswordChanged === '1';

    if (requiredPortal) {
        try {
            const authRes = await apiFetch('../api/auth.php?action=me');
            currentUser = authRes.user;

            if (!currentUser || !Array.isArray(currentUser.allowed_portals) ||
                !currentUser.allowed_portals.includes(requiredPortal) ||
                currentUser.active_portal !== requiredPortal) {
                const targetUrl = currentUser?.portal_url ? `../${currentUser.portal_url}?pesan=akses_ditolak` : '../login.php?pesan=belum_login';
                window.location.replace(targetUrl);
                return;
            }

            if (requirePasswordChanged && currentUser.role !== 'admin' && currentUser.must_change_password) {
                window.location.replace('../ganti_password.php?wajib=1');
                return;
            }

            // Hydrate profil user ke header / sidebar / mobile hero
            document.querySelectorAll('[data-user-name]').forEach(el => {
                if (el.dataset.userName === 'with-kelas' && currentUser.nama_kelas) {
                    el.textContent = `${currentUser.nama} (${currentUser.nama_kelas})`;
                } else if (el.dataset.userName === 'with-walas' && currentUser.walas_nama_kelas) {
                    el.textContent = `${currentUser.nama} • Wali ${currentUser.walas_nama_kelas}`;
                } else {
                    el.textContent = currentUser.nama;
                }
            });
            document.querySelectorAll('[data-user-initials]').forEach(el => {
                el.textContent = currentUser.initials || 'U';
            });
            document.querySelectorAll('[data-user-greeting]').forEach(el => {
                el.textContent = `Halo, ${currentUser.nama}`;
            });
            document.querySelectorAll('[data-user-nip]').forEach(el => {
                el.textContent = 'NIP: ' + (currentUser.nip || '-');
            });
            document.querySelectorAll('[data-user-walas]').forEach(el => {
                el.innerHTML = `<i class="fa-solid fa-chalkboard-user"></i> Wali Kelas: ${escapeHtml(currentUser.walas_nama_kelas || '-')}`;
            });
            document.querySelectorAll('[data-user-nis]').forEach(el => {
                el.textContent = currentUser.nis || '-';
            });
            document.querySelectorAll('[data-user-kelas]').forEach(el => {
                el.textContent = currentUser.nama_kelas || '-';
            });
            document.querySelectorAll('[data-user-jurusan]').forEach(el => {
                el.textContent = currentUser.jurusan || '-';
            });

            // Tampilkan notifikasi dari query string (?pesan=...)
            const params = new URLSearchParams(window.location.search);
            const pesan = params.get('pesan');
            const flashHost = document.getElementById('pageFlashBanner');
            if (flashHost && pesan === 'akses_ditolak') {
                flashHost.innerHTML = `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:12px 16px;border-radius:10px;margin-bottom:16px;font-size:13px;"><i class="fa-solid fa-triangle-exclamation"></i> Anda hanya dapat mengakses halaman sesuai role ${escapeHtml(currentUser.portal_label)}.</div>`;
            } else if (flashHost && pesan === 'password_diganti') {
                flashHost.innerHTML = `<div style="background:#ecfdf5;border:1px solid #a7f3d0;color:#047857;padding:12px 16px;border-radius:10px;margin-bottom:16px;font-size:13px;"><i class="fa-solid fa-circle-check"></i> Password berhasil diganti! Sekarang Anda dapat mengakses semua fitur absensi.</div>`;
            }

            // Jika guru/siswa belum ganti password default dari admin -> kunci tampilan absensi di dashboard & beri ikon gembok
            const isLocked = currentUser.role !== 'admin' && Boolean(currentUser.must_change_password);
            document.body.dataset.passwordLocked = isLocked ? '1' : '0';
            if (isLocked) {
                document.querySelectorAll('[data-absen-link]').forEach(a => {
                    if (!a.querySelector('.fa-lock')) {
                        a.insertAdjacentHTML('beforeend', ' <i class="fa-solid fa-lock" style="margin-left:auto;font-size:11px;color:#f59e0b;"></i>');
                    }
                });
                const dashBox = document.getElementById('dashboardContent');
                const lockHost = document.getElementById('passwordLockContainer');
                if (dashBox) dashBox.style.display = 'none';
                if (lockHost) {
                    lockHost.style.display = 'block';
                    lockHost.innerHTML = `
                        <div class="content-card" style="max-width: 640px; margin: 24px auto; text-align: center; padding: 36px 28px;">
                            <div style="width: 68px; height: 68px; border-radius: 50%; background: #fef3c7; color: #d97706; display: inline-flex; align-items: center; justify-content: center; font-size: 28px; margin-bottom: 16px;">
                                <i class="fa-solid fa-shield-halved"></i>
                            </div>
                            <h2 style="margin: 0 0 10px; font-size: 20px; color: #0f172a;">Akses Absensi Terkunci</h2>
                            <p style="margin: 0 auto 20px; max-width: 480px; font-size: 14px; color: #475569; line-height: 1.6;">
                                Akun Anda (<strong>${escapeHtml(currentUser.nama)}</strong> / <code>${escapeHtml(currentUser.username)}</code>) masih menggunakan
                                <strong>password awal yang dibuat oleh Admin</strong>. Demi keamanan, Anda wajib mengganti password terlebih dahulu
                                sebelum dapat melakukan maupun melihat data absensi.
                            </p>
                            <a href="../ganti_password.php?wajib=1" class="btn-submit" style="text-decoration: none; display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; font-size: 14px;">
                                <i class="fa-solid fa-key"></i> Ganti Password Sekarang
                            </a>
                        </div>`;
                }
            }

            window.siabsenCurrentUser = currentUser;
            document.body.style.visibility = 'visible';
            document.dispatchEvent(new CustomEvent('siabsen:ready', { detail: currentUser }));
        } catch (err) {
            return;
        }
    }

    // =========================================================================
    // TOGGLE SIDEBAR
    // =========================================================================
    try {
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('mainContent');
        if (menuToggle && sidebar && mainContent) {
            menuToggle.addEventListener('click', () => {
                sidebar.classList.toggle('collapsed');
                mainContent.classList.toggle('expanded');
            });
        }
    } catch (e) { console.error('Error Sidebar:', e); }

    // =========================================================================
    // UNIFIED PICKER BULAN & TAHUN
    // =========================================================================
    try {
        const unifiedBtn = document.getElementById('unifiedBtn');
        const unifiedLabel = document.getElementById('unifiedLabel');
        const unifiedDropdown = document.getElementById('unifiedDropdown');
        const pickerPrev = document.getElementById('pickerPrev');
        const pickerNext = document.getElementById('pickerNext');
        const pickerTitle = document.getElementById('pickerTitle');
        const pickerGrid = document.getElementById('pickerGrid');
        const inputBulan = document.getElementById('select-bulan');
        const inputTahun = document.getElementById('select-tahun');

        if (unifiedBtn && unifiedDropdown && pickerGrid && inputBulan && inputTahun) {
            const bulanShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
            const bulanFull = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

            const now = new Date();
            let selectedYear = parseInt(inputTahun.value, 10) || now.getFullYear();
            let selectedMonth = Number.isInteger(parseInt(inputBulan.value, 10)) ? parseInt(inputBulan.value, 10) : now.getMonth();
            let viewYear = selectedYear;
            let yearRangeStart = Math.floor(selectedYear / 12) * 12;
            let mode = 'month';

            function updateDisplayLabel() {
                unifiedLabel.textContent = `${selectedYear}, ${bulanFull[selectedMonth]}`;
                inputTahun.value = selectedYear;
                inputBulan.value = selectedMonth;
            }

            function renderPickerView() {
                pickerGrid.innerHTML = '';
                if (mode === 'month') {
                    pickerTitle.textContent = viewYear;
                    bulanShort.forEach((nama, idx) => {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = nama;
                        if (viewYear === selectedYear && idx === selectedMonth) btn.classList.add('active');
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            selectedYear = viewYear;
                            selectedMonth = idx;
                            updateDisplayLabel();
                            unifiedDropdown.classList.remove('show');
                            inputBulan.dispatchEvent(new Event('change'));
                            inputTahun.dispatchEvent(new Event('change'));
                        });
                        pickerGrid.appendChild(btn);
                    });
                } else {
                    const yearRangeEnd = yearRangeStart + 11;
                    pickerTitle.textContent = `${yearRangeStart}-${yearRangeEnd}`;
                    for (let y = yearRangeStart; y <= yearRangeEnd; y++) {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = y;
                        if (y === selectedYear) btn.classList.add('active');
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            viewYear = y;
                            mode = 'month';
                            renderPickerView();
                        });
                        pickerGrid.appendChild(btn);
                    }
                }
            }

            unifiedBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                mode = 'month';
                viewYear = selectedYear;
                renderPickerView();
                unifiedDropdown.classList.toggle('show');
            });

            pickerTitle.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'month') {
                    mode = 'year';
                    yearRangeStart = 2016 + Math.floor((viewYear - 2016) / 12) * 12;
                } else {
                    mode = 'month';
                }
                renderPickerView();
            });

            pickerPrev.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'month') viewYear--;
                else yearRangeStart -= 12;
                renderPickerView();
            });

            pickerNext.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'month') viewYear++;
                else yearRangeStart += 12;
                renderPickerView();
            });

            document.addEventListener('click', (e) => {
                if (!unifiedDropdown.contains(e.target) && !unifiedBtn.contains(e.target)) {
                    unifiedDropdown.classList.remove('show');
                }
            });

            updateDisplayLabel();
            renderPickerView();
        }
    } catch (e) { console.error('Error Unified Picker:', e); }

    // =========================================================================
    // UNIFIED FULL DATE PICKER (TANGGAL, BULAN, & TAHUN)
    // =========================================================================
    try {
        const dateBtn = document.getElementById('datePickerBtn');
        const dateLabel = document.getElementById('datePickerLabel');
        const dateDropdown = document.getElementById('datePickerDropdown');
        const datePrev = document.getElementById('datePickerPrev');
        const dateNext = document.getElementById('datePickerNext');
        const dateTitle = document.getElementById('datePickerTitle');
        const dateBody = document.getElementById('datePickerBody');
        const inputTanggal = document.getElementById('input-tanggal');

        if (dateBtn && dateDropdown && dateBody && inputTanggal) {
            const bulanShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
            const bulanFull = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

            const now = new Date();
            const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            const parts = (inputTanggal.value || todayIso).split('-');
            let selYear = parseInt(parts[0], 10) || now.getFullYear();
            let selMonth = (parseInt(parts[1], 10) || (now.getMonth() + 1)) - 1;
            let selDay = parseInt(parts[2], 10) || now.getDate();

            let viewYear = selYear;
            let viewMonth = selMonth;
            let yearRangeStart = 2016 + Math.floor((viewYear - 2016) / 12) * 12;
            let mode = 'date';

            function updateDateLabel() {
                dateLabel.textContent = `${selDay} ${bulanFull[selMonth]} ${selYear}`;
                inputTanggal.value = `${selYear}-${String(selMonth + 1).padStart(2, '0')}-${String(selDay).padStart(2, '0')}`;
            }

            function renderDateView() {
                dateBody.innerHTML = '';
                if (mode === 'date') {
                    dateTitle.textContent = `${bulanFull[viewMonth]} ${viewYear}`;
                    const weekdaysDiv = document.createElement('div');
                    weekdaysDiv.className = 'date-weekdays';
                    ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].forEach((h, i) => {
                        const sp = document.createElement('span');
                        sp.textContent = h;
                        if (i === 0 || i === 6) sp.classList.add('weekend');
                        weekdaysDiv.appendChild(sp);
                    });
                    dateBody.appendChild(weekdaysDiv);

                    const daysGrid = document.createElement('div');
                    daysGrid.className = 'date-days-grid';
                    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
                    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

                    for (let i = 0; i < firstDay; i++) {
                        const emptyBtn = document.createElement('button');
                        emptyBtn.type = 'button';
                        emptyBtn.disabled = true;
                        daysGrid.appendChild(emptyBtn);
                    }
                    for (let d = 1; d <= daysInMonth; d++) {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = d;
                        const dow = new Date(viewYear, viewMonth, d).getDay();
                        if (dow === 0 || dow === 6) btn.classList.add('weekend');
                        if (viewYear === selYear && viewMonth === selMonth && d === selDay) btn.classList.add('active');
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            selYear = viewYear;
                            selMonth = viewMonth;
                            selDay = d;
                            updateDateLabel();
                            dateDropdown.classList.remove('show');
                            inputTanggal.dispatchEvent(new Event('change'));
                        });
                        daysGrid.appendChild(btn);
                    }
                    dateBody.appendChild(daysGrid);
                } else if (mode === 'month') {
                    dateTitle.textContent = viewYear;
                    const grid = document.createElement('div');
                    grid.className = 'unified-grid';
                    bulanShort.forEach((nama, idx) => {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = nama;
                        if (viewYear === selYear && idx === selMonth) btn.classList.add('active');
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            viewMonth = idx;
                            mode = 'date';
                            renderDateView();
                        });
                        grid.appendChild(btn);
                    });
                    dateBody.appendChild(grid);
                } else {
                    const yearRangeEnd = yearRangeStart + 11;
                    dateTitle.textContent = `${yearRangeStart}-${yearRangeEnd}`;
                    const grid = document.createElement('div');
                    grid.className = 'unified-grid';
                    for (let y = yearRangeStart; y <= yearRangeEnd; y++) {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = y;
                        if (y === selYear) btn.classList.add('active');
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            viewYear = y;
                            mode = 'month';
                            renderDateView();
                        });
                        grid.appendChild(btn);
                    }
                    dateBody.appendChild(grid);
                }
            }

            dateBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                mode = 'date';
                viewYear = selYear;
                viewMonth = selMonth;
                renderDateView();
                dateDropdown.classList.toggle('show');
            });

            dateTitle.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'date') mode = 'month';
                else if (mode === 'month') {
                    mode = 'year';
                    yearRangeStart = 2016 + Math.floor((viewYear - 2016) / 12) * 12;
                } else mode = 'date';
                renderDateView();
            });

            datePrev.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'date') {
                    viewMonth--;
                    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
                } else if (mode === 'month') viewYear--;
                else yearRangeStart -= 12;
                renderDateView();
            });

            dateNext.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'date') {
                    viewMonth++;
                    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
                } else if (mode === 'month') viewYear++;
                else yearRangeStart += 12;
                renderDateView();
            });

            document.addEventListener('click', (e) => {
                if (!dateDropdown.contains(e.target) && !dateBtn.contains(e.target)) {
                    dateDropdown.classList.remove('show');
                }
            });

            updateDateLabel();
            renderDateView();
        }
    } catch (e) { console.error('Error Unified Date Picker:', e); }

    // =========================================================================
    // DASHBOARD GURU & SISWA (DATA REAL DARI MYSQL)
    // =========================================================================
    try {
        const dashPortal = document.body.dataset.dashboardPortal;
        const isLocked = document.body.dataset.passwordLocked === '1';
        if (dashPortal && !isLocked) {
            const bulanLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
            let chartKehadiranInstance = null;
            let chartKedatanganInstance = null;
            const filterKelasEl = document.getElementById('filterKelasChart');
            let kelasPopulated = false;

            async function loadDashboard() {
                const selectedKelas = filterKelasEl ? filterKelasEl.value : '';
                const qs = selectedKelas ? `&id_kelas=${encodeURIComponent(selectedKelas)}` : '';
                const data = await apiFetch(`../api/absensi.php?action=dashboard${qs}`);

                if (filterKelasEl && !kelasPopulated && Array.isArray(data.kelas)) {
                    kelasPopulated = true;
                    if (dashPortal === 'guru_bk') {
                        filterKelasEl.innerHTML = '<option value="">Semua Kelas</option>' +
                            data.kelas.map(k => `<option value="${k.id_kelas}">${escapeHtml(k.nama_kelas)}</option>`).join('');
                    } else if (data.kelas.length) {
                        filterKelasEl.innerHTML = data.kelas.map(k =>
                            `<option value="${k.id_kelas}">${escapeHtml(k.nama_kelas)}</option>`
                        ).join('');
                    } else {
                        filterKelasEl.innerHTML = '<option value="">Belum ada kelas</option>';
                    }
                }

                const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
                if (dashPortal === 'siswa') {
                    setTxt('statAlpa', data.stats.alpa);
                    setTxt('statSakit', data.stats.sakit);
                    setTxt('statIzin', data.stats.izin);
                    setTxt('statKehadiran', `${data.stats.kehadiran_persen}%`);
                    setTxt('statTerlambat', `${data.stats.terlambat} Kali`);
                } else if (dashPortal === 'guru_bk') {
                    setTxt('statTepatWaktu', `${data.stats.tepat_waktu} Orang`);
                    setTxt('statTerlambat', `${data.stats.terlambat} Orang`);
                } else if (dashPortal === 'guru_walas') {
                    setTxt('statAlpa', data.stats.alpa);
                    setTxt('statSakit', data.stats.sakit);
                    setTxt('statIzin', data.stats.izin);
                    setTxt('statKehadiran', `${data.stats.kehadiran_persen}%`);
                    setTxt('statTerlambat', `${data.stats.terlambat} Orang`);
                } else if (dashPortal === 'guru_mapel') {
                    setTxt('statAlpa', data.stats.alpa);
                    setTxt('statSakit', data.stats.sakit);
                    setTxt('statIzin', data.stats.izin);
                }

                if (typeof Chart !== 'undefined') {
                    const canvasKehadiran = document.getElementById('chartKehadiran');
                    if (canvasKehadiran && Array.isArray(data.chart_kehadiran)) {
                        if (chartKehadiranInstance) {
                            chartKehadiranInstance.data.datasets[0].data = data.chart_kehadiran;
                            chartKehadiranInstance.update();
                        } else {
                            chartKehadiranInstance = new Chart(canvasKehadiran, {
                                type: 'bar',
                                data: {
                                    labels: bulanLabels,
                                    datasets: [{
                                        label: 'Persentase Kehadiran (%)',
                                        data: data.chart_kehadiran,
                                        backgroundColor: '#3b82f6',
                                        borderRadius: 6
                                    }]
                                },
                                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
                            });
                        }
                    }

                    const canvasKedatangan = document.getElementById('chartKedatangan');
                    if (canvasKedatangan && data.chart_kedatangan) {
                        if (chartKedatanganInstance) {
                            chartKedatanganInstance.data.datasets[0].data = data.chart_kedatangan.tepat;
                            chartKedatanganInstance.data.datasets[1].data = data.chart_kedatangan.telat;
                            chartKedatanganInstance.update();
                        } else {
                            chartKedatanganInstance = new Chart(canvasKedatangan, {
                                type: 'bar',
                                data: {
                                    labels: bulanLabels,
                                    datasets: [
                                        { label: 'Tepat Waktu', data: data.chart_kedatangan.tepat, backgroundColor: '#22c55e', borderRadius: 6 },
                                        { label: 'Terlambat', data: data.chart_kedatangan.telat, backgroundColor: '#f97316', borderRadius: 6 }
                                    ]
                                },
                                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
                            });
                        }
                    }
                }
            }

            filterKelasEl?.addEventListener('change', () => {
                loadDashboard().catch(err => showToast(err.message, true));
            });
            loadDashboard().catch(err => showToast(err.message, true));
        }
    } catch (e) { console.error('Error Dashboard:', e); }

    // =========================================================================
    // SISWA: KALENDER KEDATANGAN (REAL DB)
    // =========================================================================
    try {
        if (document.body.dataset.page === 'siswa-kedatangan') {
            const selectBulan = document.getElementById('select-bulan');
            const selectTahun = document.getElementById('select-tahun');
            const tbodyKedatangan = document.getElementById('data-absen');
            const btnFilter = document.getElementById('btnFilterSiswaKedatangan');

            const kodeMap = { Hadir: 'H', Terlambat: 'T', Sakit: 'S', Izin: 'I', Alpa: 'A' };
            const colorMap = { H: '#16a34a', T: '#ea580c', S: '#d97706', I: '#2563eb', A: '#dc2626' };

            async function renderSiswaKedatangan() {
                if (!tbodyKedatangan || !selectBulan || !selectTahun) return;
                const bulanVal = parseInt(selectBulan.value, 10) || 0;
                const tahunVal = parseInt(selectTahun.value, 10) || new Date().getFullYear();

                const data = await apiFetch(`../api/absensi.php?action=siswa_kedatangan&bulan=${bulanVal}&tahun=${tahunVal}`);
                const daysMap = data.days || {};
                const daysInMonth = new Date(tahunVal, bulanVal + 1, 0).getDate();
                const firstDayIndex = new Date(tahunVal, bulanVal, 1).getDay();

                tbodyKedatangan.innerHTML = '';
                let tr = document.createElement('tr');
                for (let i = 0; i < firstDayIndex; i++) tr.innerHTML += '<td>-</td>';

                let tercatatMingguIni = 0;
                let hadirMingguIni = 0;
                for (let d = 1; d <= daysInMonth; d++) {
                    const currentCol = new Date(tahunVal, bulanVal, d).getDay();
                    const isMerah = (currentCol === 0 || currentCol === 6);
                    const rec = daysMap[d] || daysMap[String(d)] || null;
                    const kode = rec ? (kodeMap[rec.status] || '-') : '-';
                    const menit = rec ? (rec.menit_terlambat || 0) : '';

                    if (rec) {
                        tercatatMingguIni++;
                        if (rec.status === 'Hadir' || rec.status === 'Terlambat') hadirMingguIni++;
                    }

                    const td = document.createElement('td');
                    if (isMerah) td.classList.add('holiday-cell');
                    const kodeStyle = colorMap[kode] ? `style="color:${colorMap[kode]};font-weight:700;"` : '';
                    td.innerHTML = `<div class="status-data"><span class="date-num ${isMerah ? 'text-danger' : ''}">${d}</span><span class="kode ${isMerah ? 'text-danger' : ''}" ${kodeStyle}>${kode}</span>${rec ? `<span class="menit">${menit}</span>` : ''}</div>`;
                    tr.appendChild(td);

                    if (currentCol === 6 && d !== daysInMonth) {
                        const persen = tercatatMingguIni > 0 ? `${Math.round((hadirMingguIni / tercatatMingguIni) * 100)}%` : '-';
                        tr.innerHTML += `<td style="font-weight: 700; color: #22c55e; vertical-align: middle;">${persen}</td>`;
                        tbodyKedatangan.appendChild(tr);
                        tr = document.createElement('tr');
                        tercatatMingguIni = 0;
                        hadirMingguIni = 0;
                    }
                }
                const lastDayCol = new Date(tahunVal, bulanVal, daysInMonth).getDay();
                if (lastDayCol !== 6) {
                    for (let i = lastDayCol + 1; i <= 6; i++) tr.innerHTML += '<td>-</td>';
                }
                const persenAkhir = tercatatMingguIni > 0 ? `${Math.round((hadirMingguIni / tercatatMingguIni) * 100)}%` : '-';
                tr.innerHTML += `<td style="font-weight: 700; color: #22c55e; vertical-align: middle;">${persenAkhir}</td>`;
                tbodyKedatangan.appendChild(tr);
            }

            selectBulan?.addEventListener('change', () => renderSiswaKedatangan().catch(err => showToast(err.message, true)));
            selectTahun?.addEventListener('change', () => renderSiswaKedatangan().catch(err => showToast(err.message, true)));
            btnFilter?.addEventListener('click', () => renderSiswaKedatangan().catch(err => showToast(err.message, true)));
            renderSiswaKedatangan().catch(err => showToast(err.message, true));
        }
    } catch (e) { console.error('Error Render Siswa Kedatangan:', e); }

    // =========================================================================
    // SISWA: KALENDER MAPEL (REAL DB)
    // =========================================================================
    try {
        if (document.body.dataset.page === 'siswa-mapel') {
            const selectBulan = document.getElementById('select-bulan');
            const selectTahun = document.getElementById('select-tahun');
            const selectMapel = document.getElementById('select-mapel');
            const tbodyMapel = document.getElementById('data-absen-mapel');
            const btnFilter = document.getElementById('btnFilterSiswaMapel');

            const kodeMap = { Hadir: 'H', Sakit: 'S', Izin: 'I', Alpa: 'A' };
            const colorMap = { H: '#16a34a', S: '#d97706', I: '#2563eb', A: '#dc2626' };

            async function renderSiswaMapel() {
                if (!tbodyMapel || !selectBulan || !selectTahun) return;
                const bulanVal = parseInt(selectBulan.value, 10) || 0;
                const tahunVal = parseInt(selectTahun.value, 10) || new Date().getFullYear();
                const idMapel = selectMapel?.value || '';

                const data = await apiFetch(`../api/absensi.php?action=siswa_mapel&bulan=${bulanVal}&tahun=${tahunVal}&id_mapel=${encodeURIComponent(idMapel)}`);
                const daysMap = data.days || {};
                const daysInMonth = new Date(tahunVal, bulanVal + 1, 0).getDate();
                const firstDayIndex = new Date(tahunVal, bulanVal, 1).getDay();
                const weeks = Math.ceil((firstDayIndex + daysInMonth) / 7);

                let totalTercatat = 0;
                let totalHadir = 0;
                Object.values(daysMap).forEach(st => {
                    totalTercatat++;
                    if (st === 'Hadir') totalHadir++;
                });
                const persenMapel = totalTercatat > 0 ? `${Math.round((totalHadir / totalTercatat) * 100)}%` : '-';

                tbodyMapel.innerHTML = '';
                let tr = document.createElement('tr');
                for (let i = 0; i < firstDayIndex; i++) tr.innerHTML += '<td>-</td>';

                let isFirstRow = true;
                for (let d = 1; d <= daysInMonth; d++) {
                    const currentCol = new Date(tahunVal, bulanVal, d).getDay();
                    const isMerah = (currentCol === 0 || currentCol === 6);
                    const st = daysMap[d] || daysMap[String(d)] || null;
                    const kode = st ? (kodeMap[st] || '-') : '-';
                    const td = document.createElement('td');
                    if (isMerah) td.classList.add('holiday-cell');
                    const kodeStyle = colorMap[kode] ? `style="color:${colorMap[kode]};font-weight:700;"` : '';
                    td.innerHTML = `<div class="status-data"><span class="date-num ${isMerah ? 'text-danger' : ''}">${d}</span><span class="kode ${isMerah ? 'text-danger' : ''}" ${kodeStyle}>${kode}</span></div>`;
                    tr.appendChild(td);

                    if (currentCol === 6 && d !== daysInMonth) {
                        if (isFirstRow) {
                            tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 700; color: #22c55e; font-size: 16px; vertical-align: middle;">${persenMapel}</td>`;
                            isFirstRow = false;
                        }
                        tbodyMapel.appendChild(tr);
                        tr = document.createElement('tr');
                    }
                }
                const lastDayCol = new Date(tahunVal, bulanVal, daysInMonth).getDay();
                if (lastDayCol !== 6) {
                    for (let i = lastDayCol + 1; i <= 6; i++) tr.innerHTML += '<td>-</td>';
                }
                if (isFirstRow) {
                    tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 700; color: #22c55e; font-size: 16px; vertical-align: middle;">${persenMapel}</td>`;
                }
                tbodyMapel.appendChild(tr);
            }

            (async () => {
                try {
                    const meta = await apiFetch('../api/absensi.php?action=meta');
                    if (selectMapel) {
                        const list = meta.mapel || [];
                        selectMapel.innerHTML = list.length
                            ? '<option value="">Semua Mata Pelajaran</option>' +
                              list.map(m => `<option value="${m.id_mapel}">${escapeHtml(m.nama_mapel)}</option>`).join('')
                            : '<option value="">Belum ada jadwal mapel</option>';
                    }
                    await renderSiswaMapel();
                } catch (err) {
                    showToast(err.message, true);
                }
            })();

            selectBulan?.addEventListener('change', () => renderSiswaMapel().catch(err => showToast(err.message, true)));
            selectTahun?.addEventListener('change', () => renderSiswaMapel().catch(err => showToast(err.message, true)));
            selectMapel?.addEventListener('change', () => renderSiswaMapel().catch(err => showToast(err.message, true)));
            btnFilter?.addEventListener('click', () => renderSiswaMapel().catch(err => showToast(err.message, true)));
        }
    } catch (e) { console.error('Error Render Siswa Mapel:', e); }

    // =========================================================================
    // GURU: INPUT ABSEN KEDATANGAN (REAL DB)
    // =========================================================================
    try {
        if (document.body.dataset.page === 'guru-harian-input') {
            const selectKelas = document.getElementById('select-kelas');
            const inputTanggal = document.getElementById('input-tanggal');
            const tbody = document.getElementById('tbody-absen-harian');
            const btnFilter = document.getElementById('btnFilterHarian');
            const btnSave = document.getElementById('btnSaveHarian');

            async function loadHarianForm() {
                if (!tbody) return;
                const idKelas = selectKelas?.value || '';
                const tanggal = inputTanggal?.value || '';
                if (!idKelas) {
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada kelas yang dapat diakses oleh akun Anda.</td></tr>';
                    return;
                }
                const data = await apiFetch(`../api/absensi.php?action=harian_form&id_kelas=${encodeURIComponent(idKelas)}&tanggal=${encodeURIComponent(tanggal)}`);
                const list = data.siswa || [];
                if (!list.length) {
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada data siswa pada kelas ini.</td></tr>';
                    return;
                }
                tbody.innerHTML = list.map((s, idx) => {
                    const st = s.status || 'Hadir';
                    return `
                        <tr data-siswa-id="${s.id_siswa}">
                            <td>${idx + 1}</td>
                            <td><code>${escapeHtml(s.nis)}</code></td>
                            <td style="font-weight: 500;">${escapeHtml(s.nama_siswa)}</td>
                            <td>
                                <div class="radio-group">
                                    <label class="radio-label hadir"><input type="radio" name="absen_${s.id_siswa}" value="Hadir" ${st === 'Hadir' ? 'checked' : ''}> Hadir</label>
                                    <label class="radio-label" style="color:#ea580c;"><input type="radio" name="absen_${s.id_siswa}" value="Terlambat" ${st === 'Terlambat' ? 'checked' : ''}> Telat</label>
                                    <label class="radio-label sakit"><input type="radio" name="absen_${s.id_siswa}" value="Sakit" ${st === 'Sakit' ? 'checked' : ''}> Sakit</label>
                                    <label class="radio-label izin"><input type="radio" name="absen_${s.id_siswa}" value="Izin" ${st === 'Izin' ? 'checked' : ''}> Izin</label>
                                    <label class="radio-label alpa"><input type="radio" name="absen_${s.id_siswa}" value="Alpa" ${st === 'Alpa' ? 'checked' : ''}> Alpa</label>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            (async () => {
                try {
                    const meta = await apiFetch('../api/absensi.php?action=meta');
                    const kelasList = meta.harian_kelas || [];
                    if (selectKelas) {
                        selectKelas.innerHTML = kelasList.length
                            ? kelasList.map(k => `<option value="${k.id_kelas}">${escapeHtml(k.nama_kelas)}</option>`).join('')
                            : '<option value="">— Belum ada kelas —</option>';
                    }
                    await loadHarianForm();
                } catch (err) {
                    showToast(err.message, true);
                }
            })();

            selectKelas?.addEventListener('change', () => loadHarianForm().catch(err => showToast(err.message, true)));
            inputTanggal?.addEventListener('change', () => loadHarianForm().catch(err => showToast(err.message, true)));
            btnFilter?.addEventListener('click', () => loadHarianForm().catch(err => showToast(err.message, true)));

            btnSave?.addEventListener('click', async () => {
                const idKelas = selectKelas?.value || '';
                const tanggal = inputTanggal?.value || '';
                const items = [];
                tbody.querySelectorAll('tr[data-siswa-id]').forEach(tr => {
                    const idSiswa = parseInt(tr.dataset.siswaId, 10);
                    const checked = tr.querySelector('input[type="radio"]:checked');
                    if (idSiswa && checked) items.push({ id_siswa: idSiswa, status: checked.value });
                });
                if (!items.length) {
                    showToast('Tidak ada siswa untuk disimpan.', true);
                    return;
                }
                try {
                    const res = await apiFetch('../api/absensi.php?action=harian_save', {
                        method: 'POST',
                        body: JSON.stringify({ id_kelas: idKelas, tanggal, items })
                    });
                    showToast(res.message);
                } catch (err) {
                    showToast(err.message, true);
                }
            });
        }
    } catch (e) { console.error('Error Guru Input Harian:', e); }

    // =========================================================================
    // GURU: INPUT ABSEN MAPEL (REAL DB)
    // =========================================================================
    try {
        if (document.body.dataset.page === 'guru-mapel-input') {
            const selectJadwal = document.getElementById('select-jadwal');
            const inputTanggal = document.getElementById('input-tanggal');
            const tbody = document.getElementById('tbody-absen-mapel');
            const btnFilter = document.getElementById('btnFilterMapel');
            const btnSave = document.getElementById('btnSaveMapel');

            async function loadMapelForm() {
                if (!tbody) return;
                const idJadwal = selectJadwal?.value || '';
                const tanggal = inputTanggal?.value || '';
                if (!idJadwal) {
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada penugasan kelas &amp; mapel untuk akun Anda. Hubungi Admin.</td></tr>';
                    return;
                }
                const data = await apiFetch(`../api/absensi.php?action=mapel_form&id_jadwal=${encodeURIComponent(idJadwal)}&tanggal=${encodeURIComponent(tanggal)}`);
                const list = data.siswa || [];
                if (!list.length) {
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada data siswa pada kelas ini.</td></tr>';
                    return;
                }
                tbody.innerHTML = list.map((s, idx) => {
                    const st = s.status || 'Hadir';
                    return `
                        <tr data-siswa-id="${s.id_siswa}">
                            <td>${idx + 1}</td>
                            <td><code>${escapeHtml(s.nis)}</code></td>
                            <td style="font-weight: 500;">${escapeHtml(s.nama_siswa)}</td>
                            <td>
                                <div class="radio-group">
                                    <label class="radio-label hadir"><input type="radio" name="absen_m_${s.id_siswa}" value="Hadir" ${st === 'Hadir' ? 'checked' : ''}> Hadir</label>
                                    <label class="radio-label sakit"><input type="radio" name="absen_m_${s.id_siswa}" value="Sakit" ${st === 'Sakit' ? 'checked' : ''}> Sakit</label>
                                    <label class="radio-label izin"><input type="radio" name="absen_m_${s.id_siswa}" value="Izin" ${st === 'Izin' ? 'checked' : ''}> Izin</label>
                                    <label class="radio-label alpa"><input type="radio" name="absen_m_${s.id_siswa}" value="Alpa" ${st === 'Alpa' ? 'checked' : ''}> Alpa</label>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            (async () => {
                try {
                    const meta = await apiFetch('../api/absensi.php?action=meta');
                    const jadwalList = meta.jadwal || [];
                    if (selectJadwal) {
                        selectJadwal.innerHTML = jadwalList.length
                            ? jadwalList.map(j => `<option value="${j.id_jadwal}">${escapeHtml(j.nama_kelas)} — ${escapeHtml(j.nama_mapel)}</option>`).join('')
                            : '<option value="">— Belum ada kelas &amp; mapel —</option>';
                    }
                    await loadMapelForm();
                } catch (err) {
                    showToast(err.message, true);
                }
            })();

            selectJadwal?.addEventListener('change', () => loadMapelForm().catch(err => showToast(err.message, true)));
            inputTanggal?.addEventListener('change', () => loadMapelForm().catch(err => showToast(err.message, true)));
            btnFilter?.addEventListener('click', () => loadMapelForm().catch(err => showToast(err.message, true)));

            btnSave?.addEventListener('click', async () => {
                const idJadwal = selectJadwal?.value || '';
                const tanggal = inputTanggal?.value || '';
                const items = [];
                tbody.querySelectorAll('tr[data-siswa-id]').forEach(tr => {
                    const idSiswa = parseInt(tr.dataset.siswaId, 10);
                    const checked = tr.querySelector('input[type="radio"]:checked');
                    if (idSiswa && checked) items.push({ id_siswa: idSiswa, status: checked.value });
                });
                if (!items.length) {
                    showToast('Tidak ada siswa untuk disimpan.', true);
                    return;
                }
                try {
                    const res = await apiFetch('../api/absensi.php?action=mapel_save', {
                        method: 'POST',
                        body: JSON.stringify({ id_jadwal: idJadwal, tanggal, items })
                    });
                    showToast(res.message);
                } catch (err) {
                    showToast(err.message, true);
                }
            });
        }
    } catch (e) { console.error('Error Guru Input Mapel:', e); }

    // =========================================================================
    // GURU: REKAP ABSEN KEDATANGAN (REAL DB)
    // =========================================================================
    try {
        if (document.body.dataset.page === 'guru-rekap-harian') {
            const selectKelas = document.getElementById('select-kelas');
            const selectBulan = document.getElementById('select-bulan');
            const selectTahun = document.getElementById('select-tahun');
            const thead = document.getElementById('head-rekap-kedatangan');
            const tbody = document.getElementById('data-rekap-kedatangan');
            const btnCari = document.getElementById('btnCariRekapHarian');

            const kodeMap = { Hadir: 'H', Terlambat: 'T', Sakit: 'S', Izin: 'I', Alpa: 'A' };
            const styleMap = {
                H: 'font-weight:600;color:#16a34a;',
                T: 'font-weight:700;color:#ea580c;',
                S: 'font-weight:700;color:#f59e0b;',
                I: 'font-weight:700;color:#2563eb;',
                A: 'font-weight:700;color:#dc2626;'
            };

            async function renderGuruKedatangan() {
                if (!thead || !tbody) return;
                const idKelas = selectKelas?.value || '';
                const bulanVal = parseInt(selectBulan?.value, 10) || 0;
                const tahunVal = parseInt(selectTahun?.value, 10) || new Date().getFullYear();

                const data = await apiFetch(`../api/absensi.php?action=rekap_harian&id_kelas=${encodeURIComponent(idKelas)}&bulan=${bulanVal}&tahun=${tahunVal}`);
                const daysInMonth = data.days_in_month || new Date(tahunVal, bulanVal + 1, 0).getDate();
                const rows = data.rows || [];

                let theadHTML = `
                    <tr>
                        <th rowspan="2" style="width: 40px;">No</th>
                        <th rowspan="2" style="width: 110px;">NIS</th>
                        <th rowspan="2" style="min-width: 180px; text-align: left;">Nama Siswa</th>
                        <th colspan="${daysInMonth}">Tanggal</th>
                        <th rowspan="2" style="width: 70px;">%</th>
                    </tr><tr>`;
                for (let i = 1; i <= daysInMonth; i++) {
                    theadHTML += `<th style="width: 32px; font-size: 12px;">${i}</th>`;
                }
                theadHTML += '</tr>';
                thead.innerHTML = theadHTML;

                if (!rows.length) {
                    tbody.innerHTML = `<tr><td colspan="${daysInMonth + 4}" class="empty-cell">Belum ada data siswa pada kelas ini.</td></tr>`;
                    return;
                }

                tbody.innerHTML = rows.map((siswa, index) => {
                    const days = siswa.days || {};
                    let rowHTML = `
                        <td>${index + 1}</td>
                        <td><code>${escapeHtml(siswa.nis)}</code></td>
                        <td style="text-align: left; font-weight: 500;">${escapeHtml(siswa.nama)}</td>
                    `;
                    let hadir = 0;
                    let tercatat = 0;
                    for (let d = 1; d <= daysInMonth; d++) {
                        const dow = new Date(tahunVal, bulanVal, d).getDay();
                        const isWeekend = (dow === 0 || dow === 6);
                        const st = days[d] || days[String(d)] || null;
                        if (st) {
                            const kd = kodeMap[st] || '-';
                            tercatat++;
                            if (st === 'Hadir' || st === 'Terlambat') hadir++;
                            rowHTML += `<td><span style="${styleMap[kd] || ''}">${kd}</span></td>`;
                        } else if (isWeekend) {
                            rowHTML += '<td style="background-color: #fef2f2; color: #ef4444; font-weight: bold;">-</td>';
                        } else {
                            rowHTML += '<td style="color:#94a3b8;">-</td>';
                        }
                    }
                    const persen = tercatat > 0 ? `${Math.round((hadir / tercatat) * 100)}%` : '-';
                    rowHTML += `<td style="font-weight: bold; color: #22c55e;">${persen}</td>`;
                    return `<tr>${rowHTML}</tr>`;
                }).join('');
            }

            (async () => {
                try {
                    const meta = await apiFetch('../api/absensi.php?action=meta');
                    const kelasList = meta.harian_kelas || [];
                    if (selectKelas) {
                        selectKelas.innerHTML = kelasList.length
                            ? kelasList.map(k => `<option value="${k.id_kelas}">${escapeHtml(k.nama_kelas)}</option>`).join('')
                            : '<option value="">— Belum ada kelas —</option>';
                    }
                    await renderGuruKedatangan();
                } catch (err) {
                    showToast(err.message, true);
                }
            })();

            selectKelas?.addEventListener('change', () => renderGuruKedatangan().catch(err => showToast(err.message, true)));
            selectBulan?.addEventListener('change', () => renderGuruKedatangan().catch(err => showToast(err.message, true)));
            selectTahun?.addEventListener('change', () => renderGuruKedatangan().catch(err => showToast(err.message, true)));
            btnCari?.addEventListener('click', () => renderGuruKedatangan().catch(err => showToast(err.message, true)));
        }
    } catch (e) { console.error('Error Render Guru Kedatangan:', e); }

    // =========================================================================
    // GURU: REKAP ABSEN MAPEL (REAL DB)
    // =========================================================================
    try {
        if (document.body.dataset.page === 'guru-rekap-mapel') {
            const selectJadwal = document.getElementById('select-jadwal');
            const selectBulan = document.getElementById('select-bulan');
            const selectTahun = document.getElementById('select-tahun');
            const thead = document.getElementById('head-rekap-mapel');
            const tbody = document.getElementById('data-rekap-mapel');
            const btnCari = document.getElementById('btnCariRekapMapel');

            const kodeMap = { Hadir: 'H', Sakit: 'S', Izin: 'I', Alpa: 'A' };
            const styleMap = {
                H: 'font-weight:600;color:#16a34a;',
                S: 'font-weight:700;color:#f59e0b;',
                I: 'font-weight:700;color:#2563eb;',
                A: 'font-weight:700;color:#dc2626;'
            };

            async function renderGuruMapel() {
                if (!thead || !tbody) return;
                const idJadwal = selectJadwal?.value || '';
                const bulanVal = parseInt(selectBulan?.value, 10) || 0;
                const tahunVal = parseInt(selectTahun?.value, 10) || new Date().getFullYear();

                const data = await apiFetch(`../api/absensi.php?action=rekap_mapel&id_jadwal=${encodeURIComponent(idJadwal)}&bulan=${bulanVal}&tahun=${tahunVal}`);
                const dates = data.dates || [];
                const rows = data.rows || [];

                if (!dates.length) {
                    thead.innerHTML = `
                        <tr>
                            <th style="width: 40px;">No</th>
                            <th style="width: 110px;">NIS</th>
                            <th style="min-width: 180px; text-align: left;">Nama Siswa</th>
                            <th>Rekap Pertemuan Bulan Ini</th>
                            <th style="width: 70px;">%</th>
                        </tr>`;
                    tbody.innerHTML = rows.length
                        ? rows.map((s, idx) => `
                            <tr>
                                <td>${idx + 1}</td>
                                <td><code>${escapeHtml(s.nis)}</code></td>
                                <td style="text-align:left;font-weight:500;">${escapeHtml(s.nama)}</td>
                                <td style="color:#94a3b8;">Belum ada pertemuan tercatat bulan ini</td>
                                <td>-</td>
                            </tr>`).join('')
                        : '<tr><td colspan="5" class="empty-cell">Belum ada data kelas/mapel atau siswa.</td></tr>';
                    return;
                }

                let theadHTML = `
                    <tr>
                        <th rowspan="2" style="width: 40px;">No</th>
                        <th rowspan="2" style="width: 110px;">NIS</th>
                        <th rowspan="2" style="min-width: 180px; text-align: left;">Nama Siswa</th>
                        <th colspan="${dates.length}">Tanggal Pertemuan</th>
                        <th rowspan="2" style="width: 70px;">%</th>
                    </tr><tr>`;
                dates.forEach(tgl => {
                    const dayOnly = tgl.slice(8, 10);
                    theadHTML += `<th style="width: 40px; font-size: 12px;" title="${escapeHtml(tgl)}">${dayOnly}</th>`;
                });
                theadHTML += '</tr>';
                thead.innerHTML = theadHTML;

                tbody.innerHTML = rows.map((siswa, idx) => {
                    const recs = siswa.records || {};
                    let rowHTML = `
                        <td>${idx + 1}</td>
                        <td><code>${escapeHtml(siswa.nis)}</code></td>
                        <td style="text-align: left; font-weight: 500;">${escapeHtml(siswa.nama)}</td>
                    `;
                    let hadir = 0;
                    let tercatat = 0;
                    dates.forEach(tgl => {
                        const st = recs[tgl];
                        if (st) {
                            const kd = kodeMap[st] || '-';
                            tercatat++;
                            if (st === 'Hadir') hadir++;
                            rowHTML += `<td><span style="${styleMap[kd] || ''}">${kd}</span></td>`;
                        } else {
                            rowHTML += '<td style="color:#94a3b8;">-</td>';
                        }
                    });
                    const persen = tercatat > 0 ? `${Math.round((hadir / tercatat) * 100)}%` : '-';
                    rowHTML += `<td style="font-weight: bold; color: #22c55e;">${persen}</td>`;
                    return `<tr>${rowHTML}</tr>`;
                }).join('');
            }

            (async () => {
                try {
                    const meta = await apiFetch('../api/absensi.php?action=meta');
                    const jadwalList = meta.jadwal_rekap || meta.jadwal || [];
                    if (selectJadwal) {
                        selectJadwal.innerHTML = jadwalList.length
                            ? jadwalList.map(j => `<option value="${j.id_jadwal}">${escapeHtml(j.nama_kelas)} — ${escapeHtml(j.nama_mapel)}</option>`).join('')
                            : '<option value="">— Belum ada kelas &amp; mapel —</option>';
                    }
                    await renderGuruMapel();
                } catch (err) {
                    showToast(err.message, true);
                }
            })();

            selectJadwal?.addEventListener('change', () => renderGuruMapel().catch(err => showToast(err.message, true)));
            selectBulan?.addEventListener('change', () => renderGuruMapel().catch(err => showToast(err.message, true)));
            selectTahun?.addEventListener('change', () => renderGuruMapel().catch(err => showToast(err.message, true)));
            btnCari?.addEventListener('click', () => renderGuruMapel().catch(err => showToast(err.message, true)));
        }
    } catch (e) { console.error('Error Render Guru Mapel:', e); }

    // =========================================================================
    // ADMIN PANEL (TERHUBUNG PENUH KE DATABASE MYSQL VIA api/admin.php)
    // =========================================================================
    try {
        if (document.body.classList.contains('admin-page')) {
            const TAHUN_AJARAN_DEFAULT = '2025/2026';
            const ROLE_META = {
                guru_walas: { badgeClass: 'badge-role-walas' },
                guru_bk: { badgeClass: 'badge-role-bk' },
                guru_mapel: { badgeClass: 'badge-role-mapel' },
                guru_walas_mapel_BK: { badgeClass: 'badge-role-combo' }
            };
            const GURU_ROLE_KEYS = ['guru_walas', 'guru_bk', 'guru_mapel'];
            const GURU_ROLE_LABELS = { guru_walas: 'Wali Kelas', guru_bk: 'BK', guru_mapel: 'Mata Pelajaran' };

            let sekolahState = { jurusan: [], kelas: [], mapel: [] };
            let guruList = [];
            let siswaList = [];
            let tempGuruAssignments = [];
            let pendingDelete = null; // { resource: 'guru'|'siswa'|'jurusan'|'kelas'|'mapel', id }
            let chartAdminInstance = null;
            let editingGuruHasAccount = false;
            let editingSiswaHasAccount = false;

            const norm = v => String(v ?? '').trim().toLowerCase();

            function openModal(id) {
                document.getElementById(id)?.classList.add('show');
            }
            function closeModal(id) {
                document.getElementById(id)?.classList.remove('show');
            }

            function getJurusanByKelas(namaKelas) {
                const found = sekolahState.kelas.find(k => k.nama === namaKelas);
                return found ? found.jurusan : '';
            }

            function buildPermissionPreviewHtml(roles, walasKelas, assignments) {
                if (!roles.length) {
                    return '<strong>Hak Akses Guru:</strong><span style="color:#ef4444;">Pilih minimal 1 role untuk guru ini.</span>';
                }
                const hasWalas = roles.includes('guru_walas');
                const hasBk = roles.includes('guru_bk');
                const hasMapel = roles.includes('guru_mapel');
                const lines = [];
                if (hasWalas) {
                    const kelasWali = walasKelas ? escapeHtml(walasKelas) : '<em>Belum dipilih</em>';
                    lines.push(`• <b>Wali Kelas:</b> semua absen mapel &amp; kehadiran anak wali (<b>${kelasWali}</b>).`);
                }
                if (hasBk) {
                    lines.push('• <b>BK:</b> absen kehadiran siswa dari <b>semua kelas</b>.');
                }
                if (hasWalas || hasMapel) {
                    const list = assignments.length
                        ? assignments.map(a => `${escapeHtml(a.kelas)} (${escapeHtml(a.mapel)})`).join(', ')
                        : '<em>Belum ada kelas &amp; mapel</em>';
                    lines.push(`• <b>${hasMapel ? 'Mata Pelajaran' : 'Kelas diajar'}:</b> absen mapel dari kelas yang diajar: ${list}.`);
                }
                if (!hasBk && !hasWalas) {
                    lines.push('• <span style="color:#ef4444;">Tidak dapat mengakses absen kehadiran harian.</span>');
                }
                if (!hasMapel && !hasWalas) {
                    lines.push('• <span style="color:#ef4444;">Tidak dapat mengakses absen mapel.</span>');
                }
                return `<strong>Hak Akses Guru:</strong>${lines.join('<br>')}`;
            }

            function populateAdminSelects() {
                ['guruWalasKelas', 'assignKelasSelect', 'siswaKelas'].forEach(id => {
                    const el = document.getElementById(id);
                    if (!el) return;
                    const prev = el.value;
                    el.innerHTML = sekolahState.kelas.length
                        ? sekolahState.kelas.map(k =>
                            `<option value="${escapeHtml(k.nama)}">${escapeHtml(k.nama)} (${escapeHtml(k.jurusan)})</option>`
                        ).join('')
                        : '<option value="">— Belum ada kelas (isi di Data Sekolah) —</option>';
                    if (prev && sekolahState.kelas.some(k => k.nama === prev)) el.value = prev;
                });

                const siswaFilter = document.getElementById('siswaKelasFilter');
                if (siswaFilter) {
                    const prev = siswaFilter.value || 'all';
                    siswaFilter.innerHTML = '<option value="all">Semua Kelas</option>' +
                        sekolahState.kelas.map(k => `<option value="${escapeHtml(k.nama)}">${escapeHtml(k.nama)}</option>`).join('');
                    siswaFilter.value = prev;
                }

                const mapelEl = document.getElementById('assignMapelSelect');
                if (mapelEl) {
                    mapelEl.innerHTML = sekolahState.mapel.length
                        ? sekolahState.mapel.map(m => `<option value="${escapeHtml(m.nama)}">${escapeHtml(m.nama)}</option>`).join('')
                        : '<option value="">— Belum ada mapel (isi di Data Sekolah) —</option>';
                }
            }

            // ---------- DASHBOARD ADMIN ----------
            function renderAdminChart() {
                const canvas = document.getElementById('chartAdmin');
                const modeSelect = document.getElementById('filterChartMode');
                if (!canvas || typeof Chart === 'undefined') return;

                const mode = modeSelect ? modeSelect.value : 'role';
                let labels = [];
                let dataValues = [];
                let datasetLabel = '';

                if (mode === 'role') {
                    labels = ['Wali Kelas', 'Guru BK', 'Guru Mapel', 'Kombinasi', 'Siswa'];
                    dataValues = [
                        guruList.filter(u => u.role === 'guru_walas').length,
                        guruList.filter(u => u.role === 'guru_bk').length,
                        guruList.filter(u => u.role === 'guru_mapel').length,
                        guruList.filter(u => u.role === 'guru_walas_mapel_BK').length,
                        siswaList.length
                    ];
                    datasetLabel = 'Jumlah Data';
                } else {
                    labels = sekolahState.jurusan.map(j => j.nama);
                    dataValues = labels.map(j => siswaList.filter(s => s.jurusan === j).length);
                    datasetLabel = 'Jumlah Siswa';
                }

                if (chartAdminInstance) {
                    chartAdminInstance.data.labels = labels;
                    chartAdminInstance.data.datasets[0].label = datasetLabel;
                    chartAdminInstance.data.datasets[0].data = dataValues;
                    chartAdminInstance.update();
                    return;
                }

                chartAdminInstance = new Chart(canvas, {
                    type: 'bar',
                    data: {
                        labels,
                        datasets: [{
                            label: datasetLabel,
                            data: dataValues,
                            backgroundColor: '#3b82f6',
                            borderRadius: 6
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
                    }
                });
            }

            function renderAdminDashboard() {
                const statWalas = document.getElementById('statWalas');
                if (!statWalas) return;

                statWalas.textContent = guruList.filter(g => (g.roles || []).includes('guru_walas')).length;
                document.getElementById('statBk').textContent = guruList.filter(g => (g.roles || []).includes('guru_bk')).length;
                document.getElementById('statMapel').textContent = guruList.filter(g => (g.roles || []).includes('guru_mapel')).length;
                document.getElementById('statTotalGuru').textContent = guruList.length;
                document.getElementById('statTotalSiswa').textContent = siswaList.length;
                renderAdminChart();
            }

            document.getElementById('filterChartMode')?.addEventListener('change', renderAdminChart);

            // ---------- DATA GURU ----------
            function renderGuruTable() {
                const tbody = document.getElementById('guruTableBody');
                if (!tbody) return;

                const keyword = norm(document.getElementById('guruSearchInput')?.value);
                const roleFilter = document.getElementById('guruRoleFilter')?.value || 'all';

                const filtered = guruList.filter(g => {
                    const matchText = !keyword || norm(g.name).includes(keyword) || norm(g.code).includes(keyword);
                    const matchRole = roleFilter === 'all' || (g.roles || []).includes(roleFilter);
                    return matchText && matchRole;
                });

                if (!filtered.length) {
                    tbody.innerHTML = '<tr><td colspan="8" class="empty-cell">Belum ada data guru di database.</td></tr>';
                    return;
                }

                tbody.innerHTML = filtered.map(guru => {
                    const roles = guru.roles || [];
                    const roleBadgesHtml = roles.length
                        ? `<div class="chip-list">${roles.map(r =>
                            `<span class="admin-badge-pill ${ROLE_META[r].badgeClass}">${GURU_ROLE_LABELS[r]}</span>`
                        ).join('')}</div>`
                        : '—';
                    const waliText = roles.includes('guru_walas')
                        ? (guru.walasKelas ? `<span class="chip">${escapeHtml(guru.walasKelas)}</span>` : '-')
                        : '—';

                    let mapelHtml = '—';
                    if (roles.includes('guru_bk') && !roles.includes('guru_walas') && !roles.includes('guru_mapel')) {
                        mapelHtml = '<span style="font-size:12px;color:var(--text-muted);">Hanya absen kehadiran semua kelas</span>';
                    } else if (guru.assignments?.length) {
                        mapelHtml = `<div class="chip-list">${guru.assignments.map(a =>
                            `<span class="chip">${escapeHtml(a.kelas)} • ${escapeHtml(a.mapel)}</span>`
                        ).join('')}</div>`;
                    }

                    let akunHtml = '<span style="font-size:12px;color:var(--text-muted);"><i class="fa-solid fa-user-xmark"></i> Belum Dibuat</span>';
                    if (guru.hasAccount) {
                        const pwNote = guru.mustChangePassword
                            ? '<div style="font-size:11px;color:#d97706;margin-top:3px;"><i class="fa-solid fa-key"></i> Belum ganti password</div>'
                            : '<div style="font-size:11px;color:#16a34a;margin-top:3px;"><i class="fa-solid fa-shield-check"></i> Password aktif</div>';
                        akunHtml = `<span class="admin-badge-pill badge-role-walas" title="Username: ${escapeHtml(guru.username || guru.code || '-')}"><i class="fa-solid fa-user-check"></i> Aktif (${escapeHtml(guru.username || guru.code || '-')})</span>${pwNote}`;
                    }

                    return `
                        <tr>
                            <td>${guru.code ? `<code>${escapeHtml(guru.code)}</code>` : '-'}</td>
                            <td style="font-weight: 500;">${escapeHtml(guru.name)}</td>
                            <td>${escapeHtml(guru.gender || '-')}</td>
                            <td>${roleBadgesHtml}</td>
                            <td>${waliText}</td>
                            <td>${mapelHtml}</td>
                            <td>${akunHtml}</td>
                            <td>
                                <div class="action-btns">
                                    <button type="button" class="btn-action edit" data-action="edit-guru" data-id="${guru.id}" title="Edit Data & Role Guru"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="btn-action delete" data-action="delete-guru" data-id="${guru.id}" title="Hapus Guru"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            function renderAssignmentChips() {
                const container = document.getElementById('assignmentChipList');
                if (!container) return;
                if (!tempGuruAssignments.length) {
                    container.innerHTML = '<span style="font-size:12px;color:var(--text-muted);">Belum ada kelas &amp; mapel ditambahkan.</span>';
                    return;
                }
                container.innerHTML = tempGuruAssignments.map((item, idx) => `
                    <span class="chip">
                        ${escapeHtml(item.kelas)} — ${escapeHtml(item.mapel)}
                        <button type="button" data-chip-idx="${idx}"><i class="fa-solid fa-xmark"></i></button>
                    </span>
                `).join('');
                container.querySelectorAll('button[data-chip-idx]').forEach(btn => {
                    btn.addEventListener('click', () => {
                        tempGuruAssignments.splice(parseInt(btn.dataset.chipIdx, 10), 1);
                        syncGuruModalRoleUI();
                    });
                });
            }

            function getModalRoles() {
                return Array.from(document.querySelectorAll('#guruRoleCheckboxes input[name="guruRoleCheck"]:checked'))
                    .map(input => input.value);
            }

            function setModalRoles(roles) {
                document.querySelectorAll('#guruRoleCheckboxes input[name="guruRoleCheck"]').forEach(input => {
                    input.checked = roles.includes(input.value);
                });
            }

            function syncGuruModalRoleUI() {
                if (!document.getElementById('guruRoleCheckboxes')) return;
                const roles = getModalRoles();
                const hasWalas = roles.includes('guru_walas');
                const hasMapel = roles.includes('guru_mapel');
                const walasKelas = document.getElementById('guruWalasKelas').value;
                document.getElementById('walasKelasGroup').style.display = hasWalas ? 'flex' : 'none';
                document.getElementById('mengajarGroup').style.display = (hasWalas || hasMapel) ? 'flex' : 'none';
                renderAssignmentChips();
                document.getElementById('guruPermPreview').innerHTML =
                    buildPermissionPreviewHtml(roles, walasKelas, tempGuruAssignments);
            }

            function syncGuruAccountUI() {
                const hasAccEl = document.getElementById('guruHasAccount');
                const nipEl = document.getElementById('guruNip');
                const userPrevEl = document.getElementById('guruUsernamePreview');
                const passEl = document.getElementById('guruPassword');
                const fieldsEl = document.getElementById('guruAccountFields');
                if (!hasAccEl || !passEl) return;

                const nipVal = (nipEl?.value || '').trim();
                if (userPrevEl) userPrevEl.value = nipVal || '(Isi NIP terlebih dahulu)';
                if (fieldsEl) fieldsEl.style.opacity = hasAccEl.checked ? '1' : '0.5';
                passEl.disabled = !hasAccEl.checked;
                passEl.placeholder = editingGuruHasAccount
                    ? 'Kosongkan jika tidak reset password'
                    : 'Masukkan password awal guru (min. 4 karakter)';
                if (!hasAccEl.checked) passEl.value = '';
            }

            function openGuruModal(guruId = null) {
                const form = document.getElementById('guruForm');
                if (!form) return;
                form.reset();
                const passEl = document.getElementById('guruPassword');
                const hasAccEl = document.getElementById('guruHasAccount');
                if (passEl) passEl.value = '';

                if (guruId) {
                    const guru = guruList.find(g => String(g.id) === String(guruId));
                    if (!guru) return;
                    editingGuruHasAccount = Boolean(guru.hasAccount);
                    document.getElementById('guruModalTitle').textContent = 'Edit Data & Role Guru';
                    document.getElementById('guruId').value = guru.id;
                    document.getElementById('guruNip').value = guru.code || '';
                    document.getElementById('guruNama').value = guru.name;
                    document.getElementById('guruGender').value = guru.gender || 'L';
                    setModalRoles(guru.roles?.length ? guru.roles : ['guru_mapel']);
                    document.getElementById('guruWalasKelas').value = guru.walasKelas || sekolahState.kelas[0]?.nama || '';
                    tempGuruAssignments = JSON.parse(JSON.stringify(guru.assignments || []));
                    if (hasAccEl) hasAccEl.checked = editingGuruHasAccount;
                } else {
                    editingGuruHasAccount = false;
                    document.getElementById('guruModalTitle').textContent = 'Tambah Guru Baru';
                    document.getElementById('guruId').value = '';
                    setModalRoles(['guru_walas']);
                    document.getElementById('guruGender').value = 'L';
                    document.getElementById('guruWalasKelas').value = sekolahState.kelas[0]?.nama || '';
                    tempGuruAssignments = [];
                    if (hasAccEl) hasAccEl.checked = true;
                }
                syncGuruModalRoleUI();
                syncGuruAccountUI();
                openModal('guruModal');
            }

            document.getElementById('guruRoleCheckboxes')?.addEventListener('change', syncGuruModalRoleUI);
            document.getElementById('guruWalasKelas')?.addEventListener('change', syncGuruModalRoleUI);
            document.getElementById('guruHasAccount')?.addEventListener('change', syncGuruAccountUI);
            document.getElementById('guruNip')?.addEventListener('input', syncGuruAccountUI);

            document.getElementById('btnAddAssignment')?.addEventListener('click', () => {
                const kelas = document.getElementById('assignKelasSelect').value;
                const mapel = document.getElementById('assignMapelSelect').value;
                if (!kelas || !mapel) {
                    showToast('Kelas / mapel belum tersedia. Isi dulu di menu Data Sekolah.', true);
                    return;
                }
                if (tempGuruAssignments.some(a => a.kelas === kelas && a.mapel === mapel)) {
                    showToast('Kelas dan mapel tersebut sudah ada.', true);
                    return;
                }
                tempGuruAssignments.push({ kelas, mapel });
                syncGuruModalRoleUI();
            });

            document.getElementById('guruForm')?.addEventListener('submit', async e => {
                e.preventDefault();
                const payload = {
                    op: 'save',
                    id: parseInt(document.getElementById('guruId').value, 10) || 0,
                    code: document.getElementById('guruNip').value.trim(),
                    name: document.getElementById('guruNama').value.trim(),
                    gender: document.getElementById('guruGender').value,
                    roles: getModalRoles(),
                    walasKelas: document.getElementById('guruWalasKelas').value,
                    assignments: tempGuruAssignments,
                    hasAccount: Boolean(document.getElementById('guruHasAccount')?.checked),
                    password: document.getElementById('guruPassword')?.value || ''
                };
                try {
                    const res = await apiFetch('../api/admin.php?resource=guru', {
                        method: 'POST',
                        body: JSON.stringify(payload)
                    });
                    showToast(res.message);
                    closeModal('guruModal');
                    await refreshAllAdminData();
                } catch (err) {
                    showToast(err.message, true);
                }
            });

            // ---------- DATA SISWA ----------
            function renderSiswaTable() {
                const tbody = document.getElementById('siswaTableBody');
                if (!tbody) return;

                const keyword = norm(document.getElementById('siswaSearchInput')?.value);
                const kelasFilter = document.getElementById('siswaKelasFilter')?.value || 'all';

                const filtered = siswaList.filter(s => {
                    const matchText = !keyword || norm(s.name).includes(keyword) || norm(s.code).includes(keyword);
                    const matchKelas = kelasFilter === 'all' || s.kelas === kelasFilter;
                    return matchText && matchKelas;
                });

                if (!filtered.length) {
                    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Belum ada data siswa di database.</td></tr>';
                    return;
                }

                tbody.innerHTML = filtered.map(siswa => {
                    let akunHtml = '<span style="font-size:12px;color:var(--text-muted);"><i class="fa-solid fa-user-xmark"></i> Belum Dibuat</span>';
                    if (siswa.hasAccount) {
                        const pwNote = siswa.mustChangePassword
                            ? '<div style="font-size:11px;color:#d97706;margin-top:3px;"><i class="fa-solid fa-key"></i> Belum ganti password</div>'
                            : '<div style="font-size:11px;color:#16a34a;margin-top:3px;"><i class="fa-solid fa-shield-check"></i> Password aktif</div>';
                        akunHtml = `<span class="admin-badge-pill badge-role-walas" title="Username: ${escapeHtml(siswa.username || siswa.code)}"><i class="fa-solid fa-user-check"></i> Aktif (${escapeHtml(siswa.username || siswa.code)})</span>${pwNote}`;
                    }

                    return `
                        <tr>
                            <td><code>${escapeHtml(siswa.code)}</code></td>
                            <td style="font-weight: 500;">${escapeHtml(siswa.name)}</td>
                            <td>${escapeHtml(siswa.gender || '-')}</td>
                            <td><span class="chip">${escapeHtml(siswa.kelas || '-')}</span></td>
                            <td>${escapeHtml(siswa.jurusan || '-')}</td>
                            <td>${akunHtml}</td>
                            <td>
                                <div class="action-btns">
                                    <button type="button" class="btn-action edit" data-action="edit-siswa" data-id="${siswa.id}" title="Edit Siswa"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="btn-action delete" data-action="delete-siswa" data-id="${siswa.id}" title="Hapus Siswa"><i class="fa-solid fa-trash"></i></button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            }

            function syncSiswaJurusan() {
                const kelasEl = document.getElementById('siswaKelas');
                const jurEl = document.getElementById('siswaJurusan');
                if (kelasEl && jurEl) jurEl.value = getJurusanByKelas(kelasEl.value);
            }

            function syncSiswaAccountUI() {
                const hasAccEl = document.getElementById('siswaHasAccount');
                const nisEl = document.getElementById('siswaNis');
                const userPrevEl = document.getElementById('siswaUsernamePreview');
                const passEl = document.getElementById('siswaPassword');
                const fieldsEl = document.getElementById('siswaAccountFields');
                if (!hasAccEl || !passEl) return;

                const nisVal = (nisEl?.value || '').trim();
                if (userPrevEl) userPrevEl.value = nisVal || '(Isi NIS terlebih dahulu)';
                if (fieldsEl) fieldsEl.style.opacity = hasAccEl.checked ? '1' : '0.5';
                passEl.disabled = !hasAccEl.checked;
                passEl.placeholder = editingSiswaHasAccount
                    ? 'Kosongkan jika tidak reset password'
                    : 'Masukkan password awal siswa (min. 4 karakter)';
                if (!hasAccEl.checked) passEl.value = '';
            }

            function openSiswaModal(siswaId = null) {
                const form = document.getElementById('siswaForm');
                if (!form) return;
                form.reset();
                const passEl = document.getElementById('siswaPassword');
                const hasAccEl = document.getElementById('siswaHasAccount');
                if (passEl) passEl.value = '';

                if (siswaId) {
                    const siswa = siswaList.find(s => String(s.id) === String(siswaId));
                    if (!siswa) return;
                    editingSiswaHasAccount = Boolean(siswa.hasAccount);
                    document.getElementById('siswaModalTitle').textContent = 'Edit Data Siswa';
                    document.getElementById('siswaId').value = siswa.id;
                    document.getElementById('siswaNis').value = siswa.code;
                    document.getElementById('siswaNama').value = siswa.name;
                    document.getElementById('siswaGender').value = siswa.gender || 'L';
                    document.getElementById('siswaKelas').value = siswa.kelas || sekolahState.kelas[0]?.nama || '';
                    if (hasAccEl) hasAccEl.checked = editingSiswaHasAccount;
                } else {
                    editingSiswaHasAccount = false;
                    document.getElementById('siswaModalTitle').textContent = 'Tambah Siswa Baru';
                    document.getElementById('siswaId').value = '';
                    document.getElementById('siswaKelas').value = sekolahState.kelas[0]?.nama || '';
                    if (hasAccEl) hasAccEl.checked = true;
                    if (!sekolahState.kelas.length) showToast('Belum ada data kelas. Isi dulu di menu Data Sekolah.', true);
                }
                syncSiswaJurusan();
                syncSiswaAccountUI();
                openModal('siswaModal');
            }

            document.getElementById('siswaKelas')?.addEventListener('change', syncSiswaJurusan);
            document.getElementById('siswaHasAccount')?.addEventListener('change', syncSiswaAccountUI);
            document.getElementById('siswaNis')?.addEventListener('input', syncSiswaAccountUI);

            document.getElementById('siswaForm')?.addEventListener('submit', async e => {
                e.preventDefault();
                const payload = {
                    op: 'save',
                    id: parseInt(document.getElementById('siswaId').value, 10) || 0,
                    code: document.getElementById('siswaNis').value.trim(),
                    name: document.getElementById('siswaNama').value.trim(),
                    gender: document.getElementById('siswaGender').value,
                    kelas: document.getElementById('siswaKelas').value,
                    hasAccount: Boolean(document.getElementById('siswaHasAccount')?.checked),
                    password: document.getElementById('siswaPassword')?.value || ''
                };
                try {
                    const res = await apiFetch('../api/admin.php?resource=siswa', {
                        method: 'POST',
                        body: JSON.stringify(payload)
                    });
                    showToast(res.message);
                    closeModal('siswaModal');
                    await refreshAllAdminData();
                } catch (err) {
                    showToast(err.message, true);
                }
            });

            // ---------- DATA SEKOLAH ----------
            function renderJurusanTable() {
                const tbody = document.getElementById('jurusanTableBody');
                if (!tbody) return;
                if (!sekolahState.jurusan.length) {
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada jurusan. Klik "Tambah Jurusan".</td></tr>';
                    return;
                }
                tbody.innerHTML = sekolahState.jurusan.map((j, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td style="font-weight: 500;">${escapeHtml(j.nama)}</td>
                        <td>${sekolahState.kelas.filter(k => k.jurusan === j.nama).length} kelas</td>
                        <td>
                            <div class="action-btns">
                                <button type="button" class="btn-action edit" data-sekolah-action="edit" data-type="jurusan" data-id="${j.id}" title="Edit Jurusan"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" class="btn-action delete" data-sekolah-action="delete" data-type="jurusan" data-id="${j.id}" title="Hapus Jurusan"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('');
            }

            function renderKelasTable() {
                const tbody = document.getElementById('kelasTableBody');
                if (!tbody) return;
                const keyword = norm(document.getElementById('kelasSearchInput')?.value);
                const list = sekolahState.kelas.filter(k => !keyword || norm(k.nama).includes(keyword) || norm(k.jurusan).includes(keyword));
                if (!list.length) {
                    tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Belum ada data kelas.</td></tr>';
                    return;
                }
                tbody.innerHTML = list.map((k, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td style="font-weight: 500;">${escapeHtml(k.nama)}</td>
                        <td>${escapeHtml(k.tingkat)}</td>
                        <td>${escapeHtml(k.jurusan)}</td>
                        <td>${escapeHtml(k.tahun)}</td>
                        <td>
                            <div class="action-btns">
                                <button type="button" class="btn-action edit" data-sekolah-action="edit" data-type="kelas" data-id="${k.id}" title="Edit Kelas"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" class="btn-action delete" data-sekolah-action="delete" data-type="kelas" data-id="${k.id}" title="Hapus Kelas"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('');
            }

            function renderMapelTable() {
                const tbody = document.getElementById('mapelTableBody');
                if (!tbody) return;
                const keyword = norm(document.getElementById('mapelSearchInput')?.value);
                const list = sekolahState.mapel.filter(m => !keyword || norm(m.nama).includes(keyword) || norm(m.kode).includes(keyword));
                if (!list.length) {
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada data mata pelajaran.</td></tr>';
                    return;
                }
                tbody.innerHTML = list.map((m, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td>${m.kode ? `<code>${escapeHtml(m.kode)}</code>` : '-'}</td>
                        <td style="font-weight: 500;">${escapeHtml(m.nama)}</td>
                        <td>
                            <div class="action-btns">
                                <button type="button" class="btn-action edit" data-sekolah-action="edit" data-type="mapel" data-id="${m.id}" title="Edit Mapel"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" class="btn-action delete" data-sekolah-action="delete" data-type="mapel" data-id="${m.id}" title="Hapus Mapel"><i class="fa-solid fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>`).join('');
            }

            function fillKelasFormSelects() {
                const jurEl = document.getElementById('kelasJurusan');
                if (jurEl) {
                    jurEl.innerHTML = sekolahState.jurusan.length
                        ? sekolahState.jurusan.map(j => `<option value="${escapeHtml(j.nama)}">${escapeHtml(j.nama)}</option>`).join('')
                        : '<option value="">— Isi dulu data Jurusan —</option>';
                }
            }

            function renderSekolahStats() {
                const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
                set('statJurusan', sekolahState.jurusan.length);
                set('statKelas', sekolahState.kelas.length);
                set('statMapelSekolah', sekolahState.mapel.length);
            }

            function renderSekolahAll() {
                renderJurusanTable();
                renderKelasTable();
                renderMapelTable();
                fillKelasFormSelects();
                renderSekolahStats();
            }

            function switchSekolahTab(name) {
                if (!['jurusan', 'kelas', 'mapel'].includes(name)) name = 'jurusan';
                document.querySelectorAll('[data-tab-btn]').forEach(b => b.classList.toggle('active', b.dataset.tabBtn === name));
                document.querySelectorAll('[data-tab-panel]').forEach(p => p.classList.toggle('active', p.dataset.tabPanel === name));
                try { history.replaceState(null, '', '#' + name); } catch (e) {}
            }

            if (document.getElementById('sekolahTabs')) {
                document.querySelectorAll('[data-tab-btn]').forEach(btn =>
                    btn.addEventListener('click', () => switchSekolahTab(btn.dataset.tabBtn)));
                switchSekolahTab((location.hash || '').replace('#', '') || 'jurusan');

                function openJurusanModal(id = null) {
                    document.getElementById('jurusanForm').reset();
                    const item = id ? sekolahState.jurusan.find(j => String(j.id) === String(id)) : null;
                    document.getElementById('jurusanModalTitle').textContent = item ? 'Edit Jurusan' : 'Tambah Jurusan';
                    document.getElementById('jurusanId').value = item ? item.id : '';
                    document.getElementById('jurusanNama').value = item ? item.nama : '';
                    openModal('jurusanModal');
                }

                function openKelasModal(id = null) {
                    document.getElementById('kelasForm').reset();
                    fillKelasFormSelects();
                    const item = id ? sekolahState.kelas.find(k => String(k.id) === String(id)) : null;
                    document.getElementById('kelasModalTitle').textContent = item ? 'Edit Kelas' : 'Tambah Kelas';
                    document.getElementById('kelasId').value = item ? item.id : '';
                    document.getElementById('kelasNama').value = item ? item.nama : '';
                    document.getElementById('kelasTingkat').value = item ? item.tingkat : 'X';
                    document.getElementById('kelasJurusan').value = item ? item.jurusan : (sekolahState.jurusan[0]?.nama || '');
                    document.getElementById('kelasTahun').value = item ? item.tahun : TAHUN_AJARAN_DEFAULT;
                    if (!item && !sekolahState.jurusan.length) showToast('Isi dulu data Jurusan sebelum menambah kelas.', true);
                    openModal('kelasModal');
                }

                function openMapelModal(id = null) {
                    document.getElementById('mapelForm').reset();
                    const item = id ? sekolahState.mapel.find(m => String(m.id) === String(id)) : null;
                    document.getElementById('mapelModalTitle').textContent = item ? 'Edit Mata Pelajaran' : 'Tambah Mata Pelajaran';
                    document.getElementById('mapelId').value = item ? item.id : '';
                    document.getElementById('mapelKode').value = item ? (item.kode || '') : '';
                    document.getElementById('mapelNama').value = item ? item.nama : '';
                    openModal('mapelModal');
                }

                document.getElementById('btnAddJurusan')?.addEventListener('click', () => openJurusanModal());
                document.getElementById('btnAddKelas')?.addEventListener('click', () => openKelasModal());
                document.getElementById('btnAddMapel')?.addEventListener('click', () => openMapelModal());
                document.getElementById('kelasSearchInput')?.addEventListener('input', renderKelasTable);
                document.getElementById('mapelSearchInput')?.addEventListener('input', renderMapelTable);

                document.getElementById('jurusanForm')?.addEventListener('submit', async e => {
                    e.preventDefault();
                    try {
                        const res = await apiFetch('../api/admin.php?resource=jurusan', {
                            method: 'POST',
                            body: JSON.stringify({
                                op: 'save',
                                id: parseInt(document.getElementById('jurusanId').value, 10) || 0,
                                nama: document.getElementById('jurusanNama').value.trim()
                            })
                        });
                        showToast(res.message);
                        closeModal('jurusanModal');
                        await refreshAllAdminData();
                    } catch (err) {
                        showToast(err.message, true);
                    }
                });

                document.getElementById('kelasForm')?.addEventListener('submit', async e => {
                    e.preventDefault();
                    try {
                        const res = await apiFetch('../api/admin.php?resource=kelas', {
                            method: 'POST',
                            body: JSON.stringify({
                                op: 'save',
                                id: parseInt(document.getElementById('kelasId').value, 10) || 0,
                                nama: document.getElementById('kelasNama').value.trim(),
                                tingkat: document.getElementById('kelasTingkat').value,
                                jurusan: document.getElementById('kelasJurusan').value,
                                tahun: document.getElementById('kelasTahun').value.trim() || TAHUN_AJARAN_DEFAULT
                            })
                        });
                        showToast(res.message);
                        closeModal('kelasModal');
                        await refreshAllAdminData();
                    } catch (err) {
                        showToast(err.message, true);
                    }
                });

                document.getElementById('mapelForm')?.addEventListener('submit', async e => {
                    e.preventDefault();
                    try {
                        const res = await apiFetch('../api/admin.php?resource=mapel', {
                            method: 'POST',
                            body: JSON.stringify({
                                op: 'save',
                                id: parseInt(document.getElementById('mapelId').value, 10) || 0,
                                kode: document.getElementById('mapelKode').value.trim(),
                                nama: document.getElementById('mapelNama').value.trim()
                            })
                        });
                        showToast(res.message);
                        closeModal('mapelModal');
                        await refreshAllAdminData();
                    } catch (err) {
                        showToast(err.message, true);
                    }
                });

                document.addEventListener('click', e => {
                    const btn = e.target.closest('[data-sekolah-action]');
                    if (!btn) return;
                    const { type, id } = btn.dataset;
                    if (btn.dataset.sekolahAction === 'edit') {
                        if (type === 'jurusan') openJurusanModal(id);
                        if (type === 'kelas') openKelasModal(id);
                        if (type === 'mapel') openMapelModal(id);
                        return;
                    }
                    const item = (sekolahState[type] || []).find(x => String(x.id) === String(id));
                    if (!item) return;
                    pendingDelete = { resource: type, id: item.id };
                    const label = { jurusan: 'jurusan', kelas: 'kelas', mapel: 'mata pelajaran' }[type];
                    document.getElementById('confirmMessage').innerHTML =
                        `Yakin ingin menghapus ${label} <strong>${escapeHtml(item.nama)}</strong>?`;
                    openModal('confirmModal');
                });
            }

            // ---------- EVENT LISTENER UMUM ADMIN ----------
            document.addEventListener('click', e => {
                const actionBtn = e.target.closest('[data-action]');
                if (actionBtn) {
                    const action = actionBtn.dataset.action;
                    const id = actionBtn.dataset.id;
                    if (action === 'edit-guru') openGuruModal(id);
                    if (action === 'edit-siswa') openSiswaModal(id);
                    if (action === 'delete-guru' || action === 'delete-siswa') {
                        const isGuru = action === 'delete-guru';
                        const list = isGuru ? guruList : siswaList;
                        const target = list.find(u => String(u.id) === String(id));
                        if (!target) return;
                        pendingDelete = { resource: isGuru ? 'guru' : 'siswa', id: target.id };
                        document.getElementById('confirmMessage').innerHTML =
                            `Yakin ingin menghapus data <strong>${escapeHtml(target.name)}</strong>${target.code ? ` (${escapeHtml(target.code)})` : ''}?`;
                        openModal('confirmModal');
                    }
                }
                const closeBtn = e.target.closest('[data-close-modal]');
                if (closeBtn) closeModal(closeBtn.dataset.closeModal);
                if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('show');
            });

            document.getElementById('btnConfirmDelete')?.addEventListener('click', async () => {
                if (!pendingDelete) return;
                const { resource, id } = pendingDelete;
                pendingDelete = null;
                try {
                    const res = await apiFetch(`../api/admin.php?resource=${encodeURIComponent(resource)}`, {
                        method: 'POST',
                        body: JSON.stringify({ op: 'delete', id })
                    });
                    closeModal('confirmModal');
                    showToast(res.message);
                    await refreshAllAdminData();
                } catch (err) {
                    closeModal('confirmModal');
                    showToast(err.message, true);
                }
            });

            document.getElementById('btnAddGuru')?.addEventListener('click', () => openGuruModal());
            document.getElementById('btnAddSiswa')?.addEventListener('click', () => openSiswaModal());
            document.getElementById('guruSearchInput')?.addEventListener('input', renderGuruTable);
            document.getElementById('guruRoleFilter')?.addEventListener('change', renderGuruTable);
            document.getElementById('siswaSearchInput')?.addEventListener('input', renderSiswaTable);
            document.getElementById('siswaKelasFilter')?.addEventListener('change', renderSiswaTable);

            async function refreshAllAdminData() {
                const data = await apiFetch('../api/admin.php?resource=bootstrap');
                sekolahState = data.sekolah || { jurusan: [], kelas: [], mapel: [] };
                guruList = data.guru || [];
                siswaList = data.siswa || [];
                populateAdminSelects();
                renderAdminDashboard();
                renderGuruTable();
                renderSiswaTable();
                renderSekolahAll();
            }

            // Hanya jalankan bootstrap admin di halaman yang memang butuh data admin
            if (document.getElementById('statWalas') || document.getElementById('guruTableBody') ||
                document.getElementById('siswaTableBody') || document.getElementById('sekolahTabs')) {
                refreshAllAdminData().catch(err => showToast(err.message, true));
            }
        }
    } catch (e) { console.error('Error Admin Panel:', e); }
});

/* === OTOMATIS TAMPILKAN TOMBOL BACK MOBILE DI SEMUA HALAMAN SUB-MENU === */
document.addEventListener("DOMContentLoaded", function () {
    const path = window.location.pathname.toLowerCase();
    const fileName = path.split("/").pop();

    // Jangan tampilkan di halaman Dashboard (index) atau Login
    const halamanDikecualikan = ["", "index.html", "index.php", "login.php"];
    if (halamanDikecualikan.includes(fileName)) return;

    // Cegah duplikat jika sudah dipasang manual
    if (document.querySelector(".mobile-back-wrap")) return;

    const mainContent = document.querySelector(".main-content") || document.body;

    // Buat elemen header Back (pakai class mobile-only agar hanya muncul di tampilan HP)
    const backWrap = document.createElement("div");
    backWrap.className = "mobile-only mobile-back-wrap no-print";
    backWrap.innerHTML = `
        <div class="mobile-back-bar">
            <button type="button" class="mobile-back-btn" aria-label="Kembali">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
            <span class="mobile-back-title">Back</span>
        </div>
    `;

    // Fungsi kembali ke halaman sebelumnya (aman jika dibuka langsung tanpa riwayat)
    function kembaliSebelumnya() {
        if (window.history.length > 1 && document.referrer.includes(window.location.host)) {
            window.history.back();
        } else {
            window.location.href = "index.html";
        }
    }

    // Klik panah "<" maupun tulisan "Back" sama-sama kembali ke halaman sebelumnya
    backWrap.querySelector(".mobile-back-btn").addEventListener("click", kembaliSebelumnya);
    backWrap.querySelector(".mobile-back-title").addEventListener("click", kembaliSebelumnya);

    // Sisipkan di bagian paling atas konten utama
    mainContent.insertBefore(backWrap, mainContent.firstChild);
});
/* === OTOMATIS TAMPILKAN TOMBOL BACK MOBILE (TRANSPARAN & MENYESUAIKAN HEADER) === */
document.addEventListener("DOMContentLoaded", function () {
    const path = window.location.pathname.toLowerCase();
    const fileName = path.split("/").pop();

    // Jangan tampilkan di halaman Dashboard (index) atau Login
    const halamanDikecualikan = ["", "index.html", "index.php", "login.php"];
    if (halamanDikecualikan.includes(fileName)) return;
    if (document.querySelector(".mobile-back-wrap")) return;

    // Sisipkan CSS langsung agar selalu aktif tanpa terhalang cache style.css?v=...
    if (!document.getElementById("siabsen-mobile-back-style")) {
        const styleEl = document.createElement("style");
        styleEl.id = "siabsen-mobile-back-style";
        styleEl.textContent = `
            .mobile-back-wrap {
                width: 100%;
                box-sizing: border-box;
            }
            .mobile-back-bar {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                height: 38px;
                background: transparent;
            }
            .mobile-back-btn {
                position: absolute;
                left: 0;
                top: 50%;
                transform: translateY(-50%);
                width: 36px;
                height: 36px;
                padding: 0;
                margin: 0;
                border: none !important;
                outline: none !important;
                background: transparent !important;
                box-shadow: none !important;
                border-radius: 50%;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 18px;
                cursor: pointer;
                -webkit-tap-highlight-color: transparent;
                transition: background 0.18s ease, transform 0.15s ease;
            }
            .mobile-back-title {
                font-size: 16px;
                font-weight: 700;
                letter-spacing: 0.2px;
                cursor: pointer;
                user-select: none;
            }

            /* 1. Menyatu transparan di dalam header biru (.mobile-hero) */
            .mobile-back-wrap.on-hero {
                margin: -6px 0 12px 0;
                padding-bottom: 8px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.16);
            }
            .mobile-back-wrap.on-hero .mobile-back-btn,
            .mobile-back-wrap.on-hero .mobile-back-title {
                color: #ffffff;
            }
            .mobile-back-wrap.on-hero .mobile-back-btn:hover,
            .mobile-back-wrap.on-hero .mobile-back-btn:active {
                background: rgba(255, 255, 255, 0.18) !important;
                transform: translateY(-50%) scale(0.94);
            }

            /* 2. Gaya transparan halus untuk halaman tanpa header biru (misal Scan Barcode) */
            .mobile-back-wrap.on-light {
                padding: 10px 14px 2px;
                background: transparent;
            }
            .mobile-back-wrap.on-light .mobile-back-bar {
                height: 44px;
                padding: 0 12px;
                border-radius: 14px;
                background: rgba(255, 255, 255, 0.75);
                backdrop-filter: blur(8px);
                border: 1px solid rgba(148, 163, 184, 0.25);
            }
            .mobile-back-wrap.on-light .mobile-back-btn {
                left: 6px;
                color: #2563eb;
            }
            .mobile-back-wrap.on-light .mobile-back-title {
                color: #16183b;
            }
            .mobile-back-wrap.on-light .mobile-back-btn:active {
                background: rgba(37, 99, 235, 0.12) !important;
            }

            @media print {
                .mobile-back-wrap {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(styleEl);
    }

    const mobileHero = document.querySelector(".mobile-hero");
    const backWrap = document.createElement("div");
    backWrap.className = "mobile-only mobile-back-wrap no-print " + (mobileHero ? "on-hero" : "on-light");
    backWrap.innerHTML = `
        <div class="mobile-back-bar">
            <button type="button" class="mobile-back-btn" aria-label="Kembali">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
            <span class="mobile-back-title">Back</span>
        </div>
    `;

    function kembaliSebelumnya() {
        if (window.history.length > 1 && document.referrer.includes(window.location.host)) {
            window.history.back();
        } else {
            window.location.href = "index.html";
        }
    }

    backWrap.querySelector(".mobile-back-btn").addEventListener("click", kembaliSebelumnya);
    backWrap.querySelector(".mobile-back-title").addEventListener("click", kembaliSebelumnya);

    // Masuk otomatis ke dalam header biru jika ada, agar tidak terpisah di luar
    if (mobileHero) {
        mobileHero.insertBefore(backWrap, mobileHero.firstChild);
    } else {
        const mainContent = document.querySelector(".main-content") || document.body;
        mainContent.insertBefore(backWrap, mainContent.firstChild);
    }
});