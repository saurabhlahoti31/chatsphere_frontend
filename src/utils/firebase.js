import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAOe1eXUXAD6woIUbH6BoIi9sLVHU_Uiz8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "chat-website-1a071.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "chat-website-1a071",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "chat-website-1a071.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "159347602791",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:159347602791:web:f722548ed6f76a3de2ebc2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Configure Google Auth provider
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Google Sign-In pop-up helper
export const signInWithGooglePopup = () => signInWithPopup(auth, googleProvider);
