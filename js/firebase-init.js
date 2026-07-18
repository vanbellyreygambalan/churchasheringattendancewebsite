import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

 const firebaseConfig = {
    apiKey: "AIzaSyBTE_zxOR2kE2qRrrps5IERZ-qgITCdcN8",
    authDomain: "christgracecenteredfello-ccf40.firebaseapp.com",
    projectId: "christgracecenteredfello-ccf40",
    storageBucket: "christgracecenteredfello-ccf40.firebasestorage.app",
    messagingSenderId: "441840502284",
    appId: "1:441840502284:web:ce9b102ad18053ac8ad029",
    measurementId: "G-L4G437X56L"
  };

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);