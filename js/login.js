import { auth, db } from './firebase-init.js';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

// --- LOGIN LOGIC ---
document.getElementById('loginBtn').addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    if (!email || !password) {
        Swal.fire("Incomplete", "Please enter both email and password.", "info");
        return;
    }

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 1. Check if email is verified
        if (!user.emailVerified) {
            await auth.signOut();
            Swal.fire({
                title: "Not Verified",
                text: "Please check your Gmail and verify your account first.",
                icon: "warning"
            });
            return;
        }

        // 2. Fetch user role
        const userDoc = await getDoc(doc(db, "users", user.uid));
        
        if (userDoc.exists()) {
            const role = userDoc.data().role;
            Swal.fire("Success", "Welcome back!", "success").then(() => {
                window.location.href = role === 'admin' ? "views/admin/dashboard.html" : "views/user/dashboard.html";
            });
        } else {
            Swal.fire("Error", "User profile not found in database.", "error");
        }
    } catch (error) {
        Swal.fire("Login Failed", error.message, "error");
    }
});

// --- FORGOT PASSWORD LOGIC ---
document.getElementById('forgotPasswordLink').addEventListener('click', async (e) => {
    e.preventDefault();

    const { value: email } = await Swal.fire({
        title: 'Reset Password',
        input: 'email',
        inputLabel: 'Enter your registered email',
        inputPlaceholder: 'email@example.com',
        showCancelButton: true,
        confirmButtonText: 'Send Reset Link'
    });

    if (email) {
        try {
            await sendPasswordResetEmail(auth, email);
            Swal.fire("Check Email", "Password reset instructions have been sent to your Gmail.", "success");
        } catch (error) {
            Swal.fire("Error", error.message, "error");
        }
    }
});