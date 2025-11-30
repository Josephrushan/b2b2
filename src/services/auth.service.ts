import { Injectable, signal, inject } from '@angular/core';
import { Router } from '@angular/router';
import { 
  Auth, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  createUserWithEmailAndPassword, 
  UserCredential,
  User,
  sendPasswordResetEmail,
  confirmPasswordReset,
  updatePassword
} from 'firebase/auth';
import { FirebaseService } from './firebase.service';
import { AccountService } from './account.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private accountService = inject(AccountService);
  private auth: Auth = this.firebaseService.auth;

  currentUser = signal<User | null>(null);
  isAuthenticated = signal<boolean>(false);
  isAdmin = signal<boolean>(false);
  isRestrictedAdmin = signal<boolean>(false);

  constructor() {
    onAuthStateChanged(this.auth, async (user) => {
      this.currentUser.set(user);
      if (user) {
        this.isAuthenticated.set(true);
        const idTokenResult = await user.getIdTokenResult();
        this.isAdmin.set(!!idTokenResult.claims['isAdmin']);
        this.isRestrictedAdmin.set(!!idTokenResult.claims['isRestrictedAdmin']);
        this.accountService.loadUser(user.uid);
      } else {
        this.isAuthenticated.set(false);
        this.isAdmin.set(false);
        this.isRestrictedAdmin.set(false);
        this.accountService.clearUser();
      }
    });
  }

  private mapAuthCodeToMessage(code: string): string {
    switch (code) {
      case 'auth/email-already-in-use':
        return 'This email address is already in use. Please try logging in or use a different email address.';
      case 'auth/invalid-email':
        return 'The email address you entered is not valid.';
      case 'auth/operation-not-allowed':
        return 'Sign-up with email and password is not enabled. Please contact support.';
      case 'auth/weak-password':
        return 'The password is too weak. Please use a stronger password.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'The email or password you entered is incorrect. Please double-check your credentials.';
      default:
        return 'An unexpected error occurred. Please try again later.';
    }
  }

  async login(email: string, password: string): Promise<{ success: boolean; error?: string }> {
    try {
      const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
      const idTokenResult = await userCredential.user.getIdTokenResult();
      
      if (idTokenResult.claims['isAdmin']) {
        this.router.navigate(['/admin']);
      } else {
        this.router.navigate(['/shop']);
      }
      return { success: true };
    } catch (error: any) {
      console.error("Firebase login error:", error);
      return { success: false, error: this.mapAuthCodeToMessage(error.code) };
    }
  }

  async signup(email: string, password: string): Promise<{ success: boolean; userCredential?: UserCredential; error?: string }> {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      return { success: true, userCredential };
    } catch(error: any) {
      console.error("Firebase signup error: ", error);
      return { success: false, error: this.mapAuthCodeToMessage(error.code) };
    }
  }

  async logout(): Promise<void> {
    try {
      await signOut(this.auth);
      this.router.navigate(['/login']);
    } catch (error) {
      console.error("Firebase logout error:", error);
    }
  }

  async sendPasswordResetEmail(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      await sendPasswordResetEmail(this.auth, email);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  async confirmPasswordReset(code: string, newPassword: string):Promise<{ success: boolean; error?: string }> {
    try {
      await confirmPasswordReset(this.auth, code, newPassword);
      return { success: true };
    } catch (error: any) {
      console.error("Password reset confirmation error", error);
      return { success: false, error: error.message };
    }
  }

  async updateUserPassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
     if (!this.auth.currentUser) {
      return { success: false, error: 'No authenticated user found.'};
    }
    try {
        await updatePassword(this.auth.currentUser, newPassword);
        return { success: true };
    } catch (error: any) {
        console.error("Password update error", error);
        return { success: false, error: 'Re-authentication required. Please log out and log back in.' };
    }
  }
}