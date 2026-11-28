/**
 * CBT Latihan Soal UT - Foku Companion App Engine v3.0
 * Features:
 * 1. Foku Mobile UI matching reference layout
 * 2. Dark Mode / Light Mode with localStorage persistence
 * 3. Dynamic Indonesian greeting & date
 * 4. Chips subject selector & animated mascot speech
 * 5. Private login security (utkanwil / lulus100%)
 * 6. Floating CBT exam bar & slide-up 45-question drawer
 */

document.addEventListener('DOMContentLoaded', () => {
    const AUTH_USER = 'utkanwil';
    const AUTH_PASS = 'lulus100%';

    // Katalog 6 Mata Kuliah dari folder 'pdf soal'
    const MATKUL_CATALOG = [
        {
            id: 'akuntansi_manajemen',
            code: 'EKMA4314',
            shortName: 'Akun. Manajemen',
            name: 'Akuntansi Manajemen',
            filename: 'akuntansi manajemen.pdf',
            icon: '📑',
            desc: 'Analisis biaya, penganggaran, dan evaluasi kinerja operasional.',
            speech: 'Yuk latih konsep Akuntansi Manajemen! 45 soal siap dikerjakan.'
        },
        {
            id: 'akm_ii',
            code: 'EKMA4210',
            shortName: 'AKM II',
            name: 'Akuntansi Keuangan Menengah II',
            filename: 'akm ii.pdf',
            icon: '📊',
            desc: 'Liabilitas jangka panjang, ekuitas, dan instrumen derivatif.',
            speech: 'Siap taklukkan AKM II? Pelajari soal liabilitas & ekuitas sekarang!'
        },
        {
            id: 'hukum_bisnis',
            code: 'EKMA4220',
            shortName: 'Hukum Bisnis',
            name: 'Hukum Bisnis',
            filename: 'hukum bisnis.pdf',
            icon: '⚖️',
            desc: 'Perikatan perdata, hukum perseroan, kepailitan, dan HAKI.',
            speech: 'Hukum Bisnis itu seru! Ayo kuasai asas hukum & regulasi usaha.'
        },
        {
            id: 'manajemen_keuangan',
            code: 'EKMA4213',
            shortName: 'Manaj. Keuangan',
            name: 'Manajemen Keuangan',
            filename: 'manajemen keuangan.pdf',
            icon: '💰',
            desc: 'Manajemen modal kerja, struktur modal, dan nilai waktu uang.',
            speech: 'Waktunya hitung rasio & investasi di Manajemen Keuangan!'
        },
        {
            id: 'manajemen',
            code: 'EKMA4116',
            shortName: 'Manajemen',
            name: 'Manajemen Dasar',
            filename: 'manajemen.pdf',
            icon: '📈',
            desc: 'Prinsip POAC: Planning, Organizing, Actuating, Controlling.',
            speech: 'Kuasai 4 fungsi manajemen bersama 45 latihan soal resmi!'
        },
        {
            id: 'ekonomi_mikro',
            code: 'ESPA4221',
            shortName: 'Eko. Mikro',
            name: 'Pengantar Ekonomi Mikro',
            filename: 'pengantar ekonomi mikro.pdf',
            icon: '📉',
            desc: 'Perilaku konsumen, elastisitas, dan struktur pasar persaingan.',
            speech: 'Kurva permintaan & keseimbangan pasar menunggumu. Semangat!'
        }
    ];

    // State Aplikasi
    const appState = {
        isLoggedIn: false,
        isDarkMode: false,
        selectedMatkul: MATKUL_CATALOG[0],
        selectedTimerMinutes: 90,
        questionBank: [],
        currentExam: null,
        userAnswers: {},
        doubtfulQuestions: {},
        currentQuestionIndex: 0,
        timerInterval: null,
        remainingSeconds: 0,
        examStartTime: null,
        examEndTime: null,
        activeTab: 'dashboard'
    };

    const parser = new UTPDFParser();

    // DOM Elements
    const elements = {
        body: document.body,
        screenLogin: document.getElementById('screen-login'),
        appShell: document.getElementById('app-shell'),
        loginForm: document.getElementById('login-form'),
        loginUsername: document.getElementById('login-username'),
        loginPassword: document.getElementById('login-password'),
        loginRemember: document.getElementById('login-remember'),
        loginErrorAlert: document.getElementById('login-error-alert'),
        btnTogglePassword: document.getElementById('btn-toggle-password'),
        btnLogout: document.getElementById('btn-logout'),

        // Top Header
        greetingTime: document.getElementById('greeting-time'),
        greetingDate: document.getElementById('greeting-date'),
        btnToggleDarkMode: document.getElementById('btn-toggle-dark-mode'),
        darkModeIcon: document.getElementById('dark-mode-icon'),
        metaThemeColor: document.getElementById('meta-theme-color'),
        headerStatBadge: document.getElementById('header-stat-badge'),

        // Views
        sectionDashboard: document.getElementById('section-dashboard'),
        sectionBank: document.getElementById('section-bank'),
        sectionExam: document.getElementById('section-exam'),
        sectionResult: document.getElementById('section-result'),

        // Foku Dashboard Elements
        mascotSpeechText: document.getElementById('mascot-speech-text'),
        btnHeroStartSession: document.getElementById('btn-hero-start-session'),
        ctaMatkulName: document.getElementById('cta-matkul-name'),
        matkulChipsContainer: document.getElementById('matkul-chips-container'),
        previewMatkulCode: document.getElementById('preview-matkul-code'),
        previewMatkulTitle: document.getElementById('preview-matkul-title'),
        previewMatkulDesc: document.getElementById('preview-matkul-desc'),
        btnPreviewStart: document.getElementById('btn-preview-start'),
        btnPreviewBank: document.getElementById('btn-preview-bank'),

        // Time Adjuster
        displayTimerVal: document.getElementById('display-timer-val'),
        btnTimeMinus: document.getElementById('btn-time-minus'),
        btnTimePlus: document.getElementById('btn-time-plus'),
        timePresetPills: document.querySelectorAll('.time-preset-pill'),

        // Upload Collapsible
        btnToggleCustomUpload: document.getElementById('btn-toggle-custom-upload'),
        customUploadContent: document.getElementById('custom-upload-content'),
        customToggleIcon: document.getElementById('custom-toggle-icon'),
        dropZone: document.getElementById('drop-zone'),
        fileInput: document.getElementById('file-input'),
        btnSelectFile: document.getElementById('btn-select-file'),

        // Loading Overlay
        matkulLoadingOverlay: document.getElementById('matkul-loading-overlay'),
        loadingMatkulTitle: document.getElementById('loading-matkul-title'),
        loadingMatkulDesc: document.getElementById('loading-matkul-desc'),
        loadingProgressBar: document.getElementById('loading-progress-bar'),

        // Bottom Navigation Bar
        appBottomNav: document.getElementById('app-bottom-nav'),
        tabNavHome: document.getElementById('tab-nav-home'),
        tabNavFocus: document.getElementById('tab-nav-focus'),
        tabNavBank: document.getElementById('tab-nav-bank'),
        tabNavGoals: document.getElementById('tab-nav-goals'),

        // Exam Screen
        examTimerContainer: document.getElementById('exam-timer-container'),
        examTimerDisplay: document.getElementById('exam-timer-display'),
        qCurrentNum: document.getElementById('q-current-num'),
        qTotalNum: document.getElementById('q-total-num'),
        qText: document.getElementById('q-text'),
        qOptionsContainer: document.getElementById('q-options-container'),
        qExplanationBox: document.getElementById('q-explanation-box'),
        qExplanationText: document.getElementById('q-explanation-text'),

        // Floating Exam Bottom Bar
        mobileExamBottomBar: document.getElementById('mobile-exam-bottom-bar'),
        mobileBtnPrev: document.getElementById('mobile-btn-prev'),
        mobileBtnNext: document.getElementById('mobile-btn-next'),
        mobileBtnDoubtful: document.getElementById('mobile-btn-doubtful'),
        mobileBtnGrid: document.getElementById('mobile-btn-grid'),
        mobQNum: document.getElementById('mob-q-num'),

        // Slide-up Drawer
        mobileDrawerOverlay: document.getElementById('mobile-drawer-overlay'),
        btnCloseDrawer: document.getElementById('btn-close-drawer'),
        mobileDrawerNavGrid: document.getElementById('mobile-drawer-nav-grid'),
        mobileBtnFinishExam: document.getElementById('mobile-btn-finish-exam'),

        // Bank Screen
        btnBankBack: document.getElementById('btn-bank-back'),
        btnBankStartNow: document.getElementById('btn-bank-start-now'),
        bankCurrentMatkulTitle: document.getElementById('bank-current-matkul-title'),
        bankCountBadge: document.getElementById('bank-count-badge'),
        bankValidCount: document.getElementById('bank-valid-count'),
        bankReviewCount: document.getElementById('bank-review-count'),
        questionListContainer: document.getElementById('question-list-container'),

        // Result Screen
        resultScore: document.getElementById('result-score'),
        resultGradeBadge: document.getElementById('result-grade-badge'),
        resultStatusText: document.getElementById('result-status-text'),
        resultCorrectCount: document.getElementById('result-correct-count'),
        resultWrongCount: document.getElementById('result-wrong-count'),
        resultEmptyCount: document.getElementById('result-empty-count'),
        resultDuration: document.getElementById('result-duration'),
        resultReviewContainer: document.getElementById('result-review-container'),
        btnFilterAll: document.getElementById('btn-filter-all'),
        btnFilterWrong: document.getElementById('btn-filter-wrong'),
        btnFilterCorrect: document.getElementById('btn-filter-correct'),
        btnRetakeAll: document.getElementById('btn-retake-all'),
        btnRetakeWrong: document.getElementById('btn-retake-wrong'),
        btnBackToDashboard: document.getElementById('btn-back-to-dashboard')
    };

    // ==============================================================
    // 1. INISIALISASI TEMA (DARK MODE & INDONESIAN DATE)
    // ==============================================================
    initTheme();
    updateIndonesianGreeting();

    function initTheme() {
        const savedDark = localStorage.getItem('cbt_dark_mode');
        if (savedDark === 'true') {
            appState.isDarkMode = true;
            elements.body.classList.add('dark-mode');
            elements.body.classList.remove('light-mode');
            elements.darkModeIcon.textContent = '☀️';
            if (elements.metaThemeColor) elements.metaThemeColor.setAttribute('content', '#0b1120');
        } else {
            appState.isDarkMode = false;
            elements.body.classList.remove('dark-mode');
            elements.body.classList.add('light-mode');
            elements.darkModeIcon.textContent = '🌙';
            if (elements.metaThemeColor) elements.metaThemeColor.setAttribute('content', '#f4f8fe');
        }
    }

    elements.btnToggleDarkMode.addEventListener('click', () => {
        appState.isDarkMode = !appState.isDarkMode;
        if (appState.isDarkMode) {
            elements.body.classList.add('dark-mode');
            elements.body.classList.remove('light-mode');
            elements.darkModeIcon.textContent = '☀️';
            localStorage.setItem('cbt_dark_mode', 'true');
            if (elements.metaThemeColor) elements.metaThemeColor.setAttribute('content', '#0b1120');
        } else {
            elements.body.classList.remove('dark-mode');
            elements.body.classList.add('light-mode');
            elements.darkModeIcon.textContent = '🌙';
            localStorage.setItem('cbt_dark_mode', 'false');
            if (elements.metaThemeColor) elements.metaThemeColor.setAttribute('content', '#f4f8fe');
        }
    });

    function updateIndonesianGreeting() {
        const now = new Date();
        const hour = now.getHours();
        let greeting = 'Selamat Pagi';
        if (hour >= 11 && hour < 15) greeting = 'Selamat Siang';
        else if (hour >= 15 && hour < 18) greeting = 'Selamat Sore';
        else if (hour >= 18 || hour < 4) greeting = 'Selamat Malam';

        elements.greetingTime.textContent = greeting;

        const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        elements.greetingDate.textContent = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    }

    // ==============================================================
    // 2. SISTEM LOGIN KEAMANAN (utkanwil / lulus100%)
    // ==============================================================
    checkExistingAuth();

    function checkExistingAuth() {
        const savedAuth = localStorage.getItem('cbt_ut_auth') || sessionStorage.getItem('cbt_ut_auth');
        if (savedAuth === 'true') {
            appState.isLoggedIn = true;
            elements.screenLogin.classList.add('hidden');
            elements.appShell.classList.remove('hidden');
            initDashboard();
        } else {
            elements.screenLogin.classList.remove('hidden');
            elements.appShell.classList.add('hidden');
        }
    }

    elements.loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const user = elements.loginUsername.value.trim();
        const pass = elements.loginPassword.value.trim();

        if (user === AUTH_USER && pass === AUTH_PASS) {
            elements.loginErrorAlert.classList.add('hidden');
            if (elements.loginRemember.checked) {
                localStorage.setItem('cbt_ut_auth', 'true');
            } else {
                sessionStorage.setItem('cbt_ut_auth', 'true');
            }
            appState.isLoggedIn = true;
            elements.screenLogin.classList.add('hidden');
            elements.appShell.classList.remove('hidden');
            initDashboard();
        } else {
            elements.loginErrorAlert.classList.remove('hidden');
            elements.loginPassword.value = '';
            elements.loginPassword.focus();
        }
    });

    elements.btnTogglePassword.addEventListener('click', () => {
        const currentType = elements.loginPassword.getAttribute('type');
        const newType = currentType === 'password' ? 'text' : 'password';
        elements.loginPassword.setAttribute('type', newType);
        elements.btnTogglePassword.textContent = newType === 'password' ? '👁️' : '🙈';
    });

    elements.btnLogout.addEventListener('click', () => {
        if (confirm('Keluar dari sesi belajar?')) {
            localStorage.removeItem('cbt_ut_auth');
            sessionStorage.removeItem('cbt_ut_auth');
            appState.isLoggedIn = false;
            clearInterval(appState.timerInterval);
            elements.screenLogin.classList.remove('hidden');
            elements.appShell.classList.add('hidden');
        }
    });

    // ==============================================================
    // 3. FOKU DASHBOARD CONTROLLER (CHIPS & TIME ADJUSTER)
    // ==============================================================
    function initDashboard() {
        renderMatkulChips();
        updateSelectedMatkulView();
        switchView('dashboard');
    }

    function renderMatkulChips() {
        elements.matkulChipsContainer.innerHTML = '';

        MATKUL_CATALOG.forEach(matkul => {
            const chip = document.createElement('button');
            chip.type = 'button';
            const isActive = (appState.selectedMatkul.id === matkul.id);
            chip.className = `foku-chip ${isActive ? 'active' : ''}`;
            chip.innerHTML = `<span>${matkul.icon}</span> <span>${matkul.shortName}</span>`;

            chip.addEventListener('click', () => {
                appState.selectedMatkul = matkul;
                renderMatkulChips();
                updateSelectedMatkulView();
            });

            elements.matkulChipsContainer.appendChild(chip);
        });
    }

    function updateSelectedMatkulView() {
        const m = appState.selectedMatkul;
        elements.previewMatkulCode.textContent = m.code;
        elements.previewMatkulTitle.textContent = m.name;
        elements.previewMatkulDesc.textContent = m.desc;
        elements.ctaMatkulName.textContent = m.name;
        elements.mascotSpeechText.textContent = m.speech;
    }

    // Time Adjuster (+ / -)
    elements.btnTimeMinus.addEventListener('click', () => {
        if (appState.selectedTimerMinutes > 15) {
            appState.selectedTimerMinutes -= 15;
            updateTimerDisplayValues();
        }
    });

    elements.btnTimePlus.addEventListener('click', () => {
        if (appState.selectedTimerMinutes < 180) {
            appState.selectedTimerMinutes += 15;
            updateTimerDisplayValues();
        }
    });

    elements.timePresetPills.forEach(pill => {
        pill.addEventListener('click', () => {
            elements.timePresetPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            const timeVal = parseInt(pill.getAttribute('data-time'), 10);
            appState.selectedTimerMinutes = timeVal;
            updateTimerDisplayValues();
        });
    });

    function updateTimerDisplayValues() {
        if (appState.selectedTimerMinutes === 0) {
            elements.displayTimerVal.textContent = '∞';
        } else {
            elements.displayTimerVal.textContent = appState.selectedTimerMinutes;
        }
    }

    // Custom Upload Collapsible
    elements.btnToggleCustomUpload.addEventListener('click', () => {
        elements.customUploadContent.classList.toggle('hidden');
        elements.customToggleIcon.textContent = elements.customUploadContent.classList.contains('hidden') ? '▼' : '▲';
    });

    // Start Exam CTA Buttons
    elements.btnHeroStartSession.addEventListener('click', () => {
        loadAndStartMatkul(appState.selectedMatkul, true);
    });

    elements.btnPreviewStart.addEventListener('click', () => {
        loadAndStartMatkul(appState.selectedMatkul, true);
    });

    elements.btnPreviewBank.addEventListener('click', () => {
        loadAndStartMatkul(appState.selectedMatkul, false);
    });

    elements.btnBankStartNow.addEventListener('click', () => {
        startExamSession();
    });

    // ==============================================================
    // 4. PEMUATAN PDF DARI FOLDER 'pdf soal'
    // ==============================================================
    async function loadAndStartMatkul(matkul, autoStart = true) {
        elements.loadingMatkulTitle.textContent = `Memuat ${matkul.name}`;
        elements.loadingMatkulDesc.textContent = 'Membaca soal dari file PDF kisi-kisi...';
        elements.loadingProgressBar.style.width = '20%';
        elements.matkulLoadingOverlay.classList.remove('hidden');

        try {
            const pdfUrl = `./pdf%20soal/${encodeURIComponent(matkul.filename)}`;
            let arrayBuffer = null;

            try {
                const res = await fetch(pdfUrl);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                arrayBuffer = await res.arrayBuffer();
            } catch (fetchErr) {
                console.warn('Fetch langsung gagal:', fetchErr);
                elements.matkulLoadingOverlay.classList.add('hidden');
                if (confirm(`Untuk keamanan browser pada mode offline, silakan pilih file "${matkul.filename}" di folder 'pdf soal':`)) {
                    elements.fileInput.click();
                }
                return;
            }

            elements.loadingProgressBar.style.width = '45%';
            elements.loadingMatkulDesc.textContent = 'Membaca halaman PDF...';

            const rawText = await parser.extractTextFromPDF(arrayBuffer, (cur, tot) => {
                const pct = Math.round(45 + (cur / tot) * 40);
                elements.loadingProgressBar.style.width = `${pct}%`;
                elements.loadingMatkulDesc.textContent = `Membaca halaman ${cur}/${tot}...`;
            });

            elements.loadingProgressBar.style.width = '90%';
            elements.loadingMatkulDesc.textContent = 'Menghapus watermark iklan & menyiapkan 45 soal...';

            const questions = parser.parseQuestions(rawText);
            elements.loadingProgressBar.style.width = '100%';
            elements.matkulLoadingOverlay.classList.add('hidden');

            if (questions.length === 0) {
                alert('Tidak ada soal yang terdeteksi dari file PDF ini.');
                return;
            }

            appState.questionBank = questions;

            if (autoStart) {
                startExamSession();
            } else {
                renderBankView();
                switchView('bank');
            }

        } catch (err) {
            elements.matkulLoadingOverlay.classList.add('hidden');
            alert(`Gagal memuat PDF: ${err.message}`);
        }
    }

    // Manual Upload File
    elements.btnSelectFile.addEventListener('click', () => elements.fileInput.click());
    elements.fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        elements.loadingMatkulTitle.textContent = `Mengekstrak ${file.name}`;
        elements.loadingMatkulDesc.textContent = 'Membaca teks PDF...';
        elements.loadingProgressBar.style.width = '30%';
        elements.matkulLoadingOverlay.classList.remove('hidden');

        try {
            const rawText = await parser.extractTextFromPDF(file, (cur, tot) => {
                const pct = Math.round(30 + (cur / tot) * 55);
                elements.loadingProgressBar.style.width = `${pct}%`;
            });

            elements.loadingProgressBar.style.width = '90%';
            const questions = parser.parseQuestions(rawText);
            elements.matkulLoadingOverlay.classList.add('hidden');

            if (questions.length === 0) {
                alert('Tidak ada butir soal yang berhasil diekstrak.');
                return;
            }

            appState.selectedMatkul = {
                name: file.name.replace(/\.pdf$/i, ''),
                code: 'KISI-KISI'
            };
            appState.questionBank = questions;
            startExamSession();
        } catch (err) {
            elements.matkulLoadingOverlay.classList.add('hidden');
            alert(`Gagal membaca PDF: ${err.message}`);
        }
    });

    // ==============================================================
    // 5. CBT EXAM CONTROLLER (STANDAR 45 BUTIR SOAL UT)
    // ==============================================================
    function startExamSession(overrideQuestions = null) {
        let pool = overrideQuestions ? overrideQuestions : JSON.parse(JSON.stringify(appState.questionBank));
        
        // Acak urutan butir soal dari bank kisi-kisi
        if (!overrideQuestions) {
            pool = shuffleArray(pool);
        }

        // Ambil 45 butir soal (atau sebanyak yang ada jika kurang dari 45)
        const count = Math.min(45, pool.length);
        const selected = pool.slice(0, count);

        // Acak posisi pilihan ganda A, B, C, D
        selected.forEach(q => {
            const keys = Object.keys(q.options);
            const correctText = q.correctAnswer ? q.options[q.correctAnswer] : null;
            const shuffledValues = shuffleArray(keys.map(k => q.options[k]));
            
            const newOptions = {};
            const letters = ['A', 'B', 'C', 'D', 'E'];
            let newKey = null;

            shuffledValues.forEach((val, idx) => {
                const l = letters[idx];
                newOptions[l] = val;
                if (correctText && val === correctText) newKey = l;
            });

            q.options = newOptions;
            q.keys = Object.keys(newOptions).sort();
            q.correctAnswer = newKey;
        });

        appState.currentExam = {
            questions: selected,
            total: selected.length,
            durationMinutes: appState.selectedTimerMinutes
        };

        appState.userAnswers = {};
        appState.doubtfulQuestions = {};
        appState.currentQuestionIndex = 0;
        appState.examStartTime = Date.now();
        appState.remainingSeconds = appState.selectedTimerMinutes > 0 ? appState.selectedTimerMinutes * 60 : null;

        switchView('exam');
        renderExamCurrentQuestion();
        startTimer();
    }

    function renderExamCurrentQuestion() {
        const exam = appState.currentExam;
        if (!exam) return;

        const idx = appState.currentQuestionIndex;
        const q = exam.questions[idx];

        elements.qCurrentNum.textContent = idx + 1;
        elements.qTotalNum.textContent = exam.total;
        elements.mobQNum.textContent = `${idx + 1}/${exam.total}`;
        elements.qText.innerHTML = escapeHtml(q.question);

        // Ragu-ragu
        const isDoubt = !!appState.doubtfulQuestions[q.id];
        if (isDoubt) {
            elements.mobileBtnDoubtful.classList.add('active');
            elements.mobileBtnDoubtful.innerHTML = '🚩 Ragu (Aktif)';
        } else {
            elements.mobileBtnDoubtful.classList.remove('active');
            elements.mobileBtnDoubtful.innerHTML = '🏳️ Ragu';
        }

        // Render Opsi A, B, C, D
        elements.qOptionsContainer.innerHTML = '';
        const keys = q.keys || Object.keys(q.options).sort();
        const selected = appState.userAnswers[q.id];

        keys.forEach(k => {
            const isSelected = (selected === k);
            const card = document.createElement('div');
            card.className = `foku-opt-card ${isSelected ? 'selected' : ''}`;

            card.innerHTML = `
                <div class="foku-opt-badge">${k}</div>
                <div class="foku-opt-text">${escapeHtml(q.options[k] || '')}</div>
            `;

            card.addEventListener('click', () => {
                appState.userAnswers[q.id] = k;
                renderExamCurrentQuestion();
            });

            elements.qOptionsContainer.appendChild(card);
        });

        // Prev & Next state
        elements.mobileBtnPrev.disabled = (idx === 0);
        elements.mobileBtnNext.textContent = (idx === exam.total - 1) ? 'Selesai 🏁' : 'Next ›';

        renderDrawerGrid();
    }

    function renderDrawerGrid() {
        const exam = appState.currentExam;
        if (!exam) return;

        elements.mobileDrawerNavGrid.innerHTML = '';

        exam.questions.forEach((q, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isCurrent = (idx === appState.currentQuestionIndex);
            const isAnswered = !!appState.userAnswers[q.id];
            const isDoubtful = !!appState.doubtfulQuestions[q.id];

            let stateClass = 'nav-unanswered';
            if (isAnswered) stateClass = 'nav-answered';
            if (isDoubtful) stateClass = 'nav-doubtful';
            if (isCurrent) stateClass += ' nav-active';

            btn.className = `nav-grid-btn ${stateClass}`;
            btn.textContent = idx + 1;

            btn.addEventListener('click', () => {
                appState.currentQuestionIndex = idx;
                renderExamCurrentQuestion();
                elements.mobileDrawerOverlay.classList.add('hidden');
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });

            elements.mobileDrawerNavGrid.appendChild(btn);
        });
    }

    // Exam Nav Controls
    elements.mobileBtnPrev.addEventListener('click', () => {
        if (appState.currentQuestionIndex > 0) {
            appState.currentQuestionIndex--;
            renderExamCurrentQuestion();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    });

    elements.mobileBtnNext.addEventListener('click', () => {
        const exam = appState.currentExam;
        if (appState.currentQuestionIndex < exam.total - 1) {
            appState.currentQuestionIndex++;
            renderExamCurrentQuestion();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            confirmFinishExam();
        }
    });

    elements.mobileBtnDoubtful.addEventListener('click', () => {
        const q = appState.currentExam.questions[appState.currentQuestionIndex];
        if (!q) return;
        appState.doubtfulQuestions[q.id] = !appState.doubtfulQuestions[q.id];
        renderExamCurrentQuestion();
    });

    elements.mobileBtnGrid.addEventListener('click', () => {
        elements.mobileDrawerOverlay.classList.remove('hidden');
    });

    elements.btnCloseDrawer.addEventListener('click', () => {
        elements.mobileDrawerOverlay.classList.add('hidden');
    });

    elements.mobileDrawerOverlay.addEventListener('click', (e) => {
        if (e.target === elements.mobileDrawerOverlay) {
            elements.mobileDrawerOverlay.classList.add('hidden');
        }
    });

    elements.mobileBtnFinishExam.addEventListener('click', () => {
        elements.mobileDrawerOverlay.classList.add('hidden');
        confirmFinishExam();
    });

    function confirmFinishExam() {
        const exam = appState.currentExam;
        const ansCount = Object.keys(appState.userAnswers).length;
        const unans = exam.total - ansCount;

        let msg = `Selesaikan ujian sekarang?\n\n• Sudah dijawab: ${ansCount} butir\n• Belum dijawab: ${unans} butir`;
        if (unans > 0) {
            msg += `\n\n⚠️ Ada ${unans} soal yang masih kosong!`;
        }

        if (confirm(msg)) {
            clearInterval(appState.timerInterval);
            appState.examEndTime = Date.now();
            switchView('result');
            renderResultView();
        }
    }

    // Timer
    function startTimer() {
        clearInterval(appState.timerInterval);
        if (appState.remainingSeconds === null) {
            elements.examTimerDisplay.textContent = 'Santai';
            return;
        }

        updateTimerDisplay();
        appState.timerInterval = setInterval(() => {
            appState.remainingSeconds--;
            updateTimerDisplay();

            if (appState.remainingSeconds <= 0) {
                clearInterval(appState.timerInterval);
                alert('Waktu ujian telah berakhir! Lembar jawaban akan dikumpulkan.');
                appState.examEndTime = Date.now();
                switchView('result');
                renderResultView();
            }
        }, 1000);
    }

    function updateTimerDisplay() {
        if (appState.remainingSeconds === null) return;
        const s = Math.max(0, appState.remainingSeconds);
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        elements.examTimerDisplay.textContent = `${padZero(mins)}:${padZero(secs)}`;

        if (s <= 300) {
            elements.examTimerDisplay.parentElement.classList.add('timer-warning');
        } else {
            elements.examTimerDisplay.parentElement.classList.remove('timer-warning');
        }
    }

    // Keyboard Navigation
    document.addEventListener('keydown', (e) => {
        if (appState.activeTab !== 'exam') return;
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

        const k = e.key.toUpperCase();
        if (['A', 'B', 'C', 'D', 'E'].includes(k)) {
            const q = appState.currentExam.questions[appState.currentQuestionIndex];
            if (q && q.options && q.options[k]) {
                appState.userAnswers[q.id] = k;
                renderExamCurrentQuestion();
            }
        } else if (e.key === 'ArrowRight') {
            elements.mobileBtnNext.click();
        } else if (e.key === 'ArrowLeft') {
            elements.mobileBtnPrev.click();
        }
    });

    // ==============================================================
    // 6. HASIL UJIAN & PEMBAHASAN MENDALAM
    // ==============================================================
    let currentFilter = 'all';

    function renderResultView() {
        const exam = appState.currentExam;
        if (!exam) return;

        let correct = 0;
        let wrong = 0;
        let empty = 0;

        exam.questions.forEach(q => {
            const ans = appState.userAnswers[q.id];
            if (!ans) empty++;
            else if (q.correctAnswer && ans.toUpperCase() === q.correctAnswer.toUpperCase()) correct++;
            else wrong++;
        });

        const score = Math.round((correct / exam.total) * 100);
        elements.resultScore.textContent = score;

        let grade = 'E';
        let headline = 'Perlu Belajar Ulang';
        let gradeCls = 'grade-e';

        if (score >= 80) { grade = 'A'; headline = 'Sangat Memuaskan (Lulus)'; gradeCls = 'grade-a'; }
        else if (score >= 70) { grade = 'B'; headline = 'Memuaskan (Lulus)'; gradeCls = 'grade-b'; }
        else if (score >= 56) { grade = 'C'; headline = 'Cukup (Lulus)'; gradeCls = 'grade-c'; }
        else if (score >= 40) { grade = 'D'; headline = 'Kurang (Perbaikan)'; gradeCls = 'grade-d'; }

        elements.resultGradeBadge.textContent = `Nilai: ${grade}`;
        elements.resultGradeBadge.className = `grade-pill-foku ${gradeCls}`;
        elements.resultStatusText.textContent = headline;

        elements.resultCorrectCount.textContent = correct;
        elements.resultWrongCount.textContent = wrong;
        elements.resultEmptyCount.textContent = empty;

        const durSec = Math.round(((appState.examEndTime || Date.now()) - appState.examStartTime) / 1000);
        elements.resultDuration.textContent = `${Math.floor(durSec / 60)}m ${durSec % 60}d`;

        renderReviewCards();
    }

    function renderReviewCards() {
        const exam = appState.currentExam;
        elements.resultReviewContainer.innerHTML = '';

        exam.questions.forEach((q, idx) => {
            const ans = appState.userAnswers[q.id];
            const isCorrect = ans && q.correctAnswer && (ans.toUpperCase() === q.correctAnswer.toUpperCase());
            const isEmpty = !ans;

            if (currentFilter === 'correct' && !isCorrect) return;
            if (currentFilter === 'wrong' && isCorrect) return;

            const card = document.createElement('div');
            let cls = 'review-item-card wrong';
            let tag = '<span class="badge-tag tag-wrong">✗ Salah</span>';

            if (isCorrect) {
                cls = 'review-item-card correct';
                tag = '<span class="badge-tag tag-correct">✓ Benar</span>';
            } else if (isEmpty) {
                cls = 'review-item-card empty';
                tag = '<span class="badge-tag" style="background:var(--warning-light); color:#92400e;">Kosong</span>';
            }

            card.className = cls;

            const keys = q.keys || Object.keys(q.options).sort();
            let optHtml = '';

            keys.forEach(k => {
                const isUser = (ans === k);
                const isKey = (q.correctAnswer && q.correctAnswer.toUpperCase() === k.toUpperCase());

                let style = 'padding:6px 10px; border-radius:8px; margin-bottom:4px; font-size:0.85rem; display:flex; align-items:center; gap:8px;';
                if (isKey) style += ' background:var(--success-light); font-weight:700; color:#065f46;';
                else if (isUser && !isKey) style += ' background:var(--danger-light); text-decoration:line-through; color:#991b1b;';
                else style += ' background:var(--bg-card-subtle); color:var(--text-muted);';

                optHtml += `
                    <div style="${style}">
                        <strong style="min-width:20px;">${k}.</strong>
                        <span>${escapeHtml(q.options[k] || '')}</span>
                        ${isKey ? '<span style="margin-left:auto; font-size:0.75rem;">✓ Kunci</span>' : ''}
                    </div>
                `;
            });

            card.innerHTML = `
                <div class="review-card-top">
                    <strong style="font-size:0.95rem;">Soal No. ${idx + 1}</strong>
                    ${tag}
                </div>
                <div style="font-size:0.95rem; font-weight:600; margin-bottom:10px;">${escapeHtml(q.question)}</div>
                <div style="margin-bottom:10px;">${optHtml}</div>
                <div class="foku-explanation-box">
                    <div class="exp-title">💡 Pembahasan:</div>
                    <div>${escapeHtml(q.pembahasan || 'Tidak ada pembahasan khusus.')}</div>
                </div>
            `;

            elements.resultReviewContainer.appendChild(card);
        });
    }

    elements.btnFilterAll.addEventListener('click', () => setFilter('all', elements.btnFilterAll));
    elements.btnFilterWrong.addEventListener('click', () => setFilter('wrong', elements.btnFilterWrong));
    elements.btnFilterCorrect.addEventListener('click', () => setFilter('correct', elements.btnFilterCorrect));

    function setFilter(type, btn) {
        currentFilter = type;
        [elements.btnFilterAll, elements.btnFilterWrong, elements.btnFilterCorrect].forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderReviewCards();
    }

    elements.btnRetakeAll.addEventListener('click', () => startExamSession());

    elements.btnRetakeWrong.addEventListener('click', () => {
        const exam = appState.currentExam;
        const wrongs = exam.questions.filter(q => {
            const ans = appState.userAnswers[q.id];
            return !ans || (q.correctAnswer && ans.toUpperCase() !== q.correctAnswer.toUpperCase());
        });

        if (wrongs.length === 0) {
            alert('Luar biasa! Tidak ada soal yang salah pada latihan ini.');
            return;
        }

        startExamSession(wrongs);
    });

    elements.btnBackToDashboard.addEventListener('click', () => switchView('dashboard'));

    // ==============================================================
    // 7. BANK SOAL VIEW
    // ==============================================================
    function renderBankView() {
        const total = appState.questionBank.length;
        const valid = appState.questionBank.filter(q => q.correctAnswer).length;

        elements.bankCurrentMatkulTitle.textContent = appState.selectedMatkul ? appState.selectedMatkul.name : 'Bank Soal';
        elements.bankCountBadge.textContent = `${total} Butir`;
        elements.bankValidCount.textContent = valid;
        elements.bankReviewCount.textContent = total - valid;

        elements.questionListContainer.innerHTML = '';

        appState.questionBank.forEach((q, idx) => {
            const card = document.createElement('div');
            card.className = 'foku-card';
            card.style.marginBottom = '10px';

            const keys = q.keys || Object.keys(q.options).sort();
            let optHtml = '';
            keys.forEach(k => {
                const isKey = q.correctAnswer && q.correctAnswer.toUpperCase() === k.toUpperCase();
                optHtml += `
                    <div style="font-size:0.85rem; padding:4px 0; ${isKey ? 'font-weight:700; color:var(--success);' : 'color:var(--text-muted);'}">
                        ${k}. ${escapeHtml(q.options[k] || '')} ${isKey ? '✓' : ''}
                    </div>
                `;
            });

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                    <strong style="color:var(--primary);">#${idx + 1}</strong>
                    <span style="font-size:0.75rem; font-weight:700; color:var(--success);">Kunci: ${q.correctAnswer || '-'}</span>
                </div>
                <div style="font-size:0.95rem; font-weight:600; margin-bottom:8px;">${escapeHtml(q.question)}</div>
                <div style="margin-bottom:8px;">${optHtml}</div>
                ${q.pembahasan ? `<div style="font-size:0.8rem; background:var(--bg-card-subtle); padding:6px 10px; border-radius:8px; color:var(--text-muted);">💡 ${escapeHtml(q.pembahasan)}</div>` : ''}
            `;

            elements.questionListContainer.appendChild(card);
        });
    }

    elements.btnBankBack.addEventListener('click', () => switchView('dashboard'));

    // ==============================================================
    // 8. ROUTING TABS (BOTTOM NAV BAR)
    // ==============================================================
    function switchView(tabName) {
        appState.activeTab = tabName;

        elements.sectionDashboard.classList.add('hidden');
        elements.sectionBank.classList.add('hidden');
        elements.sectionExam.classList.add('hidden');
        elements.sectionResult.classList.add('hidden');
        elements.mobileExamBottomBar.classList.add('hidden');
        elements.appBottomNav.classList.remove('hidden');

        // Reset bottom tab active state
        [elements.tabNavHome, elements.tabNavFocus, elements.tabNavBank, elements.tabNavGoals].forEach(t => t.classList.remove('active'));

        window.scrollTo({ top: 0, behavior: 'smooth' });

        if (tabName === 'dashboard') {
            elements.sectionDashboard.classList.remove('hidden');
            elements.tabNavHome.classList.add('active');
        } else if (tabName === 'bank') {
            elements.sectionBank.classList.remove('hidden');
            elements.tabNavBank.classList.add('active');
        } else if (tabName === 'exam') {
            elements.sectionExam.classList.remove('hidden');
            elements.mobileExamBottomBar.classList.remove('hidden');
            elements.appBottomNav.classList.add('hidden'); // Sembunyikan bottom nav saat ujian
        } else if (tabName === 'result') {
            elements.sectionResult.classList.remove('hidden');
            elements.tabNavGoals.classList.add('active');
        }
    }

    elements.tabNavHome.addEventListener('click', () => switchView('dashboard'));
    elements.tabNavFocus.addEventListener('click', () => {
        if (appState.currentExam) {
            switchView('exam');
        } else {
            loadAndStartMatkul(appState.selectedMatkul, true);
        }
    });
    elements.tabNavBank.addEventListener('click', () => {
        if (appState.questionBank.length > 0) {
            renderBankView();
            switchView('bank');
        } else {
            loadAndStartMatkul(appState.selectedMatkul, false);
        }
    });
    elements.tabNavGoals.addEventListener('click', () => {
        if (appState.currentExam && appState.examEndTime) {
            switchView('result');
        } else {
            alert('Belum ada riwayat hasil ujian. Silakan selesaikan 1 sesi latihan terlebih dahulu!');
        }
    });

    // ==============================================================
    // HELPER FUNCTIONS
    // ==============================================================
    function escapeHtml(t) {
        if (!t) return '';
        const m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
        return t.replace(/[&<>"']/g, c => m[c]);
    }

    function shuffleArray(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function padZero(n) {
        return n < 10 ? '0' + n : n;
    }
});
