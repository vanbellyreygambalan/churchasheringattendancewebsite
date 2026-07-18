import { db, auth } from '../firebase-init.js';
import {
    collection, addDoc, getDocs, getDoc, query, orderBy, updateDoc, doc, where, deleteDoc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const modal = document.getElementById("attendanceModal");
const tbody = document.getElementById("sessionBody");

// Modal UI Logic
document.getElementById("openModalBtn").onclick = () => modal.style.display = "block";
document.getElementById("closeModalBtn").onclick = () => modal.style.display = "none";

// Create Session
document.getElementById('createAttendanceBtn').addEventListener('click', async () => {
    const title = document.getElementById('attendanceTitle').value.trim();
    const hours = parseInt(document.getElementById('hours').value) || 0;
    const minutes = parseInt(document.getElementById('minutes').value) || 0;

    if (!title) { Swal.fire("Error", "Please enter a title", "error"); return; }
    const expiryTime = new Date(Date.now() + (hours * 3600000) + (minutes * 60000));

    try {
        await addDoc(collection(db, "active_attendance"), {
            title, createdAt: new Date(), expiresAt: expiryTime, isActive: true
        });
        Swal.fire("Success", "Session Created", "success");
        modal.style.display = "none";
        loadSessions();
    } catch (e) { Swal.fire("Error", e.message, "error"); }
});

// View Details
window.viewAttendanceDetails = (id, title) => {
    window.location.href = `attendance-details.html?id=${id}&title=${encodeURIComponent(title)}`;
};

// Adjust Time
window.adjustTime = async (id) => {
    const { value: minutes } = await Swal.fire({
        title: 'Adjust Session Duration',
        html: 'Enter <b>positive</b> numbers to add time (e.g., 10),<br> or <b>negative</b> numbers to reduce time (e.g., -5).',
        input: 'number',
        inputPlaceholder: 'e.g., 10 or -5',
        showCancelButton: true,
        confirmButtonText: 'Update Time',
        inputValidator: (value) => {
            if (!value) return 'You need to enter a number!';
        }
    });

    if (minutes) {
        const sessionRef = doc(db, "active_attendance", id);
        const sessionSnap = await getDoc(sessionRef);
        const currentExpiry = sessionSnap.data().expiresAt.toDate();
        const newDate = new Date(currentExpiry.getTime() + (parseInt(minutes) * 60000));

        await updateDoc(sessionRef, { expiresAt: newDate });
        Swal.fire("Updated", "The session time has been adjusted.", "success");
        loadSessions();
    }
};

// Delete Session
window.deleteSession = async (id, title) => {
    const result = await Swal.fire({
        title: `Delete "${title}"?`,
        text: "This will also remove everyone's attendance records for this session. This cannot be undone.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, delete',
        confirmButtonColor: '#C9575A'
    });

    if (!result.isConfirmed) return;

    try {
        // 1. Delete any attendance records tied to this session
        const q = query(collection(db, "attendance"), where("sessionId", "==", id));
        const snapshot = await getDocs(q);
        await Promise.all(snapshot.docs.map(recordDoc => deleteDoc(recordDoc.ref)));

        // 2. Delete the session itself
        await deleteDoc(doc(db, "active_attendance", id));

        Swal.fire("Deleted", "The session and its attendance records have been removed.", "success");
        loadSessions();
    } catch (e) {
        Swal.fire("Error", e.message, "error");
    }
};

// Export CSV
window.exportToCSV = async (sessionId, title) => {
    const q = query(collection(db, "attendance"), where("sessionId", "==", sessionId));
    const snapshot = await getDocs(q);
    let csvContent = "data:text/csv;charset=utf-8,Name,Timestamp\n";
    snapshot.forEach(doc => {
        const d = doc.data();
        csvContent += `${d.userName},${d.timestamp.toDate().toLocaleString()}\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${title}_attendance.csv`);
    document.body.appendChild(link);
    link.click();
};

async function loadSessions() {
    const q = query(collection(db, "active_attendance"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    tbody.innerHTML = "";
    snapshot.forEach(doc => {
        const d = doc.data();
        const isExpired = new Date() > d.expiresAt.toDate();
        const statusClass = isExpired ? "status-closed" : "status-active";
        const statusLabel = isExpired ? "Closed" : "Active";

        tbody.innerHTML += `<tr>
            <td>
                <span class="session-link" onclick="viewAttendanceDetails('${doc.id}', '${d.title}')">${d.title}</span>
                <span class="status-badge ${statusClass}">${statusLabel}</span>
            </td>
            <td>${d.expiresAt.toDate().toLocaleString()}</td>
            <td>
                <div class="session-actions">
                    <button onclick="adjustTime('${doc.id}')">Adjust</button>
                    <button class="btn-accent" onclick="exportToCSV('${doc.id}', '${d.title}')">Export CSV</button>
                    <button class="btn-danger" onclick="deleteSession('${doc.id}', '${d.title.replace(/'/g, "\\'")}')">Delete</button>
                </div>
            </td>
        </tr>`;
    });
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "../../index.html";
});

loadSessions();