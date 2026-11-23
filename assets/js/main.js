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
});