import { db, auth } from '../firebase-init.js';
import { collection, getDocs, doc, updateDoc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const tbody = document.getElementById("userTableBody");

async function loadUsers() {
    const querySnapshot = await getDocs(collection(db, "users"));
    tbody.innerHTML = "";
    
    querySnapshot.forEach((docSnap) => {
        const user = docSnap.data();
        const row = document.createElement("tr");
        
        row.innerHTML = `
            <td>${user.fullName}</td>
            <td>${user.email}</td>
            <td><span class="role-badge role-${user.role}">${user.role}</span></td>
            <td class="action-cell"></td>
        `;

        const actionCell = row.querySelector(".action-cell");

        // Logic for Promotion/Demotion
        if (user.role !== 'admin') {
            const btn = document.createElement("button");
            btn.innerText = "Promote to Admin";
            btn.onclick = () => updateRole(docSnap.id, "admin");
            actionCell.appendChild(btn);
        } else {
            const btn = document.createElement("button");
            btn.innerText = "Demote to User";
            btn.style.background = "linear-gradient(135deg, #C9575A 0%, #8F2E30 130%)"; // red gradient for demote
            btn.style.color = "white";
            btn.onclick = () => updateRole(docSnap.id, "user");
            actionCell.appendChild(btn);
        }
        tbody.appendChild(row);
    });
}

// Combined function to handle both roles
async function updateRole(uid, newRole) {
    const actionName = newRole === 'admin' ? 'Promote' : 'Demote';
    
    const result = await Swal.fire({
        title: `${actionName} User?`,
        text: `Are you sure you want to change this user's role to ${newRole}?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: `Yes, ${actionName}`
    });

    if (result.isConfirmed) {
        try {
            await updateDoc(doc(db, "users", uid), { role: newRole });
            Swal.fire("Success!", `User is now a ${newRole}.`, "success");
            loadUsers();
        } catch (e) {
            Swal.fire("Error", e.message, "error");
        }
    }
}

document.getElementById("logoutBtn").addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "../auth/login.html";
});

loadUsers();