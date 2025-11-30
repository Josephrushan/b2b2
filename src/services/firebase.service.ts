import { Injectable, signal } from '@angular/core';
import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

// --- IMPORTANT ---
// Replace the placeholder values below with your actual Firebase project configuration.
// You can find this in your Firebase project settings under "General".
const firebaseConfig = {
  apiKey: "AIzaSyBMOfeEqFQP2cVxS5KlN3-3-l4BD-bnqO8",
  authDomain: "wholesale-ce108.firebaseapp.com",
  projectId: "wholesale-ce108",
  storageBucket: "wholesale-ce108.appspot.com",
  messagingSenderId: "910878985394",
  appId: "1:910878985394:web:221d6441141bc377d58dab"
};

@Injectable({
  providedIn: 'root',
})
export class FirebaseService {
  private app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  isConfigured = signal(true);

  constructor() {
    if (firebaseConfig.apiKey === "YOUR_API_KEY" || firebaseConfig.projectId === "YOUR_PROJECT_ID") {
      this.isConfigured.set(false);
      console.error("FIREBASE NOT CONFIGURED: Please update src/services/firebase.service.ts with your actual Firebase project credentials for the app to function correctly.");
    }
    this.app = initializeApp(firebaseConfig);
    this.auth = getAuth(this.app);
    this.firestore = getFirestore(this.app);
  }
}