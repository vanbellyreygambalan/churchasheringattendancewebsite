import { db, auth } from '../firebase-init.js';
import { collection, addDoc, getDocs, getDoc, query, orderBy, updateDoc, doc, where } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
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