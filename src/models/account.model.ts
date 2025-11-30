export interface Address {
  companyName: string;
  contactName: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  whatsapp?: string;
}

export interface AccountDetails {
  shipping: Address;
  billing: Address;
  billingSameAsShipping: boolean;
}

export interface UserProfile {
  contactName: string;
  email: string;
}
