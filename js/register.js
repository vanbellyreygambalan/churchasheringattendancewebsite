import { auth, db } from './firebase-init.js'; 
import { createUserWithEmailAndPassword, sendEmailVerification } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { doc, setDoc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";

document.getElementById('registerBtn').addEventListener('click', async () => {
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const message = document.getElementById('message');

    if (!fullName || !email || !password) {
        message.innerText = "Please fill in all fields.";
        return;
    }

    try {
        // 1. Create the user
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 2. Send verification email
        await sendEmailVerification(user);

        // 3. Save additional user data to Firestore
        await setDoc(doc(db, "users", user.uid), {
            fullName: fullName,
            email: email,
            role: "user",
            createdAt: new Date()
        });

        // 4. SweetAlert notification
        Swal.fire({
            title: "Verification Sent!",
            text: "Please verify your Gmail account to continue.",
            icon: "warning",
            confirmButtonText: "Okay",
            confirmButtonColor: "#3085d6"
        }).then((result) => {
            if (result.isConfirmed) {
                // Redirect immediately after clicking "Okay"
                window.location.href = "../../index.html";
            }
        });

    } catch (error) {
        message.innerText = "Error: " + error.message;
    }
});