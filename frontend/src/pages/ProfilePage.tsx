import { useEffect, useState } from 'react';
import { useCustomerStore } from '../stores/customerStore';
import { useInsightStore } from '../stores/insightStore';
import { apiClient } from '../lib/api';

interface TimelineEvent {
  timestamp: string;
  relative_label: string;
  text: string;
  event_type: string;
}

export function ProfilePage() {
  const customer = useCustomerStore((state) => state.customer);
  const insight = useInsightStore((state) => state.insight);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleResetDatabase = async () => {
    if (!window.confirm("Are you absolutely sure you want to reset the database? This will clear all post-seed data!")) {
      return;
    }
    setResetting(true);
    try {
      await apiClient.resetDatabase();
      setResetSuccess(true);
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (err) {
      console.error('Error resetting database:', err);
      alert('Failed to reset database. Check console for details.');
      setResetting(false);
    }
  };

  useEffect(() => {
    const loadTimeline = async () => {
      if (!customer) return;
      try {
        const response = await apiClient.getCustomerHistory(customer.id);
        setTimeline(response.events || []);
      } catch (error) {
        console.error('Error loading timeline:', error);
      } finally {
        setLoading(false);
      }
    };

    loadTimeline();
  }, [customer]);

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'viewed_product': return '👁';
      case 'added_to_cart': return '🛒';
      case 'purchase_completed': return '✓';
      case 'searched_product': return '🔍';
      case 'store_visit': return '🏪';
      case 'ai_query': return '🤖';
      default: return '●';
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-24">
      <div className="max-w-4xl mx-auto px-6 py-16">
        {/* Profile Header */}
        <div className="neo-card p-6 md:p-8 bg-white shadow-[6px_6px_0_#1A1A1A] mb-8 animate-slide-in">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 border-3 border-[#1A1A1A] bg-[#FFE566] flex items-center justify-center text-3xl font-black shadow-[3px_3px_0_#1A1A1A]">
                {customer?.full_name?.charAt(0) || 'G'}
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-[#1A1A1A]">
                  {customer?.full_name}
                </h1>
                <p className="text-xs font-black text-[#6B7280] mt-0.5">
                  @{customer?.username}
                </p>
                <p className="text-xs font-bold text-[#6B7280] mt-2">
                  📧 {customer?.email || 'No email registered'}
                </p>
              </div>
            </div>
            <div className="sm:text-right bg-[#F7F4EB] border-2 border-[#1A1A1A] px-3 py-1.5 shadow-[2px_2px_0_#1A1A1A]">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#6B7280] block">
                Member Since
              </span>
              <span className="text-xs font-black text-[#1A1A1A]">
                Jan 2024
              </span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-4 md:gap-6 mb-8 animate-slide-in">
          {/* LTV */}
          <div className="neo-card p-4 text-center bg-[#FFE566] shadow-[4px_4px_0_#1A1A1A] hover:translate-y-[-1px] transition-transform">
            <span className="text-[10px] font-black uppercase text-[#1A1A1A]/80 tracking-wider block mb-1">
              Lifetime Value
            </span>
            <span className="text-lg md:text-2xl font-black text-[#1A1A1A]">
              ${customer?.lifetime_value}
            </span>
          </div>

          {/* Events Count */}
          <div className="neo-card p-4 text-center bg-[#FF6B9D] shadow-[4px_4px_0_#1A1A1A] hover:translate-y-[-1px] transition-transform">
            <span className="text-[10px] font-black uppercase text-[#1A1A1A]/80 tracking-wider block mb-1">
              Events Logged
            </span>
            <span className="text-lg md:text-2xl font-black text-white">
              {timeline.length}
            </span>
          </div>

          {/* Category Preference */}
          <div className="neo-card p-4 text-center bg-[#7EB6FF] shadow-[4px_4px_0_#1A1A1A] hover:translate-y-[-1px] transition-transform">
            <span className="text-[10px] font-black uppercase text-[#1A1A1A]/80 tracking-wider block mb-1">
              Fav Segment
            </span>
            <span className="text-xs md:text-sm font-black text-[#1A1A1A] truncate block mt-1">
              {customer?.customer_category}
            </span>
          </div>
        </div>

        {/* AI Insight */}
        {insight && (
          <div className="neo-card p-6 md:p-8 bg-white shadow-[6px_6px_0_#1A1A1A] mb-8 animate-slide-in">
            <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-3 border-[#1A1A1A]">
              AI Insight & Scorecard
            </h2>
            <div className="bg-[#F7F4EB] border-3 border-[#1A1A1A] p-4 shadow-[3px_3px_0_#1A1A1A] rounded mb-6">
              <span className="text-[10px] font-black uppercase text-[#6B7280] block mb-1">
                Executive Summary
              </span>
              <p className="text-sm font-semibold text-[#1A1A1A] leading-relaxed">
                {insight.summary}
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Purchase Intent */}
              <div>
                <div className="flex justify-between items-baseline mb-1.5">
                  <span className="text-xs font-black uppercase text-[#6B7280]">Intent</span>
                  <span className="text-xs font-black text-[#1A1A1A]">{Math.round(insight.purchase_intent_score * 100)}%</span>
                </div>
                <div className="neo-intent-bar">
                  <div
                    className="neo-intent-bar-fill bg-[#FFE566]"
                    style={{ width: `${insight.purchase_intent_score * 100}%` }}
                  />
                </div>
              </div>

              {/* Engagement */}
              <div>
                <div className="flex justify-between items-baseline mb-1.5">
                  <span className="text-xs font-black uppercase text-[#6B7280]">Engagement</span>
                  <span className="text-xs font-black text-[#1A1A1A]">{Math.round(insight.engagement_score * 100)}%</span>
                </div>
                <div className="neo-intent-bar">
                  <div
                    className="neo-intent-bar-fill bg-[#7AE8A3]"
                    style={{ width: `${insight.engagement_score * 100}%` }}
                  />
                </div>
              </div>

              {/* Churn Risk */}
              <div>
                <div className="flex justify-between items-baseline mb-1.5">
                  <span className="text-xs font-black uppercase text-[#6B7280]">Churn Risk</span>
                  <span className="text-xs font-black text-[#1A1A1A]">{Math.round(insight.churn_risk_score * 100)}%</span>
                </div>
                <div className="neo-intent-bar">
                  <div
                    className="neo-intent-bar-fill bg-[#FF6B9D]"
                    style={{ width: `${insight.churn_risk_score * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="neo-card p-6 md:p-8 bg-white shadow-[6px_6px_0_#1A1A1A] animate-slide-in">
          <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-6 pb-2 border-b-3 border-[#1A1A1A]">
            Activity Timeline
          </h2>
          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-3 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto mb-2" />
            </div>
          ) : timeline.length === 0 ? (
            <p className="text-sm font-bold text-[#6B7280] py-4">No activity logged yet.</p>
          ) : (
            <div className="space-y-1">
              {timeline.slice(0, 20).map((event, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 py-3 px-2 border-b-2 border-dashed border-[#1D1D1D]/20 last:border-b-0 hover:bg-[#F7F4EB] transition-colors"
                >
                  {/* Event Icon Badge */}
                  <div className="w-9 h-9 border-2 border-[#1A1A1A] bg-white flex items-center justify-center text-sm shadow-[1.5px_1.5px_0_#1A1A1A] rounded flex-shrink-0">
                    {getEventIcon(event.event_type)}
                  </div>
                  
                  {/* Event text details */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-[#1A1A1A] leading-snug">
                      {event.text}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-black uppercase tracking-wider bg-[#FFE566] border border-[#1A1A1A] px-1.5 py-0.5 shadow-[1px_1px_0_#1A1A1A]">
                        {event.relative_label}
                      </span>
                      <span className="text-[10px] font-bold text-[#6B7280]">
                        {new Date(event.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reset Database Section (Danger Zone) */}
        <div className="neo-card p-6 md:p-8 bg-white border-3 border-[#1A1A1A] shadow-[6px_6px_0_#1A1A1A] mt-8 animate-slide-in">
          <h2 className="text-lg font-black uppercase tracking-wider text-red-500 mb-4 pb-2 border-b-3 border-[#1A1A1A]">
            System Settings (Danger Zone)
          </h2>
          <p className="text-xs font-bold text-[#6B7280] mb-5">
            Reset all database tables (Products, Customers, Employees, Stores, Events, and AI Insights) back to their original seeded demo data. All user-generated activity logs, chats, and purchases will be cleared.
          </p>
          <button
            onClick={handleResetDatabase}
            disabled={resetting}
            className={`w-full py-3.5 text-xs font-black uppercase tracking-wider ${
              resetting
                ? 'neo-btn-disabled'
                : 'neo-btn neo-btn-pink shadow-[3px_3px_0_#1A1A1A] active:translate-y-[2px] active:shadow-none hover:shadow-[4px_4px_0_#1A1A1A] cursor-pointer'
            }`}
          >
            {resetting ? 'Resetting Database...' : '⚠️ Reset Database to Seed Values'}
          </button>
          {resetSuccess && (
            <div className="mt-4 p-3 border-3 border-[#1A1A1A] bg-[#7AE8A3] text-xs font-black uppercase shadow-[3px_3px_0_#1A1A1A] text-center animate-pop-in text-[#1A1A1A]">
              ✓ Database successfully reset to seeded values! Reloading...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
