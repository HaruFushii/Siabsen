document.addEventListener('DOMContentLoaded', () => {
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');

    if(menuToggle && sidebar && mainContent) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('expanded');
        });
    }

    // Ubah warna select absen secara dinamis saat guru memilih H/S/I/A
    document.addEventListener('change', function(e) {
        if(e.target && e.target.classList.contains('status-select')) {
            e.target.className = 'status-select ' + e.target.value;
        }
    });

    // --- CHART.JS UNTUK DASHBOARD ---
    const canvasKehadiran = document.getElementById('chartKehadiran');
    const canvasKedatangan = document.getElementById('chartKedatangan');
    if (typeof Chart !== 'undefined') {
        if (canvasKehadiran) {
            new Chart(canvasKehadiran, {
                type: 'bar',
                data: {
                    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
                    datasets: [{
                        label: 'Persentase Kehadiran Kelas (%)',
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
                        { label: 'Tepat Waktu', data: [20, 22, 19, 23, 21, 20, 22, 19, 21, 23, 21, 0], backgroundColor: '#22c55e', borderRadius: 6 },
                        { label: 'Terlambat', data: [3, 1, 4, 0, 2, 1, 0, 3, 1, 0, 3, 0], backgroundColor: '#f97316', borderRadius: 6 }
                    ]
                },
                options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
            });
        }
    }

    // --- CUSTOM PICKER BULAN TAHUN ---
    function setupCustomPicker(btnId, dropdownId, gridSelector, inputId) {
        const btn = document.getElementById(btnId);
        const dropdown = document.getElementById(dropdownId);
        const items = document.querySelectorAll(gridSelector);
        const hiddenInput = document.getElementById(inputId);
        if (btn && dropdown && hiddenInput) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.picker-dropdown').forEach(d => { if (d !== dropdown) d.classList.remove('show'); });
                dropdown.classList.toggle('show');
            });
            document.addEventListener('click', (e) => {
                if (!dropdown.contains(e.target) && e.target !== btn) dropdown.classList.remove('show');
            });
            items.forEach(item => {
                item.addEventListener('click', () => {
                    items.forEach(i => i.classList.remove('active'));
                    item.classList.add('active');
                    btn.textContent = item.textContent;
                    hiddenInput.value = item.getAttribute('data-val');
                    dropdown.classList.remove('show');
                    hiddenInput.dispatchEvent(new Event('change'));
                });
            });
        }
    }
    setupCustomPicker('monthBtn', 'monthDropdown', '.month-grid span', 'select-bulan');
    setupCustomPicker('yearBtn', 'yearDropdown', '.year-grid span', 'select-tahun');


    // =========================================================================
    // LOGIKA KALENDER GURU (MULTI SISWA + DROPDOWN INPUT)
    // =========================================================================
    const tbodyGuru = document.getElementById('data-absen-guru');
    const selectBulan = document.getElementById('select-bulan');
    const selectTahun = document.getElementById('select-tahun');

    // Data Simulasi Daftar Siswa
    const daftarSiswa = ["Andi Saputra", "Budi Santoso", "Citra Lestari"];

    if (tbodyGuru && selectBulan && selectTahun) {
        function renderKalenderGuru() {
            const bulanVal = parseInt(selectBulan.value);
            const tahunVal = parseInt(selectTahun.value);
            const daysInMonth = new Date(tahunVal, bulanVal + 1, 0).getDate();
            const firstDayIndex = new Date(tahunVal, bulanVal, 1).getDay();
            
            // Hitung jumlah baris/minggu
            const totalCells = firstDayIndex + daysInMonth;
            const weeks = Math.ceil(totalCells / 7);

            tbodyGuru.innerHTML = '';

            // Looping untuk setiap siswa (Satu siswa akan di-span ke bawah sebanyak jumlah minggu)
            daftarSiswa.forEach(siswa => {
                let tr = document.createElement('tr');
                
                // Tambahkan Nama Siswa yang digabung (rowspan) sesuai jumlah minggu dalam bulan itu
                tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 600; text-align: left; padding-left: 15px; vertical-align: middle;">${siswa}</td>`;
                
                // Isi hari kosong sebelum tanggal 1
                for (let i = 0; i < firstDayIndex; i++) tr.innerHTML += `<td>-</td>`;
                
                let isFirstRow = true;

                for (let d = 1; d <= daysInMonth; d++) {
                    let currentCol = new Date(tahunVal, bulanVal, d).getDay();
                    let isMerah = (currentCol === 0 || currentCol === 6); 
                    
                    let td = document.createElement('td');
                    if (isMerah) td.classList.add('holiday-cell');
                    
                    if (isMerah) {
                        td.innerHTML = `<div class="status-data"><span class="date-num text-danger">${d}</span><span class="kode text-danger">-</span></div>`;
                    } else {
                        // UNTUK GURU: Menampilkan dropdown (Select) H/S/I/A
                        td.innerHTML = `
                            <div class="status-data">
                                <span class="date-num">${d}</span>
                                <select class="status-select H">
                                    <option value="H" selected>H</option>
                                    <option value="S">S</option>
                                    <option value="I">I</option>
                                    <option value="A">A</option>
                                </select>
                            </div>
                        `;
                    }
                    tr.appendChild(td);
                    
                    // Akhir minggu (Sabtu), tutup baris
                    if (currentCol === 6 && d !== daysInMonth) {
                        if (isFirstRow) {
                            tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 700; color: #22c55e; vertical-align: middle;">100%</td>`;
                            isFirstRow = false;
                        }
                        tbodyGuru.appendChild(tr);
                        tr = document.createElement('tr'); // Baris baru untuk minggu berikutnya siswa ini
                    }
                }
                
                let lastDayCol = new Date(tahunVal, bulanVal, daysInMonth).getDay();
                if (lastDayCol !== 6) {
                    for (let i = lastDayCol + 1; i <= 6; i++) tr.innerHTML += `<td>-</td>`;
                }
                
                if (isFirstRow) {
                    tr.innerHTML += `<td rowspan="${weeks}" style="font-weight: 700; color: #22c55e; vertical-align: middle;">100%</td>`;
                }
                
                tbodyGuru.appendChild(tr);
            });
        }

        renderKalenderGuru();
        selectBulan.addEventListener('change', renderKalenderGuru);
        selectTahun.addEventListener('change', renderKalenderGuru);
    }
});