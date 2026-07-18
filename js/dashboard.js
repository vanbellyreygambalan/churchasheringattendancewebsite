import { auth, db } from './firebase-init.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import {
    doc, getDoc, collection, query, where, orderBy, limit,
    getDocs, addDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

const userNameEl = document.getElementById('userName');
const sessionStatusEl = document.getElementById('sessionStatus');
const markBtn = document.getElementById('markAttendanceBtn');
const eventsListEl = document.getElementById('eventsList');

let countdownTimer = null;
let currentUser = null;
let currentSession = null; // { id, title, expiresAt }

// --- Auth guard: this page requires a signed-in user ---
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "../auth/login.html";
        return;
    }
    currentUser = user;

    // Pull the display name from the user's profile doc
    try {
        const userSnap = await getDoc(doc(db, "users", user.uid));
        userNameEl.textContent = userSnap.exists() ? userSnap.data().fullName : user.email;
    } catch (e) {
        userNameEl.textContent = user.email;
    }

    loadActiveSession();
    loadUpcomingEvents();
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = "../auth/index.html";
});

// --- Find the most recent active_attendance session and watch its clock ---
async function loadActiveSession() {
    try {
        const q = query(
            collection(db, "active_attendance"),
            orderBy("createdAt", "desc"),
            limit(1)
        );
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            showNoSession();
            return;
        }

        const docSnap = snapshot.docs[0];
        const d = docSnap.data();
        const expiresAt = d.expiresAt.toDate();

        if (!d.isActive || new Date() >= expiresAt) {
            showNoSession();
            return;
        }

        currentSession = { id: docSnap.id, title: d.title, expiresAt };
        const alreadyMarked = await hasAlreadyMarked(docSnap.id);

        if (alreadyMarked) {
            showAlreadyMarked(d.title);
        } else {
            showOpenSession(d.title, expiresAt);
        }
    } catch (e) {
        sessionStatusEl.innerHTML = `<p class="session-empty">Could not load session status: ${e.message}</p>`;
    }
}

async function hasAlreadyMarked(sessionId) {
    const q = query(
        collection(db, "attendance"),
        where("sessionId", "==", sessionId),
        where("uid", "==", currentUser.uid)
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
}

function showNoSession() {
    sessionStatusEl.classList.add('is-closed');
    sessionStatusEl.innerHTML = `<p class="session-empty">No attendance session is open right now. Check back once ushering starts.</p>`;
    markBtn.disabled = true;
    markBtn.textContent = "Mark My Attendance";
}

function showAlreadyMarked(title) {
    if (countdownTimer) clearInterval(countdownTimer);
    sessionStatusEl.classList.remove('is-closed');
    sessionStatusEl.innerHTML = `
        <p class="session-name">${title}</p>
        <p class="session-marked">✓ You're marked present for this session.</p>
    `;
    markBtn.disabled = true;
    markBtn.textContent = "Attendance Marked";
}

function showOpenSession(title, expiresAt) {
    sessionStatusEl.classList.remove('is-closed');
    sessionStatusEl.innerHTML = `
        <p class="session-name">${title}</p>
        <p class="session-timer" id="sessionTimer">Calculating time left…</p>
    `;
    markBtn.disabled = false;
    markBtn.textContent = "Mark My Attendance";

    if (countdownTimer) clearInterval(countdownTimer);
    updateCountdown(expiresAt);
    countdownTimer = setInterval(() => updateCountdown(expiresAt), 1000);
}

function updateCountdown(expiresAt) {
    const timerEl = document.getElementById('sessionTimer');
    if (!timerEl) return;

    const msLeft = expiresAt.getTime() - Date.now();
    if (msLeft <= 0) {
        clearInterval(countdownTimer);
        showNoSession();
        return;
    }

    const totalSeconds = Math.floor(msLeft / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    const pad = (n) => String(n).padStart(2, '0');

    timerEl.textContent = h > 0
        ? `Closes in ${h}:${pad(m)}:${pad(s)}`
        : `Closes in ${pad(m)}:${pad(s)}`;
}

// --- Load the next few upcoming fellowship events ---
async function loadUpcomingEvents() {
    try {
        const q = query(
            collection(db, "events"),
            orderBy("eventDate", "asc")
        );
        const snapshot = await getDocs(q);

        const now = new Date();
        const upcoming = snapshot.docs
            .map(d => ({ id: d.id, ...d.data(), eventDate: d.data().eventDate.toDate() }))
            .filter(e => e.eventDate >= now)
            .slice(0, 5);

        if (upcoming.length === 0) {
            eventsListEl.innerHTML = `<p class="events-empty">No upcoming events right now — check back soon.</p>`;
            return;
        }

        const monthFmt = new Intl.DateTimeFormat('en', { month: 'short' });
        const timeFmt = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' });

        eventsListEl.innerHTML = upcoming.map(e => `
            <div class="event-item">
                <div class="event-date-badge">
                    <span class="event-month">${monthFmt.format(e.eventDate).toUpperCase()}</span>
                    <span class="event-day">${e.eventDate.getDate()}</span>
                </div>
                <div class="event-details">
                    <p class="event-title">${e.title}</p>
                    <p class="event-meta">${timeFmt.format(e.eventDate)}${e.location ? ' · ' + e.location : ''}</p>
                </div>
            </div>
        `).join('');
    } catch (e) {
        eventsListEl.innerHTML = `<p class="events-empty">Could not load events: ${e.message}</p>`;
    }
}

// --- Mark attendance for the current open session ---
markBtn.addEventListener('click', async () => {
    if (!currentSession) return;

    markBtn.disabled = true;
    markBtn.textContent = "Marking…";

    try {
        await addDoc(collection(db, "attendance"), {
            sessionId: currentSession.id,
            uid: currentUser.uid,
            userName: userNameEl.textContent,
            timestamp: new Date()
        });
        Swal.fire("Marked!", `You're checked in for ${currentSession.title}.`, "success");
        showAlreadyMarked(currentSession.title);
    } catch (e) {
        Swal.fire("Error", e.message, "error");
        markBtn.disabled = false;
        markBtn.textContent = "Mark My Attendance";
    }
});