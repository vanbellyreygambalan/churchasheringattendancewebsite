import { db, auth } from '../firebase-init.js';
import {
    collection, addDoc, getDocs, query, orderBy, deleteDoc, doc
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const modal = document.getElementById("eventModal");
const tbody = document.getElementById("eventBody");

// Modal UI Logic
document.getElementById("openModalBtn").onclick = () => modal.style.display = "block";
document.getElementById("closeModalBtn").onclick = () => modal.style.display = "none";

// Create Event
document.getElementById('createEventBtn').addEventListener('click', async () => {
    const title = document.getElementById('eventTitle').value.trim();
    const dateVal = document.getElementById('eventDate').value;   // "YYYY-MM-DD"
    const timeVal = document.getElementById('eventTime').value;   // "HH:MM"
    const location = document.getElementById('eventLocation').value.trim();
    const notes = document.getElementById('eventNotes').value.trim();

    if (!title) { Swal.fire("Error", "Please enter a title", "error"); return; }
    if (!dateVal) { Swal.fire("Error", "Please choose a date", "error"); return; }

    // Combine date + time into one Date object. Default to 9:00 AM if no time given.
    const eventDate = timeVal
        ? new Date(`${dateVal}T${timeVal}`)
        : new Date(`${dateVal}T09:00`);

    try {
        await addDoc(collection(db, "events"), {
            title,
            eventDate,
            location: location || null,
            notes: notes || null,
            createdAt: new Date()
        });
        Swal.fire("Success", "Event saved", "success");
        clearForm();
        modal.style.display = "none";
        loadEvents();
    } catch (e) { Swal.fire("Error", e.message, "error"); }
});

function clearForm() {
    document.getElementById('eventTitle').value = "";
    document.getElementById('eventDate').value = "";
    document.getElementById('eventTime').value = "";
    document.getElementById('eventLocation').value = "";
    document.getElementById('eventNotes').value = "";
}

// Delete Event
window.deleteEvent = async (id, title) => {
    const result = await Swal.fire({
        title: `Delete "${title}"?`,
        text: "This cannot be undone.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, delete'
    });

    if (result.isConfirmed) {
        try {
            await deleteDoc(doc(db, "events", id));
            Swal.fire("Deleted", "The event has been removed.", "success");
            loadEvents();
        } catch (e) {
            Swal.fire("Error", e.message, "error");
        }
    }
};

async function loadEvents() {
    const q = query(collection(db, "events"), orderBy("eventDate", "asc"));
    const snapshot = await getDocs(q);
    tbody.innerHTML = "";

    if (snapshot.empty) {
        tbody.innerHTML = `<tr><td colspan="4">No events yet — add the first one above.</td></tr>`;
        return;
    }

    snapshot.forEach(docSnap => {
        const d = docSnap.data();
        const eventDate = d.eventDate.toDate();
        const isPast = new Date() > eventDate;
        const statusClass = isPast ? "status-closed" : "status-active";
        const statusLabel = isPast ? "Past" : "Upcoming";

        tbody.innerHTML += `<tr>
            <td>
                <span class="session-link">${d.title}</span>
                <span class="status-badge ${statusClass}">${statusLabel}</span>
            </td>
            <td>${eventDate.toLocaleString()}</td>
            <td>${d.location || '—'}</td>
            <td>
                <div class="session-actions">
                    <button class="btn-danger" onclick="deleteEvent('${docSnap.id}', '${d.title.replace(/'/g, "\\'")}')">Delete</button>
                </div>
            </td>
        </tr>`;
    });
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "../auth/login.html";
});

loadEvents();