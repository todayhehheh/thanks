// Gratitude Journal - Firebase & Enhanced Logic

// --- Firebase Config ---
const firebaseConfig = {
    apiKey: "AIzaSyC1EpfFqPUHpOkE29Xm_BJcRr2jf7OHmbY",
    authDomain: "thanks-dd24c.firebaseapp.com",
    projectId: "thanks-dd24c",
    storageBucket: "thanks-dd24c.firebasestorage.app",
    messagingSenderId: "874463386064",
    appId: "1:874463386064:web:b24d680cfc2aa1591f81d5"
};

// Initialize Firebase (Compat)
if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    var db = firebase.firestore();
} else {
    console.error("Firebase SDK not loaded");
}

// --- State ---
const userState = {
    name: localStorage.getItem('grace_username') || '',
    dailyData: null
};

// --- DOM Elements ---
const tabs = document.querySelectorAll('.tab-item');
const sections = document.querySelectorAll('.section');
const toast = document.getElementById('toast');

// Modal Elements
const writeModal = document.getElementById('writeModal');
const settingsModal = document.getElementById('settingsModal');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    setupEventListeners();
});

function initApp() {
    // 1. Initial Name Check
    if (!userState.name) {
        settingsModal.showModal();
    }

    // 2. Load Daily Content
    loadVerseOfDay();

    // 3. Setup Bible
    if (typeof bibleChapterCounts !== 'undefined') {
        loadBibleOptions();
    }

    // 4. Load Library (Firebase Listener)
    subscribeLibrary();

    // 5. Default Tab (Force Journal)
    switchTab('journal');

    // 6. Dynamic Greeting
    updateGreeting();
}

function updateGreeting() {
    const name = userState.name || '그대';
    const hour = new Date().getHours();
    let msg = '';

    const greetings = {
        dawn: [ // 05 - 08
            `${name}님,<br>평안한 새벽입니다 🕊️`,
            `${name}님,<br>오늘 하루도 주님과 함께 시작해요.`,
            `새 아침의 은혜가<br>${name}님께 가득하기를.`
        ],
        morning: [ // 09 - 11
            `${name}님,<br>상쾌한 아침이에요 ☀️`,
            `${name}님,<br>오늘도 기쁨이 넘치는 하루 되세요!`,
            `활기찬 하루 시작해볼까요,<br>${name}님?`
        ],
        afternoon: [ // 12 - 17
            `${name}님,<br>오후도 힘내세요! 🌿`,
            `${name}님,<br>잠시 하늘 한 번 보는 여유를 가져보세요.`,
            `나른한 오후,<br>주님의 평안이 함께 하기를.`
        ],
        evening: [ // 18 - 21
            `${name}님,<br>오늘 하루도 정말 고생 많으셨어요 🌙`,
            `${name}님,<br>수고한 당신에게 평안을 빕니다.`,
            `오늘 있었던 감사한 일들을<br>떠올려볼까요?`
        ],
        night: [ // 22 - 04
            `${name}님,<br>편안한 밤 보내세요 ⭐️`,
            `${name}님,<br>오늘 하루의 걱정은 주님께 맡겨요.`,
            `고요한 밤,<br>당신의 마음에 쉼이 깃들기를.`
        ]
    };

    let target = greetings.night; // Default to night (safe fallback)

    if (hour >= 5 && hour < 9) target = greetings.dawn;
    else if (hour >= 9 && hour < 12) target = greetings.morning;
    else if (hour >= 12 && hour < 18) target = greetings.afternoon;
    else if (hour >= 18 && hour < 22) target = greetings.evening;
    else target = greetings.night; // 22:00 ~ 04:59

    // Random Pick
    msg = target[Math.floor(Math.random() * target.length)];

    const el = document.getElementById('greetingMessage');
    if (el) el.innerHTML = msg;
}

function setupEventListeners() {
    // Tabs
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            switchTab(tab.dataset.target);
        });
    });

    // Write Feature
    document.getElementById('btnOpenWrite').addEventListener('click', openWriteModal);
    document.getElementById('btnCloseWrite').addEventListener('click', () => writeModal.close());
    document.getElementById('btnSaveJournal').addEventListener('click', saveJournalFromModal);

    // Settings
    document.getElementById('btnSettings').addEventListener('click', () => {
        document.getElementById('settingsNameInput').value = userState.name;
        settingsModal.showModal();
    });
    document.getElementById('btnCloseSettings').addEventListener('click', () => settingsModal.close());
    document.getElementById('btnSaveSettings').addEventListener('click', saveSettings);

    // Bible Navigation
    document.getElementById('selBook').addEventListener('change', updateChapterOptions);
    document.getElementById('selChapter').addEventListener('change', renderBibleText);

    // Backdrop Click Close (UX Improvement)
    writeModal.addEventListener('click', (e) => {
        if (e.target === writeModal) writeModal.close();
    });
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) settingsModal.close();
    });
}

// --- Tab Logic ---
function switchTab(targetId) {
    // 1. Update Buttons
    tabs.forEach(t => t.classList.toggle('active', t.dataset.target === targetId));

    // 2. Update Sections (Explicit display toggling)
    sections.forEach(s => {
        if (s.id === `section-${targetId}`) {
            s.classList.add('active');
            s.style.display = 'block'; // Force display
        } else {
            s.classList.remove('active');
            s.style.display = 'none'; // Force hide
        }
    });
}

// --- Daily Logic ---
function loadVerseOfDay() {
    const data = (typeof bibleData !== 'undefined') ? bibleData : [];
    if (data.length === 0) return;

    // Pseudo-random index based on Date
    const today = new Date().toDateString();
    let hash = 0;
    for (let i = 0; i < today.length; i++) hash = today.charCodeAt(i) + ((hash << 5) - hash);
    const index = Math.abs(hash) % data.length;

    userState.dailyData = data[index]; // Store for modal use

    // UI Update
    // Image
    const imgEl = document.getElementById('dailyImage');
    imgEl.src = `images/${userState.dailyData.image}`;
    imgEl.onerror = () => imgEl.src = 'https://source.unsplash.com/600x400/?nature,morning';

    // Verse
    document.getElementById('todayVerse').innerHTML = userState.dailyData.verse.replace(/\n/g, '<br>');
    document.getElementById('todaySource').textContent = userState.dailyData.source || '';
}

// --- Write Modal Logic ---
function openWriteModal() {
    const questionText = userState.dailyData ? userState.dailyData.question : "오늘 감사한 일은 무엇인가요?";
    document.getElementById('modalQuestionText').innerText = questionText;
    document.getElementById('journalInput').value = ""; // Clear
    writeModal.showModal();
}

function saveJournalFromModal() {
    const content = document.getElementById('journalInput').value.trim();
    if (!content) {
        showToast("내용을 적어주세요!");
        return;
    }

    const entry = {
        date: new Date().toISOString(),
        name: userState.name || '익명', // Add Name
        verse: userState.dailyData ? userState.dailyData.verse.split('\n')[0] : '오늘의 말씀',
        content: content,
        timestamp: Date.now() // for sorting
    };

    // Firebase Save
    if (db) {
        db.collection("journals").add(entry)
            .then(() => {
                writeModal.close();
                showToast("소중한 기록이 저장되었어요 🌷");
                // Tab switch handled by listener update usually, but we force switch
                setTimeout(() => switchTab('library'), 500);
            })
            .catch((error) => {
                console.error("Error adding document: ", error);
                showToast("저장에 실패했어요 😢");
            });
    } else {
        // Fallback to LocalStorage
        const library = JSON.parse(localStorage.getItem('grace_library')) || [];
        library.unshift({ ...entry, id: Date.now() });
        localStorage.setItem('grace_library', JSON.stringify(library));
        renderLibraryLocal();
        writeModal.close();
        showToast("기기에 저장되었어요 (오프라인)");
        setTimeout(() => switchTab('library'), 500);
    }
}

// --- Bible Logic ---
function loadBibleOptions() {
    const selBook = document.getElementById('selBook');
    const books = Object.keys(bibleChapterCounts);
    selBook.innerHTML = books.map(b => `<option value="${b}">${b}</option>`).join('');
    updateChapterOptions();
}

function updateChapterOptions() {
    const book = document.getElementById('selBook').value;
    const count = bibleChapterCounts[book];
    const selChapter = document.getElementById('selChapter');
    let html = '';
    for (let i = 1; i <= count; i++) html += `<option value="${i}">${i}장</option>`;
    selChapter.innerHTML = html;
    renderBibleText();
}

function renderBibleText() {
    if (typeof rawData === 'undefined') return;

    const bookName = document.getElementById('selBook').value;
    const chapter = document.getElementById('selChapter').value;
    const viewer = document.getElementById('bibleViewer');

    // Reverse Map for Abbr
    const bookToAbbr = {};
    for (let [k, v] of Object.entries(bibleAbbrMap)) bookToAbbr[v] = k;
    const abbr = bookToAbbr[bookName];
    const searchKey = `${abbr}${chapter}:`;

    // Simple Parsing
    const regex = new RegExp(`^${searchKey}.*`, 'gm');
    const matches = rawData.match(regex);

    if (!matches || matches.length === 0) {
        viewer.innerHTML = '<div style="text-align:center; padding:20px; color:#999">내용을 불러올 수 없습니다.</div>';
        return;
    }

    const html = matches.map(line => {
        const firstSpace = line.indexOf(' ');
        const content = line.substring(firstSpace + 1);
        const refObj = line.substring(0, firstSpace);
        const verseNum = refObj.split(':')[1];

        return `
            <div class="bible-verse-item" onclick="copyText('${content}')">
                <span class="verse-num">${verseNum}</span>
                <span class="verse-content-text">${content}</span>
            </div>
        `;
    }).join('');

    viewer.innerHTML = html;
}

// --- Library Logic (Firebase) ---
function subscribeLibrary() {
    if (!db) {
        renderLibraryLocal();
        return;
    }

    // Realtime Listener
    db.collection("journals").orderBy("timestamp", "desc")
        .onSnapshot((querySnapshot) => {
            const logs = [];
            querySnapshot.forEach((doc) => {
                logs.push({ id: doc.id, ...doc.data() });
            });
            renderLibraryUI(logs);
        }, (error) => {
            console.log("Error getting documents: ", error);
            // Fallback to local if permission denied or error
            renderLibraryLocal();
        });
}

function renderLibraryLocal() {
    const logs = JSON.parse(localStorage.getItem('grace_library')) || [];
    renderLibraryUI(logs);
}

function renderLibraryUI(logs) {
    const list = document.getElementById('libraryList');
    document.getElementById('libraryCount').textContent = `${logs.length}권`;

    if (logs.length === 0) {
        list.innerHTML = `<div style="text-align:center; padding:50px; color:#AAA;">아직 기록이 없어요.<br>오늘의 은혜를 기록해보세요.</div>`;
        return;
    }

    list.innerHTML = logs.map(log => {
        const d = new Date(log.date);
        const dateStr = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`;
        return `
            <div class="card journal-card">
                <div class="journal-header" style="margin-bottom:10px;">
                    <span class="journal-date">${dateStr}</span>
                    <button class="delete-btn" onclick="deleteEntry('${log.id}')">&times;</button>
                </div>
                <div class="journal-text">${log.content}</div>
                <div style="font-size:0.85rem; color:#999; border-top:1px dashed #EEE; padding-top:8px;">${log.verse}</div>
            </div>
        `;
    }).join('');
}

// --- Common Utils ---
window.deleteEntry = (id) => {
    if (!confirm("삭제하시겠습니까? (복구할 수 없어요)")) return;

    if (db && typeof id === 'string') { // Firestore ID is string
        db.collection("journals").doc(id).delete().then(() => {
            showToast("삭제되었습니다.");
        }).catch((error) => {
            console.error("Error removing document: ", error);
            showToast("삭제 실패");
        });
    } else {
        // LocalStorage fallback
        const logs = JSON.parse(localStorage.getItem('grace_library')) || [];
        const newLogs = logs.filter(l => l.id != id); // loose comparison for number vs string
        localStorage.setItem('grace_library', JSON.stringify(newLogs));
        renderLibraryLocal();
        showToast("삭제되었습니다.");
    }
};

window.copyText = (txt) => {
    navigator.clipboard.writeText(txt);
    showToast("복사되었습니다 ✨");
};

function saveSettings() {
    const val = document.getElementById('settingsNameInput').value;
    if (val) {
        localStorage.setItem('grace_username', val);
        userState.name = val;
        updateGreeting(); // Update immediately
        settingsModal.close();
        showToast("저장되었습니다.");
    }
}
window.saveSettings = saveSettings;

function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}
