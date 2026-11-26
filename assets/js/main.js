document.addEventListener('DOMContentLoaded', () => {
    // Toggle Sidebar
    try {
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('mainContent');
        if(menuToggle && sidebar && mainContent) {
            menuToggle.addEventListener('click', () => {
                sidebar.classList.toggle('collapsed');
                mainContent.classList.toggle('expanded');
            });
        }
    } catch (e) { console.error("Error Sidebar:", e); }

    // =========================================================================
    // CHART DASHBOARD (GURU & SISWA)
    // =========================================================================
    try {
        const canvasKehadiran = document.getElementById('chartKehadiran');
        const canvasKedatangan = document.getElementById('chartKedatangan');
        let chartKehadiranInstance = null;

        if (typeof Chart !== 'undefined') {
            if (canvasKehadiran) {
                chartKehadiranInstance = new Chart(canvasKehadiran, {
                    type: 'bar',
                    data: {
                        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
                        datasets: [{
                            label: 'Persentase Kehadiran (%)',
                            data: [90, 85, 88, 92, 95, 89, 91, 87, 86, 94, 100, 0], 
                            backgroundColor: '#3b82f6', 
                            borderRadius: 6
                        }]
                    },
                    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
                });
            }
            if (canvasKedatangan) {
                new Chart(canvasKedatangan, {
                    type: 'bar',
                    data: {
                        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
                        datasets: [
                            { label: 'Tepat Waktu (Hari)', data: [20, 22, 19, 23, 21, 20, 22, 19, 21, 23, 21, 0], backgroundColor: '#22c55e', borderRadius: 6 },
                            { label: 'Terlambat (Kali)', data: [3, 1, 4, 0, 2, 1, 0, 3, 1, 0, 3, 0], backgroundColor: '#f97316', borderRadius: 6 }
                        ]
                    },
                    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
                });
            }
        }
        const filterKelasChart = document.getElementById('filterKelasChart');
        if (filterKelasChart && chartKehadiranInstance) {
            filterKelasChart.addEventListener('change', function() {
                const selectedClass = this.value;
                let newData = selectedClass === 'X_RPL' ? [90, 85, 88, 92, 95, 89, 91, 87, 86, 94, 100, 0] : [82, 80, 85, 88, 90, 85, 88, 85, 82, 88, 95, 0];
                chartKehadiranInstance.data.datasets[0].data = newData;
                chartKehadiranInstance.update();
            });
        }
    } catch (e) { console.error("Error Chart:", e); }

    // =========================================================================
    // UNIFIED PICKER BULAN & TAHUN (GABUNGAN)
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

            let selectedYear = parseInt(inputTahun.value) || 2026;
            let selectedMonth = parseInt(inputBulan.value) || 10;
            let viewYear = selectedYear;
            let yearRangeStart = Math.floor(selectedYear / 12) * 12; // Contoh: 2016 untuk rentang 2016-2027
            let mode = 'month'; // 'month' atau 'year'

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
                        if (viewYear === selectedYear && idx === selectedMonth) {
                            btn.classList.add('active');
                        }
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            selectedYear = viewYear;
                            selectedMonth = idx;
                            updateDisplayLabel();
                            unifiedDropdown.classList.remove('show');
                            
                            // Memicu pembaruan tabel kalender otomatis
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
                        if (y === selectedYear) {
                            btn.classList.add('active');
                        }
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            viewYear = y;
                            mode = 'month'; // Kembali ke tampilan pemilihan bulan setelah tahun diklik
                            renderPickerView();
                        });
                        pickerGrid.appendChild(btn);
                    }
                }
            }

            // Buka/tutup dropdown
            unifiedBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                mode = 'month';
                viewYear = selectedYear;
                renderPickerView();
                unifiedDropdown.classList.toggle('show');
            });

            // Klik judul tengah untuk beralih antara mode Bulan <-> Tahun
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

            // Tombol panah kiri (<)
            pickerPrev.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'month') {
                    viewYear--;
                } else {
                    yearRangeStart -= 12;
                }
                renderPickerView();
            });

            // Tombol panah kanan (>)
            pickerNext.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'month') {
                    viewYear++;
                } else {
                    yearRangeStart += 12;
                }
                renderPickerView();
            });

            // Tutup dropdown jika klik di luar komponen
            document.addEventListener('click', (e) => {
                if (!unifiedDropdown.contains(e.target) && !unifiedBtn.contains(e.target)) {
                    unifiedDropdown.classList.remove('show');
                }
            });

            updateDisplayLabel();
            renderPickerView();
        }
    } catch (e) { console.error("Error Unified Picker:", e); }

// =========================================================================
    // UNIFIED FULL DATE PICKER (TANGGAL, BULAN, & TAHUN - INPUT ABSEN GURU)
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

            // Parse nilai awal (format YYYY-MM-DD)
            const parts = (inputTanggal.value || '2026-11-14').split('-');
            let selYear = parseInt(parts[0]);
            let selMonth = parseInt(parts[1]) - 1;
            let selDay = parseInt(parts[2]);

            let viewYear = selYear;
            let viewMonth = selMonth;
            let yearRangeStart = 2016 + Math.floor((viewYear - 2016) / 12) * 12;
            let mode = 'date'; // 'date' -> 'month' -> 'year'

            function updateDateLabel() {
                dateLabel.textContent = `${selDay} ${bulanFull[selMonth]} ${selYear}`;
                inputTanggal.value = `${selYear}-${String(selMonth + 1).padStart(2, '0')}-${String(selDay).padStart(2, '0')}`;
            }

            function renderDateView() {
                dateBody.innerHTML = '';

                if (mode === 'date') {
                    dateTitle.textContent = `${bulanFull[viewMonth]} ${viewYear}`;

                    // Header Nama Hari
                    const weekdaysDiv = document.createElement('div');
                    weekdaysDiv.className = 'date-weekdays';
                    const daysHeader = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
                    daysHeader.forEach((h, i) => {
                        const sp = document.createElement('span');
                        sp.textContent = h;
                        if (i === 0 || i === 6) sp.classList.add('weekend');
                        weekdaysDiv.appendChild(sp);
                    });
                    dateBody.appendChild(weekdaysDiv);

                    // Grid Tanggal 1 - 31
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

                        const dayOfWeek = new Date(viewYear, viewMonth, d).getDay();
                        if (dayOfWeek === 0 || dayOfWeek === 6) {
                            btn.classList.add('weekend');
                        }

                        if (viewYear === selYear && viewMonth === selMonth && d === selDay) {
                            btn.classList.add('active');
                        }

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
                        if (viewYear === selYear && idx === selMonth) {
                            btn.classList.add('active');
                        }
                        btn.addEventListener('click', (e) => {
                            e.stopPropagation();
                            viewMonth = idx;
                            mode = 'date';
                            renderDateView();
                        });
                        grid.appendChild(btn);
                    });

                    dateBody.appendChild(grid);

                } else if (mode === 'year') {
                    const yearRangeEnd = yearRangeStart + 11;
                    dateTitle.textContent = `${yearRangeStart}-${yearRangeEnd}`;
                    const grid = document.createElement('div');
                    grid.className = 'unified-grid';

                    for (let y = yearRangeStart; y <= yearRangeEnd; y++) {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.textContent = y;
                        if (y === selYear) {
                            btn.classList.add('active');
                        }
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

            // Buka/tutup dropdown
            dateBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                mode = 'date';
                viewYear = selYear;
                viewMonth = selMonth;
                renderDateView();
                dateDropdown.classList.toggle('show');
            });

            // Klik judul tengah untuk beralih mode: Tanggal -> Bulan -> Tahun -> Tanggal
            dateTitle.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'date') {
                    mode = 'month';
                } else if (mode === 'month') {
                    mode = 'year';
                    yearRangeStart = 2016 + Math.floor((viewYear - 2016) / 12) * 12;
                } else {
                    mode = 'date';
                }
                renderDateView();
            });

            // Tombol panah kiri (<)
            datePrev.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'date') {
                    viewMonth--;
                    if (viewMonth < 0) { viewMonth = 11; viewYear--; }
                } else if (mode === 'month') {
                    viewYear--;
                } else {
                    yearRangeStart -= 12;
                }
                renderDateView();
            });

            // Tombol panah kanan (>)
            dateNext.addEventListener('click', (e) => {
                e.stopPropagation();
                if (mode === 'date') {
                    viewMonth++;
                    if (viewMonth > 11) { viewMonth = 0; viewYear++; }
                } else if (mode === 'month') {
                    viewYear++;
                } else {
                    yearRangeStart += 12;
                }
                renderDateView();
            });

            // Tutup dropdown jika klik di luar komponen
            document.addEventListener('click', (e) => {
                if (!dateDropdown.contains(e.target) && !dateBtn.contains(e.target)) {
                    dateDropdown.classList.remove('show');
                }
            });

            updateDateLabel();
            renderDateView();
        }
    } catch (e) { console.error("Error Unified Date Picker:", e); }

    // =========================================================================
    // SISWA: KALENDER KEDATANGAN
    // =========================================================================
    try {
        const selectBulan = document.getElementById('select-bulan');
        const selectTahun = document.getElementById('select-tahun');
        const tbodyKedatangan = document.getElementById('data-absen');
        if (tbodyKedatangan && selectBulan && selectTahun) {
            function renderSiswaKedatangan() {
                const bulanVal = parseInt(selectBulan.value) || 0;
                const tahunVal = parseInt(selectTahun.value) || new Date().getFullYear();
                const daysInMonth = new Date(tahunVal, bulanVal + 1, 0).getDate();
                const firstDayIndex = new Date(tahunVal, bulanVal, 1).getDay();
                
                tbodyKedatangan.innerHTML = '';
                let tr = document.createElement('tr');
                for (let i = 0; i < firstDayIndex; i++) tr.innerHTML += `<td>-</td>`;
                
                let hariKerjaMingguIni = 0, hadirMingguIni = 0;
                for (let d = 1; d <= daysInMonth; d++) {
                    let currentCol = new Date(tahunVal, bulanVal, d).getDay();
                    let isMerah = (currentCol === 0 || currentCol === 6); 
                    if (!isMerah) { hariKerjaMingguIni++; hadirMingguIni++; }
                    
                    let td = document.createElement('td');
                    if (isMerah) td.classList.add('holiday-cell');
                    td.innerHTML = `<div class="status-data"><span class="date-num ${isMerah ? 'text-danger' : ''}">${d}</span><span class="kode ${isMerah ? 'text-danger' : ''}">${isMerah ? '-' : 'H'}</span>${isMerah ? '' : '<span class="menit">0</span>'}</div>`;
                    tr.appendChild(td);
                    
                    if (currentCol === 6 && d !== daysInMonth) {
                        let persen = hariKerjaMingguIni > 0 ? Math.round((hadirMingguIni / hariKerjaMingguIni) * 100) : 0;
                        tr.innerHTML += `<td style="font-weight: 700; color: #22c55e; vertical-align: middle;">${persen}%</td>`;
                        tbodyKedatangan.appendChild(tr);
                        tr = document.createElement('tr');
                        hariKerjaMingguIni = 0; hadirMingguIni = 0;
                    }
                }
                let lastDayCol = new Date(tahunVal, bulanVal, daysInMonth).getDay();
                if (lastDayCol !== 6) { for (let i = lastDayCol + 1; i <= 6; i++) tr.innerHTML += `<td>-</td>`; }
                
                let persenAkhir = hariKerjaMingguIni > 0 ? Math.round((hadirMingguIni / hariKerjaMingguIni) * 100) : 0;
                tr.innerHTML += `<td style="font-weight: 700; color: #22c55e; vertical-align: middle;">${persenAkhir}%</td>`;
                tbodyKedatangan.appendChild(tr);
            }
            renderSiswaKedatangan();
            selectBulan.addEventListener('change', renderSiswaKedatangan);
            selectTahun.addEventListener('change', renderSiswaKedatangan);
        }
    } catch (e) { console.error("Error Render Siswa Kedatangan:", e); }

    // =========================================================================
    // SISWA: KALENDER MAPEL
    // =========================================================================
    try {
        const selectBulan = document.getElementById('select-bulan');
        const selectTahun = document.getElementById('select-tahun');
        const tbodyMapel = document.getElementById('data-absen-mapel');
        if (tbodyMapel && selectBulan && selectTahun) {
            function renderSiswaMapel() {
                const bulanVal = parseInt(selectBulan.value) || 0;
                const tahunVal = parseInt(selectTahun.value) || new Date().getFullYear();
                const daysInMonth = new Date(tahunVal, bulanVal + 1, 0).getDate();
                const firstDayIndex = new Date(tahunVal, bulanVal, 1).getDay();
                
                const weeks = Math.ceil((firstDayIndex + daysInMonth) / 7);
                let totalHariKerjaSebulan = 0, totalHadirSebulan = 0;
                for (let d = 1; d <= daysInMonth; d++) {
                    let col = new Date(tahunVal, bulanVal, d).getDay();
                    if (col !== 0 && col !== 6) { totalHariKerjaSebulan++; totalHadirSebulan++; }
                }
                let persenMapel = totalHariKerjaSebulan > 0 ? Math.round((totalHadirSebulan / totalHariKerjaSebulan) * 100) : 0;

                tbodyMapel.innerHTML = '';
                let tr = document.createElement('tr');
                for (let i = 0; i < firstDayIndex; i++) tr.innerHTML += `<td>-</td>`;
                
                let isFirstRow = true;
                for (let d = 1; d <= daysInMonth; d++) {
                    let currentCol = new Date(tahunVal, bulanVal, d).getDay();
                    let isMerah = (currentCol === 0 || currentCol === 6); 
                    let td = document.createElement('td');
                    if (isMerah) td.classList.add('holiday-cell');
                    td.innerHTML = `<div class="status-data"><span class="date-num ${isMerah ? 'text-danger' : ''}">${d}</span><span class="kode ${isMerah ? 'text-danger' : ''}">${isMerah ? '-' : 'H'}</span>${isMerah ? '' : '<span class="menit">0</span>'}</div>`;
                    tr.appendChild(td);
                    
                    if (currentCol === 6 && d !== daysInMonth) {
                        if (isFirstRow) { tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 700; color: #22c55e; font-size: 16px; vertical-align: middle;">${persenMapel}%</td>`; isFirstRow = false; }
                        tbodyMapel.appendChild(tr);
                        tr = document.createElement('tr');
                    }
                }
                let lastDayCol = new Date(tahunVal, bulanVal, daysInMonth).getDay();
                if (lastDayCol !== 6) { for (let i = lastDayCol + 1; i <= 6; i++) tr.innerHTML += `<td>-</td>`; }
                if (isFirstRow) { tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 700; color: #22c55e; font-size: 16px; vertical-align: middle;">${persenMapel}%</td>`; }
                tbodyMapel.appendChild(tr);
            }
            renderSiswaMapel();
            selectBulan.addEventListener('change', renderSiswaMapel);
            selectTahun.addEventListener('change', renderSiswaMapel);
        }
    } catch (e) { console.error("Error Render Siswa Mapel:", e); }

    // =========================================================================
    // DATA DUMMY SISWA UNTUK REKAP KELAS (GURU)
    // =========================================================================
    const daftarSiswa = [
        { nis: '47125010', nama: 'AIDH AL QARNI' },
        { nis: '47125011', nama: 'SALZA BILA PUTRI' },
        { nis: '47125013', nama: 'AHMAT GORIF' },
        { nis: '47125045', nama: 'AFNI OLIVIA' },
        { nis: '47125046', nama: 'ANDI REZKIAWAN' },
        { nis: '47125047', nama: 'ELYUDA EZRA' },
        { nis: '47125044', nama: 'RISDAYANTI' }
    ];

    // =========================================================================
    // GURU: REKAP ABSEN KEDATANGAN (BERDASARKAN TANGGAL 1-31)
    // =========================================================================
    try {
        const selectBulan = document.getElementById('select-bulan');
        const selectTahun = document.getElementById('select-tahun');
        const theadRekapKedatangan = document.getElementById('head-rekap-kedatangan');
        const tbodyRekapKedatangan = document.getElementById('data-rekap-kedatangan');
        
        if (theadRekapKedatangan && tbodyRekapKedatangan && selectBulan && selectTahun) {
            function renderGuruKedatangan() {
                const bulanVal = parseInt(selectBulan.value) || 0;
                const tahunVal = parseInt(selectTahun.value) || new Date().getFullYear();
                const daysInMonth = new Date(tahunVal, bulanVal + 1, 0).getDate();
                
                // 1. Render Header (Tabel Ke Samping)
                let theadHTML = `
                    <tr>
                        <th rowspan="2" style="width: 40px;">No</th>
                        <th rowspan="2" style="width: 100px;">NPM / NIS</th>
                        <th rowspan="2" style="min-width: 180px; text-align: left;">Nama Siswa</th>
                        <th colspan="${daysInMonth}">Tanggal</th>
                        <th rowspan="2" style="width: 80px;">%</th>
                    </tr><tr>`;
                for(let i = 1; i <= daysInMonth; i++) {
                    theadHTML += `<th style="width: 35px; font-size: 13px;">${i}</th>`;
                }
                theadHTML += `</tr>`;
                theadRekapKedatangan.innerHTML = theadHTML;

                // 2. Render Body (Daftar Siswa Ke Bawah)
                tbodyRekapKedatangan.innerHTML = '';
                daftarSiswa.forEach((siswa, index) => {
                    let tr = document.createElement('tr');
                    let rowHTML = `
                        <td>${index + 1}</td>
                        <td>${siswa.nis}</td>
                        <td style="text-align: left; font-weight: 500;">${siswa.nama}</td>
                    `;
                    
                    let hadir = 0; let hariKerja = 0;
                    for (let d = 1; d <= daysInMonth; d++) {
                        let isWeekend = (new Date(tahunVal, bulanVal, d).getDay() === 0 || new Date(tahunVal, bulanVal, d).getDay() === 6);
                        
                        // Simulasi satu anak (Afni) sakit di tanggal 4
                        let status = 'H';
                        let colorStyle = 'font-weight: 600; color: #1f2937;';
                        if (siswa.nama === 'AFNI OLIVIA' && d === 4) {
                            status = 'S'; colorStyle = 'font-weight: bold; color: #f59e0b;';
                        }
                        
                        if (isWeekend) {
                            rowHTML += `<td style="background-color: #fef2f2; color: #ef4444; font-weight: bold;">-</td>`;
                        } else {
                            hariKerja++;
                            if(status === 'H') hadir++;
                            rowHTML += `<td><span style="${colorStyle}">${status}</span></td>`;
                        }
                    }
                    
                    let persen = hariKerja > 0 ? Math.round((hadir / hariKerja) * 100) : 0;
                    rowHTML += `<td style="font-weight: bold; color: #22c55e;">${persen}%</td>`;
                    
                    tr.innerHTML = rowHTML;
                    tbodyRekapKedatangan.appendChild(tr);
                });
            }
            renderGuruKedatangan();
            selectBulan.addEventListener('change', renderGuruKedatangan);
            selectTahun.addEventListener('change', renderGuruKedatangan);
        }
    } catch (e) { console.error("Error Render Guru Kedatangan:", e); }

    // =========================================================================
    // GURU: REKAP ABSEN MAPEL (BERDASARKAN PERTEMUAN 1-16)
    // =========================================================================
    try {
        const theadRekapMapel = document.getElementById('head-rekap-mapel');
        const tbodyRekapMapel = document.getElementById('data-rekap-mapel');
        
        if (theadRekapMapel && tbodyRekapMapel) {
            function renderGuruMapel() {
                const totalPertemuan = 16; // Mapel biasanya fix 16 pertemuan
                
                // 1. Render Header
                let theadHTML = `
                    <tr>
                        <th rowspan="2" style="width: 40px;">No</th>
                        <th rowspan="2" style="width: 100px;">NPM / NIS</th>
                        <th rowspan="2" style="min-width: 180px; text-align: left;">Nama Siswa</th>
                        <th colspan="${totalPertemuan}">Pertemuan (Minggu)</th>
                        <th rowspan="2" style="width: 80px;">%</th>
                    </tr><tr>`;
                for(let i = 1; i <= totalPertemuan; i++) {
                    theadHTML += `<th style="width: 35px; font-size: 13px;">${i}</th>`;
                }
                theadHTML += `</tr>`;
                theadRekapMapel.innerHTML = theadHTML;

                // 2. Render Body
                tbodyRekapMapel.innerHTML = '';
                daftarSiswa.forEach((siswa, index) => {
                    let tr = document.createElement('tr');
                    let rowHTML = `
                        <td>${index + 1}</td>
                        <td>${siswa.nis}</td>
                        <td style="text-align: left; font-weight: 500;">${siswa.nama}</td>
                    `;
                    
                    let hadir = 0;
                    for (let p = 1; p <= totalPertemuan; p++) {
                        let status = 'H';
                        let colorStyle = 'font-weight: 600; color: #1f2937;';
                        if (siswa.nama === 'AFNI OLIVIA' && p === 4) {
                            status = 'S'; colorStyle = 'font-weight: bold; color: #f59e0b;';
                        }
                        
                        if(status === 'H') hadir++;
                        rowHTML += `<td><span style="${colorStyle}">${status}</span></td>`;
                    }
                    
                    let persen = Math.round((hadir / totalPertemuan) * 100);
                    rowHTML += `<td style="font-weight: bold; color: #22c55e;">${persen}%</td>`;
                    
                    tr.innerHTML = rowHTML;
                    tbodyRekapMapel.appendChild(tr);
                });
            }
            renderGuruMapel();
            // Karena mapel by pertemuan (bukan by kalender), dropdown bulan/tahun tidak terlalu mempengaruhi tabelnya,
            // Namun tetap bisa dihubungkan ke event listener jika Anda ingin menambahkan request ke database di masa depan.
        }
    } catch (e) { console.error("Error Render Guru Mapel:", e); }

    // =========================================================================
    // ADMIN PANEL (DASHBOARD, DATA GURU, DATA SISWA - FRONTEND STATE)
    // =========================================================================
    try {
        if (document.body.classList.contains('admin-page')) {
            const STORAGE_KEY = 'siabsen_admin_frontend_v1';

            // -----------------------------------------------------------------
            // DATA SEKOLAH (Jurusan, Kelas, Mata Pelajaran) - diisi manual di data_sekolah.html
            // Pemetaan ke database (db_siabsen):
            //   jurusan -> kolom `kelas.jurusan` (varchar)      kelas -> tabel `kelas`
            //   mapel   -> tabel `mata_pelajaran`
            // -----------------------------------------------------------------
            const SEKOLAH_KEY = 'siabsen_sekolah_v1';
            const TAHUN_AJARAN_DEFAULT = '2025/2026';

            const DEFAULT_SEKOLAH = {
                jurusan: [
                    { id: 'jur-1', nama: 'Teknik Komputer & Jaringan' },
                    { id: 'jur-2', nama: 'Asisten Keperawatan' },
                    { id: 'jur-3', nama: 'Teknik Otomotif (TSM & TKR)' },
                    { id: 'jur-4', nama: 'Tata Boga / Kuliner' }
                ],
                kelas: [
                    { id: 'kls-1', nama: 'X TKJ 1', tingkat: 'X', jurusan: 'Teknik Komputer & Jaringan', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-2', nama: 'XI TKJ 1', tingkat: 'XI', jurusan: 'Teknik Komputer & Jaringan', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-3', nama: 'XII TKJ 1', tingkat: 'XII', jurusan: 'Teknik Komputer & Jaringan', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-4', nama: 'X Asisten Keperawatan', tingkat: 'X', jurusan: 'Asisten Keperawatan', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-5', nama: 'XI Asisten Keperawatan', tingkat: 'XI', jurusan: 'Asisten Keperawatan', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-6', nama: 'X Teknik Otomotif', tingkat: 'X', jurusan: 'Teknik Otomotif (TSM & TKR)', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-7', nama: 'XI Teknik Otomotif', tingkat: 'XI', jurusan: 'Teknik Otomotif (TSM & TKR)', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-8', nama: 'X Tata Boga', tingkat: 'X', jurusan: 'Tata Boga / Kuliner', tahun: TAHUN_AJARAN_DEFAULT },
                    { id: 'kls-9', nama: 'XI Tata Boga', tingkat: 'XI', jurusan: 'Tata Boga / Kuliner', tahun: TAHUN_AJARAN_DEFAULT }
                ],
                mapel: [
                    { id: 'mpl-1', kode: 'PRG-01', nama: 'Pemrograman Dasar' },
                    { id: 'mpl-2', kode: 'STD-01', nama: 'Struktur Data' },
                    { id: 'mpl-3', kode: 'ASJ-01', nama: 'Administrasi Sistem Jaringan' },
                    { id: 'mpl-4', kode: 'KJR-01', nama: 'Keamanan Jaringan' },
                    { id: 'mpl-5', kode: 'IKD-01', nama: 'Ilmu Keperawatan Dasar' },
                    { id: 'mpl-6', kode: 'AFS-01', nama: 'Anatomi Fisiologi' },
                    { id: 'mpl-7', kode: 'MSN-01', nama: 'Pemeliharaan Mesin Kendaraan' },
                    { id: 'mpl-8', kode: 'KLO-01', nama: 'Kelistrikan Otomotif' },
                    { id: 'mpl-9', kode: 'KON-01', nama: 'Pengolahan Makanan Kontinental' },
                    { id: 'mpl-10', kode: 'PBK-01', nama: 'Pastry & Bakery' },
                    { id: 'mpl-11', kode: 'MTK-01', nama: 'Matematika' },
                    { id: 'mpl-12', kode: 'BIN-01', nama: 'Bahasa Indonesia' },
                    { id: 'mpl-13', kode: 'BIG-01', nama: 'Bahasa Inggris' }
                ]
            };

            function loadSekolahState() {
                try {
                    const raw = localStorage.getItem(SEKOLAH_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (Array.isArray(parsed.jurusan) && Array.isArray(parsed.kelas) && Array.isArray(parsed.mapel)) return parsed;
                    }
                } catch (err) {
                    console.warn('Gagal membaca localStorage sekolah:', err);
                }
                return JSON.parse(JSON.stringify(DEFAULT_SEKOLAH));
            }

            function saveSekolahState() {
                try {
                    localStorage.setItem(SEKOLAH_KEY, JSON.stringify(sekolahState));
                } catch (err) {
                    console.warn('Gagal menyimpan localStorage sekolah:', err);
                }
            }

            let sekolahState = loadSekolahState();
            // Daftar turunan yang dipakai dropdown Data Guru & Data Siswa
            let DAFTAR_KELAS = [];
            let DAFTAR_MAPEL = [];
            function refreshSekolahLists() {
                DAFTAR_KELAS = sekolahState.kelas.map(k => ({ nama: k.nama, jurusan: k.jurusan }));
                DAFTAR_MAPEL = sekolahState.mapel.map(m => m.nama);
            }
            refreshSekolahLists();

            const ROLE_META = {
                guru_walas: { badgeClass: 'badge-role-walas' },
                guru_bk: { badgeClass: 'badge-role-bk' },
                guru_mapel: { badgeClass: 'badge-role-mapel' },
                guru_walas_mapel_BK: { badgeClass: 'badge-role-combo' }
            };

            const DEFAULT_STATE = {
                users: [
                    {
                        id: 'usr-guru-1',
                        type: 'guru',
                        code: '198605142010011004',
                        name: 'Rahmat Hidayat, S.Kom',
                        gender: 'L',
                        role: 'guru_walas',
                        walasKelas: 'XI TKJ 1',
                        assignments: [
                            { kelas: 'XI TKJ 1', mapel: 'Administrasi Sistem Jaringan' },
                            { kelas: 'XII TKJ 1', mapel: 'Keamanan Jaringan' }
                        ]
                    },
                    {
                        id: 'usr-guru-2',
                        type: 'guru',
                        code: '199003212016042001',
                        name: 'Nurul Hikmah, S.Pd',
                        gender: 'P',
                        role: 'guru_bk',
                        walasKelas: '',
                        assignments: []
                    },
                    {
                        id: 'usr-guru-3',
                        type: 'guru',
                        code: '199211082019031007',
                        name: 'Andi Pratama, S.T',
                        gender: 'L',
                        role: 'guru_mapel',
                        walasKelas: '',
                        assignments: [
                            { kelas: 'X Teknik Otomotif', mapel: 'Pemeliharaan Mesin Kendaraan' },
                            { kelas: 'XI Teknik Otomotif', mapel: 'Kelistrikan Otomotif' }
                        ]
                    },
                    {
                        id: 'usr-guru-4',
                        type: 'guru',
                        code: '198807192014022003',
                        name: 'Siti Aisyah, S.Kep',
                        gender: 'P',
                        role: 'guru_walas',
                        walasKelas: 'X Asisten Keperawatan',
                        assignments: [
                            { kelas: 'X Asisten Keperawatan', mapel: 'Ilmu Keperawatan Dasar' },
                            { kelas: 'XI Asisten Keperawatan', mapel: 'Anatomi Fisiologi' }
                        ]
                    },
                    {
                        id: 'usr-guru-5',
                        type: 'guru',
                        code: '199401152020122005',
                        name: 'Dewi Lestari, S.Pd',
                        gender: 'P',
                        role: 'guru_mapel',
                        walasKelas: '',
                        assignments: [
                            { kelas: 'X TKJ 1', mapel: 'Matematika' },
                            { kelas: 'X Tata Boga', mapel: 'Matematika' }
                        ]
                    },
                    {
                        id: 'usr-siswa-1',
                        type: 'siswa',
                        code: '24001',
                        name: 'Aidh Al Qarni',
                        gender: 'L',
                        kelas: 'XI TKJ 1',
                        jurusan: 'Teknik Komputer & Jaringan',
                        role: 'siswa',
                        walasKelas: '',
                        assignments: []
                    },
                    {
                        id: 'usr-siswa-2',
                        type: 'siswa',
                        code: '24002',
                        name: 'Nadia Putri Ramadhani',
                        gender: 'P',
                        kelas: 'X Asisten Keperawatan',
                        jurusan: 'Asisten Keperawatan',
                        role: 'siswa',
                        walasKelas: '',
                        assignments: []
                    },
                    {
                        id: 'usr-siswa-3',
                        type: 'siswa',
                        code: '24003',
                        name: 'Fajar Maulana',
                        gender: 'L',
                        kelas: 'X Teknik Otomotif',
                        jurusan: 'Teknik Otomotif (TSM & TKR)',
                        role: 'siswa',
                        walasKelas: '',
                        assignments: []
                    },
                    {
                        id: 'usr-siswa-4',
                        type: 'siswa',
                        code: '24004',
                        name: 'Salsabila Az-Zahra',
                        gender: 'P',
                        kelas: 'XI Tata Boga',
                        jurusan: 'Tata Boga / Kuliner',
                        role: 'siswa',
                        walasKelas: '',
                        assignments: []
                    },
                    {
                        id: 'usr-siswa-5',
                        type: 'siswa',
                        code: '24005',
                        name: 'Muh. Rifqi Saputra',
                        gender: 'L',
                        kelas: 'XI TKJ 1',
                        jurusan: 'Teknik Komputer & Jaringan',
                        role: 'siswa',
                        walasKelas: '',
                        assignments: []
                    }
                ]
            };

            function loadAdminState() {
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    if (raw) {
                        const parsed = JSON.parse(raw);
                        if (Array.isArray(parsed.users)) return parsed;
                    }
                } catch (err) {
                    console.warn('Gagal membaca localStorage admin:', err);
                }
                return JSON.parse(JSON.stringify(DEFAULT_STATE));
            }

            function saveAdminState() {
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(adminState));
                } catch (err) {
                    console.warn('Gagal menyimpan localStorage admin:', err);
                }
            }

            let adminState = loadAdminState();
            let tempGuruAssignments = [];
            let pendingDeleteId = null;
            let chartAdminInstance = null;

            function escapeHtml(value) {
                return String(value ?? '')
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            function getJurusanByKelas(namaKelas) {
                const found = DAFTAR_KELAS.find(k => k.nama === namaKelas);
                return found ? found.jurusan : 'Umum';
            }

            function isTeacherRole(role) {
                return ['guru_walas', 'guru_bk', 'guru_mapel', 'guru_walas_mapel_BK'].includes(role);
            }

            // Role guru memakai checkbox (bisa lebih dari satu).
            // Field `roles` = daftar centang, field `role` = ringkasan untuk dashboard/chart.
            const GURU_ROLE_KEYS = ['guru_walas', 'guru_bk', 'guru_mapel'];
            const GURU_ROLE_LABELS = { guru_walas: 'Wali Kelas', guru_bk: 'BK', guru_mapel: 'Mata Pelajaran' };

            function roleToRoles(role) {
                if (role === 'guru_walas_mapel_BK') return [...GURU_ROLE_KEYS];
                return GURU_ROLE_KEYS.includes(role) ? [role] : [];
            }

            function getGuruRoles(guru) {
                if (Array.isArray(guru.roles) && guru.roles.length) {
                    return GURU_ROLE_KEYS.filter(r => guru.roles.includes(r));
                }
                return roleToRoles(guru.role);
            }

            function deriveRole(roles) {
                const hasWalas = roles.includes('guru_walas');
                const hasBk = roles.includes('guru_bk');
                const hasMapel = roles.includes('guru_mapel');
                if (hasBk && (hasWalas || hasMapel)) return 'guru_walas_mapel_BK';
                if (hasWalas) return 'guru_walas';
                if (hasBk) return 'guru_bk';
                if (hasMapel) return 'guru_mapel';
                return '';
            }

            function showToast(message, isError = false) {
                const container = document.getElementById('toastContainer');
                if (!container) return;
                const toast = document.createElement('div');
                toast.className = `toast${isError ? ' error' : ''}`;
                toast.innerHTML = `
                    <i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i>
                    <span>${escapeHtml(message)}</span>
                `;
                container.appendChild(toast);
                setTimeout(() => toast.remove(), 3000);
            }

            function openModal(id) {
                document.getElementById(id)?.classList.add('show');
            }

            function closeModal(id) {
                document.getElementById(id)?.classList.remove('show');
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
                refreshSekolahLists();
                ['guruWalasKelas', 'assignKelasSelect', 'siswaKelas'].forEach(id => {
                    const el = document.getElementById(id);
                    if (!el) return;
                    el.innerHTML = DAFTAR_KELAS.length
                        ? DAFTAR_KELAS.map(k =>
                            `<option value="${escapeHtml(k.nama)}">${escapeHtml(k.nama)} (${escapeHtml(k.jurusan)})</option>`
                        ).join('')
                        : '<option value="">— Belum ada kelas (isi di Data Sekolah) —</option>';
                });

                const siswaFilter = document.getElementById('siswaKelasFilter');
                if (siswaFilter) {
                    siswaFilter.innerHTML = '<option value="all">Semua Kelas</option>' +
                        DAFTAR_KELAS.map(k => `<option value="${escapeHtml(k.nama)}">${escapeHtml(k.nama)}</option>`).join('');
                }

                const mapelEl = document.getElementById('assignMapelSelect');
                if (mapelEl) {
                    mapelEl.innerHTML = DAFTAR_MAPEL.length
                        ? DAFTAR_MAPEL.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')
                        : '<option value="">— Belum ada mapel (isi di Data Sekolah) —</option>';
                }
            }

            // =================================================================
            // DASHBOARD ADMIN
            // =================================================================
            function renderAdminChart() {
                const canvas = document.getElementById('chartAdmin');
                const modeSelect = document.getElementById('filterChartMode');
                if (!canvas || typeof Chart === 'undefined') return;

                const mode = modeSelect ? modeSelect.value : 'role';
                const users = adminState.users;

                let labels = [];
                let dataValues = [];
                let datasetLabel = '';

                if (mode === 'role') {
                    labels = ['guru_walas', 'guru_bk', 'guru_mapel', 'Kombinasi', 'siswa'];
                    dataValues = [
                        users.filter(u => u.role === 'guru_walas').length,
                        users.filter(u => u.role === 'guru_bk').length,
                        users.filter(u => u.role === 'guru_mapel').length,
                        users.filter(u => u.role === 'guru_walas_mapel_BK').length,
                        users.filter(u => u.type === 'siswa').length
                    ];
                    datasetLabel = 'Jumlah Akun';
                } else {
                    const jurusanList = sekolahState.jurusan.map(j => j.nama);
                    labels = jurusanList;
                    dataValues = jurusanList.map(j => users.filter(u => u.type === 'siswa' && u.jurusan === j).length);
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

                const users = adminState.users;
                const gurus = users.filter(u => u.type === 'guru' || isTeacherRole(u.role));
                const siswas = users.filter(u => u.type === 'siswa');

                statWalas.textContent = users.filter(u => u.role === 'guru_walas').length;
                document.getElementById('statBk').textContent = users.filter(u => u.role === 'guru_bk').length;
                document.getElementById('statMapel').textContent = users.filter(u => u.role === 'guru_mapel').length;
                document.getElementById('statTotalGuru').textContent = gurus.length;
                document.getElementById('statTotalSiswa').textContent = siswas.length;
                renderAdminChart();
            }

            document.getElementById('filterChartMode')?.addEventListener('change', renderAdminChart);

            // =================================================================
            // HALAMAN DATA GURU (TERMASUK ATUR ROLE GURU)
            // =================================================================
            function renderGuruTable() {
                const tbody = document.getElementById('guruTableBody');
                if (!tbody) return;

                const keyword = (document.getElementById('guruSearchInput')?.value || '').trim().toLowerCase();
                const roleFilter = document.getElementById('guruRoleFilter')?.value || 'all';

                const gurus = adminState.users.filter(u => u.type === 'guru' || isTeacherRole(u.role));
                const filtered = gurus.filter(g => {
                    const matchText = !keyword || g.name.toLowerCase().includes(keyword) || (g.code || '').toLowerCase().includes(keyword);
                    const matchRole = roleFilter === 'all' || getGuruRoles(g).includes(roleFilter);
                    return matchText && matchRole;
                });

                if (!filtered.length) {
                    tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Belum ada data guru yang sesuai.</td></tr>';
                    return;
                }

                tbody.innerHTML = filtered.map(guru => {
                    const roles = getGuruRoles(guru);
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

                    return `
                        <tr>
                            <td>${guru.code ? `<code>${escapeHtml(guru.code)}</code>` : '-'}</td>
                            <td style="font-weight: 500;">${escapeHtml(guru.name)}</td>
                            <td>${escapeHtml(guru.gender || '-')}</td>
                            <td>${roleBadgesHtml}</td>
                            <td>${waliText}</td>
                            <td>${mapelHtml}</td>
                            <td>
                                <div class="action-btns">
                                    <button type="button" class="btn-action edit" data-action="edit-guru" data-id="${escapeHtml(guru.id)}" title="Edit Data & Role Guru"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="btn-action delete" data-action="delete-user" data-id="${escapeHtml(guru.id)}" title="Hapus Guru"><i class="fa-solid fa-trash"></i></button>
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
                    container.innerHTML = '<span style="font-size:12px;color:var(--text-muted);">Belum ada kelas & mapel ditambahkan.</span>';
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

            function openGuruModal(guruId = null) {
                const form = document.getElementById('guruForm');
                if (!form) return;
                form.reset();
                if (guruId) {
                    const guru = adminState.users.find(u => u.id === guruId);
                    if (!guru) return;
                    const roles = getGuruRoles(guru);
                    document.getElementById('guruModalTitle').textContent = 'Edit Data & Role Guru';
                    document.getElementById('guruId').value = guru.id;
                    document.getElementById('guruNip').value = guru.code;
                    document.getElementById('guruNama').value = guru.name;
                    document.getElementById('guruGender').value = guru.gender || 'L';
                    setModalRoles(roles.length ? roles : ['guru_mapel']);
                    document.getElementById('guruWalasKelas').value = guru.walasKelas || DAFTAR_KELAS[0]?.nama || '';
                    tempGuruAssignments = JSON.parse(JSON.stringify(guru.assignments || []));
                } else {
                    document.getElementById('guruModalTitle').textContent = 'Tambah Guru Baru';
                    document.getElementById('guruId').value = '';
                    setModalRoles(['guru_walas']);
                    document.getElementById('guruGender').value = 'L';
                    document.getElementById('guruWalasKelas').value = DAFTAR_KELAS[0]?.nama || '';
                    tempGuruAssignments = [];
                }
                syncGuruModalRoleUI();
                openModal('guruModal');
            }

            document.getElementById('guruRoleCheckboxes')?.addEventListener('change', syncGuruModalRoleUI);
            document.getElementById('guruWalasKelas')?.addEventListener('change', syncGuruModalRoleUI);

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

            document.getElementById('guruForm')?.addEventListener('submit', e => {
                e.preventDefault();
                const id = document.getElementById('guruId').value;
                const code = document.getElementById('guruNip').value.trim();
                const name = document.getElementById('guruNama').value.trim();
                const gender = document.getElementById('guruGender').value;
                const roles = getModalRoles();

                if (!roles.length) {
                    showToast('Pilih minimal 1 role untuk guru ini.', true);
                    return;
                }

                const hasWalas = roles.includes('guru_walas');
                const hasMapel = roles.includes('guru_mapel');
                const role = deriveRole(roles);
                const walasKelas = hasWalas ? document.getElementById('guruWalasKelas').value : '';
                const assignments = (hasWalas || hasMapel) ? JSON.parse(JSON.stringify(tempGuruAssignments)) : [];

                if (hasWalas && !walasKelas) {
                    showToast('Pilih kelas wali. Isi dulu kelas di menu Data Sekolah.', true);
                    return;
                }

                if (hasMapel && assignments.length === 0) {
                    showToast('Mata Pelajaran wajib memiliki minimal 1 kelas & mapel.', true);
                    return;
                }

                if (code && adminState.users.some(u => u.type === 'guru' && u.id !== id && u.code === code)) {
                    showToast(`NIP "${code}" sudah dipakai guru lain.`, true);
                    return;
                }

                if (id) {
                    const idx = adminState.users.findIndex(u => u.id === id);
                    if (idx !== -1) {
                        adminState.users[idx] = { ...adminState.users[idx], type: 'guru', code, name, gender, role, roles, walasKelas, assignments };
                        showToast(`Data guru "${name}" berhasil diperbarui.`);
                    }
                } else {
                    adminState.users.unshift({
                        id: `usr-guru-${Date.now()}`,
                        type: 'guru',
                        code,
                        name,
                        gender,
                        role,
                        roles,
                        walasKelas,
                        assignments
                    });
                    showToast(`Guru "${name}" berhasil ditambahkan.`);
                }
                saveAdminState();
                renderGuruTable();
                closeModal('guruModal');
            });

            // =================================================================
            // HALAMAN DATA SISWA
            // =================================================================
            function renderSiswaTable() {
                const tbody = document.getElementById('siswaTableBody');
                if (!tbody) return;

                const keyword = (document.getElementById('siswaSearchInput')?.value || '').trim().toLowerCase();
                const kelasFilter = document.getElementById('siswaKelasFilter')?.value || 'all';

                const siswas = adminState.users.filter(u => u.type === 'siswa');
                const filtered = siswas.filter(s => {
                    const matchText = !keyword || s.name.toLowerCase().includes(keyword) || (s.code || '').toLowerCase().includes(keyword);
                    const matchKelas = kelasFilter === 'all' || s.kelas === kelasFilter;
                    return matchText && matchKelas;
                });

                if (!filtered.length) {
                    tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Belum ada data siswa yang sesuai.</td></tr>';
                    return;
                }

                tbody.innerHTML = filtered.map(siswa => {
                    return `
                        <tr>
                            <td><code>${escapeHtml(siswa.code)}</code></td>
                            <td style="font-weight: 500;">${escapeHtml(siswa.name)}</td>
                            <td>${escapeHtml(siswa.gender || '-')}</td>
                            <td><span class="chip">${escapeHtml(siswa.kelas || '-')}</span></td>
                            <td>${escapeHtml(siswa.jurusan || '-')}</td>
                            <td>
                                <div class="action-btns">
                                    <button type="button" class="btn-action edit" data-action="edit-siswa" data-id="${escapeHtml(siswa.id)}" title="Edit Siswa"><i class="fa-solid fa-pen"></i></button>
                                    <button type="button" class="btn-action delete" data-action="delete-user" data-id="${escapeHtml(siswa.id)}" title="Hapus Siswa"><i class="fa-solid fa-trash"></i></button>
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

            function openSiswaModal(siswaId = null) {
                const form = document.getElementById('siswaForm');
                if (!form) return;
                form.reset();
                if (siswaId) {
                    const siswa = adminState.users.find(u => u.id === siswaId);
                    if (!siswa) return;
                    document.getElementById('siswaModalTitle').textContent = 'Edit Data Siswa';
                    document.getElementById('siswaId').value = siswa.id;
                    document.getElementById('siswaNis').value = siswa.code;
                    document.getElementById('siswaNama').value = siswa.name;
                    document.getElementById('siswaGender').value = siswa.gender || 'L';
                    document.getElementById('siswaKelas').value = siswa.kelas || DAFTAR_KELAS[0]?.nama || '';
                } else {
                    document.getElementById('siswaModalTitle').textContent = 'Tambah Siswa Baru';
                    document.getElementById('siswaId').value = '';
                    document.getElementById('siswaKelas').value = DAFTAR_KELAS[0]?.nama || '';
                    if (!DAFTAR_KELAS.length) showToast('Belum ada data kelas. Isi dulu di menu Data Sekolah.', true);
                }
                syncSiswaJurusan();
                openModal('siswaModal');
            }

            document.getElementById('siswaKelas')?.addEventListener('change', syncSiswaJurusan);

            document.getElementById('siswaForm')?.addEventListener('submit', e => {
                e.preventDefault();
                const id = document.getElementById('siswaId').value;
                const code = document.getElementById('siswaNis').value.trim();
                const name = document.getElementById('siswaNama').value.trim();
                const gender = document.getElementById('siswaGender').value;
                const kelas = document.getElementById('siswaKelas').value;
                const jurusan = getJurusanByKelas(kelas);

                if (!kelas) {
                    showToast('Kelas wajib dipilih. Isi dulu kelas di menu Data Sekolah.', true);
                    return;
                }
                if (adminState.users.some(u => u.type === 'siswa' && u.id !== id && u.code === code)) {
                    showToast(`NIS "${code}" sudah dipakai siswa lain.`, true);
                    return;
                }

                if (id) {
                    const idx = adminState.users.findIndex(u => u.id === id);
                    if (idx !== -1) {
                        adminState.users[idx] = { ...adminState.users[idx], type: 'siswa', code, name, gender, kelas, jurusan };
                        showToast(`Data siswa "${name}" berhasil diperbarui.`);
                    }
                } else {
                    adminState.users.unshift({
                        id: `usr-siswa-${Date.now()}`,
                        type: 'siswa',
                        code,
                        name,
                        gender,
                        kelas,
                        jurusan,
                        role: 'siswa',
                        walasKelas: '',
                        assignments: []
                    });
                    showToast(`Siswa "${name}" berhasil ditambahkan.`);
                }
                saveAdminState();
                renderSiswaTable();
                closeModal('siswaModal');
            });

            // =================================================================
            // HALAMAN DATA SEKOLAH (JURUSAN, KELAS, MATA PELAJARAN)
            // =================================================================
            let pendingSekolahDelete = null; // { type: 'jurusan'|'kelas'|'mapel', id }

            const norm = v => String(v ?? '').trim().toLowerCase();

            function countUsage(type, item) {
                const users = adminState.users;
                if (type === 'jurusan') {
                    return sekolahState.kelas.filter(k => k.jurusan === item.nama).length;
                }
                if (type === 'kelas') {
                    return users.filter(u =>
                        (u.type === 'siswa' && u.kelas === item.nama) ||
                        (u.type === 'guru' && u.walasKelas === item.nama) ||
                        (u.assignments || []).some(a => a.kelas === item.nama)
                    ).length;
                }
                return users.filter(u => (u.assignments || []).some(a => a.mapel === item.nama)).length;
            }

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
                                <button type="button" class="btn-action edit" data-sekolah-action="edit" data-type="jurusan" data-id="${escapeHtml(j.id)}" title="Edit Jurusan"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" class="btn-action delete" data-sekolah-action="delete" data-type="jurusan" data-id="${escapeHtml(j.id)}" title="Hapus Jurusan"><i class="fa-solid fa-trash"></i></button>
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
                    tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">Belum ada data kelas yang sesuai.</td></tr>';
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
                                <button type="button" class="btn-action edit" data-sekolah-action="edit" data-type="kelas" data-id="${escapeHtml(k.id)}" title="Edit Kelas"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" class="btn-action delete" data-sekolah-action="delete" data-type="kelas" data-id="${escapeHtml(k.id)}" title="Hapus Kelas"><i class="fa-solid fa-trash"></i></button>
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
                    tbody.innerHTML = '<tr><td colspan="4" class="empty-cell">Belum ada data mata pelajaran yang sesuai.</td></tr>';
                    return;
                }
                tbody.innerHTML = list.map((m, i) => `
                    <tr>
                        <td>${i + 1}</td>
                        <td>${m.kode ? `<code>${escapeHtml(m.kode)}</code>` : '-'}</td>
                        <td style="font-weight: 500;">${escapeHtml(m.nama)}</td>
                        <td>
                            <div class="action-btns">
                                <button type="button" class="btn-action edit" data-sekolah-action="edit" data-type="mapel" data-id="${escapeHtml(m.id)}" title="Edit Mapel"><i class="fa-solid fa-pen"></i></button>
                                <button type="button" class="btn-action delete" data-sekolah-action="delete" data-type="mapel" data-id="${escapeHtml(m.id)}" title="Hapus Mapel"><i class="fa-solid fa-trash"></i></button>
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

                // ---------- Buka modal tambah / edit ----------
                function openJurusanModal(id = null) {
                    document.getElementById('jurusanForm').reset();
                    const item = id ? sekolahState.jurusan.find(j => j.id === id) : null;
                    document.getElementById('jurusanModalTitle').textContent = item ? 'Edit Jurusan' : 'Tambah Jurusan';
                    document.getElementById('jurusanId').value = item ? item.id : '';
                    document.getElementById('jurusanNama').value = item ? item.nama : '';
                    openModal('jurusanModal');
                }

                function openKelasModal(id = null) {
                    document.getElementById('kelasForm').reset();
                    fillKelasFormSelects();
                    const item = id ? sekolahState.kelas.find(k => k.id === id) : null;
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
                    const item = id ? sekolahState.mapel.find(m => m.id === id) : null;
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

                // ---------- Simpan: Jurusan ----------
                document.getElementById('jurusanForm')?.addEventListener('submit', e => {
                    e.preventDefault();
                    const id = document.getElementById('jurusanId').value;
                    const nama = document.getElementById('jurusanNama').value.trim();
                    if (!nama) return;
                    if (sekolahState.jurusan.some(j => j.id !== id && norm(j.nama) === norm(nama))) {
                        showToast(`Jurusan "${nama}" sudah ada.`, true);
                        return;
                    }
                    if (id) {
                        const item = sekolahState.jurusan.find(j => j.id === id);
                        const lama = item.nama;
                        item.nama = nama;
                        // Cascade nama baru ke kelas & siswa
                        sekolahState.kelas.forEach(k => { if (k.jurusan === lama) k.jurusan = nama; });
                        adminState.users.forEach(u => { if (u.type === 'siswa' && u.jurusan === lama) u.jurusan = nama; });
                        saveAdminState();
                        showToast(`Jurusan "${nama}" berhasil diperbarui.`);
                    } else {
                        sekolahState.jurusan.push({ id: `jur-${Date.now()}`, nama });
                        showToast(`Jurusan "${nama}" berhasil ditambahkan.`);
                    }
                    saveSekolahState();
                    renderSekolahAll();
                    closeModal('jurusanModal');
                });

                // ---------- Simpan: Kelas ----------
                document.getElementById('kelasForm')?.addEventListener('submit', e => {
                    e.preventDefault();
                    const id = document.getElementById('kelasId').value;
                    const nama = document.getElementById('kelasNama').value.trim();
                    const tingkat = document.getElementById('kelasTingkat').value;
                    const jurusan = document.getElementById('kelasJurusan').value;
                    const tahun = document.getElementById('kelasTahun').value.trim() || TAHUN_AJARAN_DEFAULT;
                    if (!nama) return;
                    if (!jurusan) {
                        showToast('Pilih jurusan. Isi dulu data Jurusan jika masih kosong.', true);
                        return;
                    }
                    if (sekolahState.kelas.some(k => k.id !== id && norm(k.nama) === norm(nama))) {
                        showToast(`Kelas "${nama}" sudah ada.`, true);
                        return;
                    }
                    if (id) {
                        const item = sekolahState.kelas.find(k => k.id === id);
                        const lama = item.nama;
                        const jurusanLama = item.jurusan;
                        Object.assign(item, { nama, tingkat, jurusan, tahun });
                        // Cascade ke siswa & guru
                        adminState.users.forEach(u => {
                            if (u.type === 'siswa' && u.kelas === lama) { u.kelas = nama; u.jurusan = jurusan; }
                            if (u.walasKelas === lama) u.walasKelas = nama;
                            (u.assignments || []).forEach(a => { if (a.kelas === lama) a.kelas = nama; });
                        });
                        saveAdminState();
                        showToast(`Kelas "${nama}" berhasil diperbarui.`);
                    } else {
                        sekolahState.kelas.push({ id: `kls-${Date.now()}`, nama, tingkat, jurusan, tahun });
                        showToast(`Kelas "${nama}" berhasil ditambahkan.`);
                    }
                    saveSekolahState();
                    renderSekolahAll();
                    closeModal('kelasModal');
                });

                // ---------- Simpan: Mata Pelajaran ----------
                document.getElementById('mapelForm')?.addEventListener('submit', e => {
                    e.preventDefault();
                    const id = document.getElementById('mapelId').value;
                    const kode = document.getElementById('mapelKode').value.trim();
                    const nama = document.getElementById('mapelNama').value.trim();
                    if (!nama) return;
                    if (kode && sekolahState.mapel.some(m => m.id !== id && norm(m.kode) === norm(kode))) {
                        showToast(`Kode mapel "${kode}" sudah dipakai.`, true);
                        return;
                    }
                    if (sekolahState.mapel.some(m => m.id !== id && norm(m.nama) === norm(nama))) {
                        showToast(`Mata pelajaran "${nama}" sudah ada.`, true);
                        return;
                    }
                    if (id) {
                        const item = sekolahState.mapel.find(m => m.id === id);
                        const lama = item.nama;
                        Object.assign(item, { kode, nama });
                        adminState.users.forEach(u => (u.assignments || []).forEach(a => { if (a.mapel === lama) a.mapel = nama; }));
                        saveAdminState();
                        showToast(`Mata pelajaran "${nama}" berhasil diperbarui.`);
                    } else {
                        sekolahState.mapel.push({ id: `mpl-${Date.now()}`, kode, nama });
                        showToast(`Mata pelajaran "${nama}" berhasil ditambahkan.`);
                    }
                    saveSekolahState();
                    renderSekolahAll();
                    closeModal('mapelModal');
                });

                // ---------- Klik edit / hapus ----------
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
                    const item = sekolahState[type].find(x => x.id === id);
                    if (!item) return;
                    const used = countUsage(type, item);
                    if (used > 0) {
                        const info = {
                            jurusan: `dipakai oleh ${used} kelas`,
                            kelas: `masih dipakai oleh ${used} data siswa/guru`,
                            mapel: `masih dipakai oleh ${used} guru`
                        }[type];
                        showToast(`"${item.nama}" tidak bisa dihapus karena ${info}.`, true);
                        return;
                    }
                    pendingSekolahDelete = { type, id };
                    const label = { jurusan: 'jurusan', kelas: 'kelas', mapel: 'mata pelajaran' }[type];
                    document.getElementById('confirmMessage').innerHTML =
                        `Yakin ingin menghapus ${label} <strong>${escapeHtml(item.nama)}</strong>?`;
                    openModal('confirmModal');
                });

                document.getElementById('btnConfirmDelete')?.addEventListener('click', () => {
                    if (!pendingSekolahDelete) return;
                    const { type, id } = pendingSekolahDelete;
                    const item = sekolahState[type].find(x => x.id === id);
                    sekolahState[type] = sekolahState[type].filter(x => x.id !== id);
                    pendingSekolahDelete = null;
                    saveSekolahState();
                    renderSekolahAll();
                    closeModal('confirmModal');
                    showToast(`"${item?.nama || 'Data'}" telah dihapus.`);
                });

                renderSekolahAll();
            }

            // =================================================================
            // EVENT LISTENER UMUM ADMIN
            // =================================================================
            document.addEventListener('click', e => {
                const actionBtn = e.target.closest('[data-action]');
                if (actionBtn) {
                    const action = actionBtn.dataset.action;
                    const id = actionBtn.dataset.id;
                    if (action === 'edit-guru') openGuruModal(id);
                    if (action === 'edit-siswa') openSiswaModal(id);
                    if (action === 'delete-user') {
                        const user = adminState.users.find(u => u.id === id);
                        if (!user) return;
                        pendingDeleteId = id;
                        document.getElementById('confirmMessage').innerHTML =
                            `Yakin ingin menghapus data <strong>${escapeHtml(user.name)}</strong>${user.code ? ` (${escapeHtml(user.code)})` : ''}?`;
                        openModal('confirmModal');
                    }
                }
                const closeBtn = e.target.closest('[data-close-modal]');
                if (closeBtn) closeModal(closeBtn.dataset.closeModal);
                if (e.target.classList.contains('modal-overlay')) e.target.classList.remove('show');
            });

            document.getElementById('btnConfirmDelete')?.addEventListener('click', () => {
                if (!pendingDeleteId) return;
                const target = adminState.users.find(u => u.id === pendingDeleteId);
                adminState.users = adminState.users.filter(u => u.id !== pendingDeleteId);
                pendingDeleteId = null;
                saveAdminState();
                renderGuruTable();
                renderSiswaTable();
                renderAdminDashboard();
                closeModal('confirmModal');
                showToast(`Data "${target?.name || 'pengguna'}" telah dihapus.`);
            });

            document.getElementById('btnAddGuru')?.addEventListener('click', () => openGuruModal());
            document.getElementById('btnAddSiswa')?.addEventListener('click', () => openSiswaModal());

            document.getElementById('guruSearchInput')?.addEventListener('input', renderGuruTable);
            document.getElementById('guruRoleFilter')?.addEventListener('change', renderGuruTable);
            document.getElementById('siswaSearchInput')?.addEventListener('input', renderSiswaTable);
            document.getElementById('siswaKelasFilter')?.addEventListener('change', renderSiswaTable);

            function resetDemoData() {
                adminState = JSON.parse(JSON.stringify(DEFAULT_STATE));
                sekolahState = JSON.parse(JSON.stringify(DEFAULT_SEKOLAH));
                saveAdminState();
                saveSekolahState();
                populateAdminSelects();
                if (typeof renderSekolahAll === 'function') renderSekolahAll();
                renderAdminDashboard();
                renderGuruTable();
                renderSiswaTable();
                showToast('Data simulasi admin berhasil dikembalikan ke awal.');
            }

            document.getElementById('btnResetDemo')?.addEventListener('click', resetDemoData);
            document.getElementById('mobileResetBtn')?.addEventListener('click', resetDemoData);

            populateAdminSelects();
            renderAdminDashboard();
            renderGuruTable();
            renderSiswaTable();
        }
    } catch (e) { console.error("Error Admin Panel:", e); }
});