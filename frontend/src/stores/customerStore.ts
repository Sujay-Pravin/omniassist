import { create } from 'zustand';

export interface Customer {
  id: string;
  full_name: string;
  username: string;
  email?: string;
  customer_category?: string;
  lifetime_value: number;
}

interface CustomerStore {
  customer: Customer | null;
  setCustomer: (customer: Customer) => void;
  logout: () => void;
}

// Default seeded customer for demo
const DEFAULT_CUSTOMER: Customer = {
  id: '238b8094-c999-4937-89b9-098dbacda3fc',
  full_name: 'John Gaming Enthusiast',
  username: 'john_gamer',
  customer_category: 'Gaming',
  lifetime_value: 2500,
};

export const useCustomerStore = create<CustomerStore>((set) => ({
  customer: DEFAULT_CUSTOMER,
  setCustomer: (customer) => set({ customer }),
  logout: () => set({ customer: null }),
}));
