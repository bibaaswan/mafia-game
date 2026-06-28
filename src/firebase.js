import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAXDrr1V-DS14sKdav-mvs2oxfM-trsPYU",
  authDomain: "mafia-game-b23d7.firebaseapp.com",
  projectId: "mafia-game-b23d7",
  storageBucket: "mafia-game-b23d7.firebasestorage.app",
  messagingSenderId: "261633045357",
  appId: "1:261633045357:web:f048a5ed321462e950a064"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);