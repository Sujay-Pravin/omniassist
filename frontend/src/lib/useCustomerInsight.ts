import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCustomerStore } from '../stores/customerStore';
import { useInsightStore } from '../stores/insightStore';
import { apiClient } from './api';

export function useCustomerInsight() {
  const customer = useCustomerStore((state) => state.customer);
  const setInsight = useInsightStore((state) => state.setInsight);
  const setIsLoading = useInsightStore((state) => state.setIsLoading);
  const location = useLocation();

  useEffect(() => {
    if (!customer) return;

    const fetchInsight = async () => {
      setIsLoading(true);
      try {
        const insight = await apiClient.getCustomerInsight(customer.id);
        if (insight) {
          setInsight(insight);
        }
      } catch (error) {
        console.error('Error fetching insight:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInsight();
  }, [customer, setInsight, setIsLoading, location.pathname]);
}
