import { create } from 'zustand';

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image_url: string;
  rating: number;
  review_count: number;
  tags: string[];
  stock: number;
  created_at: string;
}

interface ProductStore {
  products: Product[];
  setProducts: (products: Product[]) => void;
  filteredCategory: string | null;
  setFilteredCategory: (category: string | null) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

export const useProductStore = create<ProductStore>((set) => ({
  products: [],
  setProducts: (products) => set({ products }),
  filteredCategory: null,
  setFilteredCategory: (category) => set({ filteredCategory: category }),
  searchTerm: '',
  setSearchTerm: (term) => set({ searchTerm: term }),
}));
