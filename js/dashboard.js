import { auth, db } from './firebase-init.js';
import { doc, getDoc, collection, addDoc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

const userNameDisplay = document.getElementById("userName");
const markAttendanceBtn = document.getElementById("markAttendanceBtn");
const logoutBtn = document.getElementById("logoutBtn");

// 1. Auth State Check
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const docSnap = await getDoc(doc(db, "users", user.uid));
        if (docSnap.exists()) {
            userNameDisplay.innerText = docSnap.data().fullName;
        }
    } else {
        window.location.href = "../auth/login.html";
    }
});

// 2. Mark Attendance with SweetAlert
markAttendanceBtn.addEventListener('click', async () => {
    try {
        await addDoc(collection(db, "attendance"), {
            uid: auth.currentUser.uid,
            name: userNameDisplay.innerText,
            timestamp: new Date()
        });
        
        Swal.fire({
            title: "Success!",
            text: "Attendance marked successfully.",
            icon: "success",
            confirmButtonColor: "#3085d6"
        });
    } catch (e) {
        Swal.fire("Error", "Could not mark attendance: " + e.message, "error");
    }
});

// 3. Logout
logoutBtn.addEventListener('click', async () => {
    const result = await Swal.fire({
        title: 'Are you sure?',
        text: "You will be logged out of your account.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes, Logout'
    });

    if (result.isConfirmed) {
        await signOut(auth);
        window.location.href = "../auth/login.html";
    }
});