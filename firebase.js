import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCsrOBPG1WGPz61eMOzOBFjDHuhhK0MD_A",
  authDomain: "ssetroupeguide.firebaseapp.com",
projectId: "ssetroupeguide",
storageBucket: "ssetroupeguide.firebasestorage.app",
messagingSenderId: "85038912001",
appId: "1:85038912001:web:62cd38e58f9a9de7c62600",
measurementId: "G-ZT8BY6XMM3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
