import { create } from 'zustand';

export interface AIInsight {
  summary: string;
  predicted_category?: string;
  purchase_intent_score: number;
  engagement_score: number;
  churn_risk_score: number;
  generated_at: string;
}

interface InsightStore {
  insight: AIInsight | null;
  setInsight: (insight: AIInsight) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export const useInsightStore = create<InsightStore>((set) => ({
  insight: null,
  setInsight: (insight) => set({ insight }),
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
}));
