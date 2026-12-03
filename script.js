const STORAGE_KEY = "sinta_uas_data_v1";
const SESSION_KEY = "sinta_uas_session_v1";
const MIN_GUIDANCE_ACC = 8;

const ACCOUNTS = {
    admin: { username: "admin", password: "admin123", role: "admin", label: "Mode: Admin" },
    mahasiswa: { username: "mhs", password: "mhs123", role: "mahasiswa", label: "Mode: Pengguna" }
};

const defaultState = {
    thesis: {
        nim: "",
        nama: "",
        judul: "",
        bidang: "",
        status: "Menunggu Persetujuan"
    },
    advisors: {
        pembimbing1: "",
        pembimbing2: ""
    },
    guidanceLogs: [],
    defense: {
        tanggal: "",
        ruang: "",
        penguji1: "",
        penguji2: ""
    },
    grades: {
        pemb1: null,
        pemb2: null,
        penguji1: null,
        penguji2: null
    }
};

let currentUser = loadSession();
let appState = loadState();

function loadSession() {
    try {
        return JSON.parse(sessionStorage.getItem(SESSION_KEY)) || null;
    } catch {
        return null;
    }
}

function loadState() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? { ...defaultState, ...JSON.parse(saved) } : structuredClone(defaultState);
    } catch {
        return structuredClone(defaultState);
    }
}

function saveState(message = "Data berhasil disimpan.") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    renderAll();
    showToast(message);
}

function isAdmin() {
    return currentUser && currentUser.role === "admin";
}

// ==================== LOGIN & LOGOUT ====================
document.getElementById("form-login").addEventListener("submit", (e) => {
    e.preventDefault();
    const role = document.getElementById("login-role").value;
    const username = document.getElementById("login-username").value.trim();
    const password = document.getElementById("login-password").value;
    const errorEl = document.getElementById("login-error");

    const acc = ACCOUNTS[role];
    if (acc && username === acc.username && password === acc.password) {
        currentUser = { username: acc.username, role: acc.role, label: acc.label };
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
        errorEl.classList.add("hidden");
        syncAuthView();
        showToast(`Berhasil masuk sebagai ${role === "admin" ? "Admin" : "Pengguna (Mahasiswa)"}.`);
    } else {
        errorEl.textContent = "Username atau password tidak sesuai untuk peran yang dipilih.";
        errorEl.classList.remove("hidden");
    }
});

document.getElementById("btn-logout").addEventListener("click", () => {
    currentUser = null;
    sessionStorage.removeItem(SESSION_KEY);
    document.getElementById("form-login").reset();
    syncAuthView();
});

function syncAuthView() {
    const loginView = document.getElementById("login-view");
    const appView = document.getElementById("app-view");

    if (!currentUser) {
        loginView.classList.remove("hidden");
        appView.classList.add("hidden");
        lucide.createIcons();
        return;
    }

    loginView.classList.add("hidden");
    appView.classList.remove("hidden");
    document.getElementById("user-role-badge").textContent = currentUser.label;
    renderAll();
}

// ==================== NAVIGASI TAB ====================
const tabButtons = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");

tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
        const targetId = btn.dataset.tab;
        tabButtons.forEach((b) => b.classList.remove("active"));
        tabPanels.forEach((p) => p.classList.remove("active"));

        btn.classList.add("active");
        document.getElementById(targetId).classList.add("active");
    });
});

// ==================== EVENT HANDLERS ====================
document.getElementById("form-thesis").addEventListener("submit", (e) => {
    e.preventDefault();
    appState.thesis = {
        nim: document.getElementById("mhs-nim").value.trim(),
        nama: document.getElementById("mhs-nama").value.trim(),
        judul: document.getElementById("skripsi-judul").value.trim(),
        bidang: document.getElementById("skripsi-bidang").value,
        status: isAdmin() ? document.getElementById("judul-status").value : appState.thesis.status || "Menunggu Persetujuan"
    };
    saveState("Pengajuan judul skripsi berhasil disimpan.");
});

document.getElementById("form-advisors").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    appState.advisors = {
        pembimbing1: document.getElementById("pembimbing-1").value.trim(),
        pembimbing2: document.getElementById("pembimbing-2").value.trim()
    };
    saveState("Dosen Pembimbing 1 & 2 berhasil ditetapkan.");
});

document.getElementById("form-guidance").addEventListener("submit", (e) => {
    e.preventDefault();
    const newEntry = {
        id: Date.now(),
        tanggal: document.getElementById("bim-tanggal").value,
        dosen: document.getElementById("bim-dosen").value,
        materi: document.getElementById("bim-materi").value.trim(),
        catatan: document.getElementById("bim-catatan").value.trim(),
        status: isAdmin() ? document.getElementById("bim-status").value : "Revisi"
    };

    appState.guidanceLogs.push(newEntry);
    e.target.reset();
    document.getElementById("bim-tanggal").valueAsDate = new Date();
    saveState("Catatan bimbingan baru berhasil ditambahkan.");
});

window.toggleGuidanceStatus = function (id) {
    if (!isAdmin()) return;
    const item = appState.guidanceLogs.find((log) => log.id === id);
    if (item) {
        item.status = item.status === "ACC" ? "Revisi" : "ACC";
        saveState(`Status bimbingan diubah menjadi ${item.status}.`);
    }
};

window.deleteGuidanceLog = function (id) {
    appState.guidanceLogs = appState.guidanceLogs.filter((log) => log.id !== id);
    saveState("Catatan bimbingan dihapus.");
};

document.getElementById("form-defense").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    appState.defense = {
        tanggal: document.getElementById("sidang-tanggal").value,
        ruang: document.getElementById("sidang-ruang").value.trim(),
        penguji1: document.getElementById("penguji-1").value.trim(),
        penguji2: document.getElementById("penguji-2").value.trim()
    };
    saveState("Jadwal sidang dan Dewan Penguji berhasil disimpan.");
});

document.getElementById("form-grades").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isAdmin()) return;
    appState.grades = {
        pemb1: Number(document.getElementById("nilai-pemb1").value),
        pemb2: Number(document.getElementById("nilai-pemb2").value),
        penguji1: Number(document.getElementById("nilai-penguji1").value),
        penguji2: Number(document.getElementById("nilai-penguji2").value)
    };
    saveState("Nilai sidang akhir berhasil dihitung dan disimpan.");
});

document.getElementById("btn-seed-demo").addEventListener("click", () => {
    appState = {
        thesis: {
            nim: "221011400891",
            nama: "Nadia Putri Maharani",
            judul: "Rancang Bangun Sistem Informasi Tugas Akhir (SInTA) Berbasis Web dengan Validasi Progres Bimbingan",
            bidang: "Sistem Informasi",
            status: "Disetujui (ACC)"
        },
        advisors: {
            pembimbing1: "Dr. Budi Santoso, M.Kom.",
            pembimbing2: "Dewi Anggraini, S.Kom., M.T."
        },
        guidanceLogs: [
            { id: 1, tanggal: "2026-09-02", dosen: "Pembimbing 1", materi: "Pengajuan Outline & BAB I", catatan: "Perjelas rumusan masalah dan batasan sistem.", status: "ACC" },
            { id: 2, tanggal: "2026-09-09", dosen: "Pembimbing 2", materi: "Revisi BAB I & Tinjauan Pustaka", catatan: "Tambahkan 5 referensi jurnal terbaru.", status: "ACC" },
            { id: 3, tanggal: "2026-09-16", dosen: "Pembimbing 1", materi: "BAB III Metodologi & Perancangan UML", catatan: "Use case dan ERD sudah sesuai alur.", status: "ACC" },
            { id: 4, tanggal: "2026-09-23", dosen: "Pembimbing 2", materi: "Desain Antarmuka (UI/UX)", catatan: "Rapikan tampilan tabel riwayat bimbingan.", status: "ACC" },
            { id: 5, tanggal: "2026-10-01", dosen: "Pembimbing 1", materi: "Implementasi Modul Judul & Pembimbing", catatan: "Fitur berjalan baik, lanjut ke modul sidang.", status: "ACC" },
            { id: 6, tanggal: "2026-10-08", dosen: "Pembimbing 2", materi: "Implementasi Validasi Min. 8x Bimbingan", catatan: "Validasi kelayakan sidang sudah tepat.", status: "ACC" },
            { id: 7, tanggal: "2026-10-15", dosen: "Pembimbing 1", materi: "Pengujian Blackbox & BAB IV", catatan: "Lengkapi tabel hasil pengujian.", status: "ACC" },
            { id: 8, tanggal: "2026-10-22", dosen: "Pembimbing 2", materi: "Finalisasi Naskah & ACC Sidang", catatan: "Siap maju sidang skripsi.", status: "ACC" }
        ],
        defense: {
            tanggal: "2026-11-05",
            ruang: "Ruang Sidang Utama Gedung B",
            penguji1: "Prof. Dr. Ir. Hendra Kusuma, M.T.",
            penguji2: "Rina Febrianti, S.Kom., M.Cs."
        },
        grades: {
            pemb1: 88,
            pemb2: 86,
            penguji1: 84,
            penguji2: 85
        }
    };
    saveState("Data contoh berhasil dimuat untuk simulasi!");
});

document.getElementById("btn-reset-all").addEventListener("click", () => {
    if (confirm("Hapus seluruh data SInTA yang tersimpan di browser?")) {
        localStorage.removeItem(STORAGE_KEY);
        appState = structuredClone(defaultState);
        renderAll();
        showToast("Seluruh data telah direset.");
    }
});

// ==================== RENDER UI & HAK AKSES ====================
function getLetterGrade(score) {
    if (score >= 85) return { letter: "A", passed: true };
    if (score >= 80) return { letter: "A-", passed: true };
    if (score >= 75) return { letter: "B+", passed: true };
    if (score >= 70) return { letter: "B", passed: true };
    if (score >= 65) return { letter: "B-", passed: true };
    if (score >= 60) return { letter: "C+", passed: true };
    if (score >= 55) return { letter: "C", passed: true };
    return { letter: "D / E", passed: false };
}

function renderAll() {
    const adminMode = isAdmin();

    document.getElementById("mhs-nim").value = appState.thesis.nim;
    document.getElementById("mhs-nama").value = appState.thesis.nama;
    document.getElementById("skripsi-judul").value = appState.thesis.judul;
    document.getElementById("skripsi-bidang").value = appState.thesis.bidang;
    document.getElementById("judul-status").value = appState.thesis.status || "Menunggu Persetujuan";

    // Hanya Admin yang bisa mengubah status verifikasi judul, pembimbing, jadwal sidang & nilai
    document.getElementById("judul-status").disabled = !adminMode;
    document.getElementById("pembimbing-1").disabled = !adminMode;
    document.getElementById("pembimbing-2").disabled = !adminMode;
    document.getElementById("btn-save-advisors").disabled = !adminMode;
    document.getElementById("bim-status").disabled = !adminMode;

    document.getElementById("pembimbing-1").value = appState.advisors.pembimbing1;
    document.getElementById("pembimbing-2").value = appState.advisors.pembimbing2;

    const badgeJudul = document.getElementById("badge-judul");
    const statTitle = document.getElementById("stat-title-status");
    if (!appState.thesis.judul) {
        badgeJudul.className = "badge badge-neutral";
        badgeJudul.textContent = "Belum Diajukan";
        statTitle.textContent = "Belum Diajukan";
    } else {
        statTitle.textContent = appState.thesis.status;
        if (appState.thesis.status === "Disetujui (ACC)") {
            badgeJudul.className = "badge badge-success";
        } else if (appState.thesis.status === "Revisi Judul") {
            badgeJudul.className = "badge badge-danger";
        } else {
            badgeJudul.className = "badge badge-warning";
        }
        badgeJudul.textContent = appState.thesis.status;
    }

    const hasAdvisors = Boolean(appState.advisors.pembimbing1 && appState.advisors.pembimbing2);
    document.getElementById("stat-advisor-status").textContent = hasAdvisors
        ? "Pembimbing 1 & 2 Aktif"
        : "Belum Lengkap";

    const accCount = appState.guidanceLogs.filter((g) => g.status === "ACC").length;
    const totalCount = appState.guidanceLogs.length;
    const pct = Math.min(100, (accCount / MIN_GUIDANCE_ACC) * 100);

    document.getElementById("stat-guidance-count").textContent = `${accCount} / ${MIN_GUIDANCE_ACC} Sesi ACC`;
    document.getElementById("guidance-progress-fill").style.width = `${pct}%`;
    document.getElementById("total-log-badge").textContent = `Total: ${totalCount} Sesi`;

    const eligBadge = document.getElementById("guidance-eligibility-badge");
    if (accCount >= MIN_GUIDANCE_ACC) {
        eligBadge.className = "badge badge-success";
        eligBadge.textContent = `Memenuhi Syarat Sidang (${accCount}/${MIN_GUIDANCE_ACC} ACC)`;
    } else {
        eligBadge.className = "badge badge-warning";
        eligBadge.textContent = `Belum Memenuhi Syarat (${accCount}/${MIN_GUIDANCE_ACC} ACC)`;
    }

    const tbody = document.getElementById("guidance-table-body");
    if (totalCount === 0) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="6">Belum ada catatan bimbingan. Tambahkan sesi bimbingan di formulir samping.</td></tr>`;
    } else {
        tbody.innerHTML = appState.guidanceLogs
            .map((item, idx) => {
                const badgeClass = item.status === "ACC" ? "badge-success" : "badge-warning";
                const accBtn = adminMode
                    ? `<button type="button" class="btn btn-outline btn-xs" onclick="toggleGuidanceStatus(${item.id})">Ubah ACC</button>`
                    : "";
                return `
                    <tr>
                        <td>${idx + 1}</td>
                        <td style="white-space:nowrap;">${item.tanggal}</td>
                        <td><strong>${item.dosen}</strong></td>
                        <td>
                            <div><strong>${escapeHtml(item.materi)}</strong></div>
                            <div style="color:var(--text-muted);font-size:0.8rem;">${escapeHtml(item.catatan)}</div>
                        </td>
                        <td><span class="badge ${badgeClass}">${item.status}</span></td>
                        <td>
                            <div class="action-group">
                                ${accBtn}
                                <button type="button" class="btn btn-danger-outline btn-xs" onclick="deleteGuidanceLog(${item.id})">Hapus</button>
                            </div>
                        </td>
                    </tr>
                `;
            })
            .join("");
    }

    const isTitleAcc = appState.thesis.status === "Disetujui (ACC)" && Boolean(appState.thesis.judul);
    const isEligibleForDefense = isTitleAcc && hasAdvisors && accCount >= MIN_GUIDANCE_ACC;

    const lockAlert = document.getElementById("defense-lock-alert");
    const defenseInputs = document.querySelectorAll("#form-defense input, #btn-save-defense, #form-grades input, #btn-save-grades");

    if (isEligibleForDefense) {
        lockAlert.className = "alert-banner alert-success";
        lockAlert.innerHTML = `
            <i data-lucide="check-circle-2" class="icon-md"></i>
            <div>
                <strong>Mahasiswa Memenuhi Syarat Sidang Akhir</strong>
                <p>Judul ACC, Pembimbing 1 &amp; 2 aktif, dan bimbingan ACC mencapai ${accCount} sesi (minimal 8 sesi).</p>
            </div>
        `;
        defenseInputs.forEach((el) => (el.disabled = !adminMode));
    } else {
        const missing = [];
        if (!isTitleAcc) missing.push("Judul Skripsi berstatus Disetujui (ACC)");
        if (!hasAdvisors) missing.push("Penetapan Pembimbing 1 & 2");
        if (accCount < MIN_GUIDANCE_ACC) missing.push(`Minimal 8 sesi bimbingan ACC (saat ini ${accCount}/8)`);

        lockAlert.className = "alert-banner alert-warning";
        lockAlert.innerHTML = `
            <i data-lucide="lock" class="icon-md"></i>
            <div>
                <strong>Akses Penjadwalan &amp; Penilaian Sidang Terkunci</strong>
                <p>Syarat yang belum terpenuhi: <strong>${missing.join(", ")}</strong>.</p>
            </div>
        `;
        defenseInputs.forEach((el) => (el.disabled = true));
    }

    document.getElementById("sidang-tanggal").value = appState.defense.tanggal;
    document.getElementById("sidang-ruang").value = appState.defense.ruang;
    document.getElementById("penguji-1").value = appState.defense.penguji1;
    document.getElementById("penguji-2").value = appState.defense.penguji2;

    const hasDefenseSchedule = Boolean(appState.defense.tanggal && appState.defense.penguji1 && appState.defense.penguji2);
    const badgeSidang = document.getElementById("badge-sidang");
    badgeSidang.className = hasDefenseSchedule ? "badge badge-success" : "badge badge-neutral";
    badgeSidang.textContent = hasDefenseSchedule ? `Terjadwal (${appState.defense.tanggal})` : "Belum Dijadwalkan";

    const { pemb1, pemb2, penguji1, penguji2 } = appState.grades;
    const hasGrades = pemb1 !== null && pemb2 !== null && penguji1 !== null && penguji2 !== null;

    const gradeBox = document.getElementById("grade-result-box");
    const statGrade = document.getElementById("stat-defense-grade");

    if (hasGrades) {
        document.getElementById("nilai-pemb1").value = pemb1;
        document.getElementById("nilai-pemb2").value = pemb2;
        document.getElementById("nilai-penguji1").value = penguji1;
        document.getElementById("nilai-penguji2").value = penguji2;

        const avg = (pemb1 + pemb2 + penguji1 + penguji2) / 4;
        const { letter, passed } = getLetterGrade(avg);

        gradeBox.classList.remove("hidden");
        document.getElementById("final-letter-grade").textContent = letter;
        document.getElementById("final-numeric-grade").textContent = avg.toFixed(2);

        const passBadge = document.getElementById("final-pass-status");
        passBadge.className = passed ? "badge badge-success" : "badge badge-danger";
        passBadge.textContent = passed ? "LULUS SIDANG" : "TIDAK LULUS / MENGULANG";

        statGrade.textContent = `${avg.toFixed(2)} (${letter})`;
    } else {
        gradeBox.classList.add("hidden");
        statGrade.textContent = hasDefenseSchedule ? "Menunggu Nilai" : "Belum Sidang";
    }

    lucide.createIcons();
}

function escapeHtml(str) {
    return str
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

function showToast(msg) {
    const toast = document.getElementById("toast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => {
        toast.classList.add("hidden");
    }, 2800);
}

document.getElementById("bim-tanggal").valueAsDate = new Date();
syncAuthView();