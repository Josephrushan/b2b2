import { Injectable, signal, inject } from '@angular/core';
import { AccountDetails, UserProfile, Address } from '../models/account.model';
import { FirebaseService } from './firebase.service';
import { doc, getDoc, setDoc } from 'firebase/firestore';

@Injectable({
  providedIn: 'root',
})
export class AccountService {
  private firebase = inject(FirebaseService);

  accountDetails = signal<AccountDetails | null>(null);
  userProfile = signal<UserProfile | null>(null);
  
  async loadUser(uid: string): Promise<void> {
    const userDocRef = doc(this.firebase.firestore, 'users', uid);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      const data = docSnap.data();

      const defaultAddress: Address = {
        companyName: '',
        contactName: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        whatsapp: '',
      };

      this.accountDetails.set({
        shipping: data['shipping'] || defaultAddress,
        billing: data['billing'] || defaultAddress,
        billingSameAsShipping: data['billingSameAsShipping'] ?? true,
      });
      this.userProfile.set({
        contactName: data['contactName'] || '',
        email: data['email'] || '',
      });
    }
  }
  
  clearUser(): void {
    this.accountDetails.set(null);
    this.userProfile.set(null);
  }

  async createUserDocument(uid: string, email: string, details: Partial<AccountDetails>): Promise<void> {
    const userDocRef = doc(this.firebase.firestore, 'users', uid);
    const initialProfile: UserProfile = {
      email,
      contactName: details.shipping?.contactName ?? ''
    };
    
    await setDoc(userDocRef, {
      ...initialProfile,
      ...details
    });
  }

  async updateAccountDetails(uid: string, details: AccountDetails): Promise<void> {
    const userDocRef = doc(this.firebase.firestore, 'users', uid);
    await setDoc(userDocRef, {
        shipping: details.shipping,
        billing: details.billing,
        billingSameAsShipping: details.billingSameAsShipping
    }, { merge: true });
  }

  async updateUserProfile(uid: string, profile: UserProfile): Promise<void> {
    const userDocRef = doc(this.firebase.firestore, 'users', uid);
    await setDoc(userDocRef, {
        contactName: profile.contactName,
        email: profile.email // Note: This only updates Firestore, not Firebase Auth email
    }, { merge: true });
  }
}