import { useState, useEffect } from 'react';
import { useCustomerStore } from '../stores/customerStore';
import { useInsightStore } from '../stores/insightStore';
import { apiClient } from '../lib/api';

interface Store {
  id: string;
  name: string;
  location: string;
}

interface AssignedEmployee {
  employee_id: string;
  employee_name: string;
  expertise_tags: string[];
  score: number;
}

interface TimelineEvent {
  timestamp: string;
  relative_label: string;
  text: string;
  event_type: string;
}

interface RecommendedProd {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string;
  rating: number;
  reason: string;
}

export function StorePage() {
  const customer = useCustomerStore((state) => state.customer);
  const insight = useInsightStore((state) => state.insight);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [checkedIn, setCheckedIn] = useState(false);
  
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [recommended, setRecommended] = useState<RecommendedProd[]>([]);
  const [assignedEmployee, setAssignedEmployee] = useState<AssignedEmployee | null>(null);
  
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [loadingAssignment, setLoadingAssignment] = useState(false);

  // Load stores on mount
  useEffect(() => {
    const loadStores = async () => {
      try {
        const data = await apiClient.getStores();
        setStores(data || []);
        if (data && data.length > 0) {
          // Default to the first store ("Downtown Tech Hub" in seeds)
          setSelectedStore(data[0]);
        }
      } catch (err) {
        console.error('Error loading stores:', err);
      }
    };
    loadStores();
  }, []);

  // Fetch timeline and recommendations once logged in
  useEffect(() => {
    if (customer) {
      loadTimelineAndRecommendations();
    }
  }, [customer]);

  const loadTimelineAndRecommendations = async () => {
    if (!customer) return;
    setLoadingTimeline(true);
    setLoadingRecs(true);
    try {
      const history = await apiClient.getCustomerHistory(customer.id);
      setTimeline(history.events || []);
      
      const recs = await apiClient.getRecommendedProducts(customer.id, 4);
      setRecommended(recs || []);
    } catch (err) {
      console.error('Error fetching history/recommendations:', err);
    } finally {
      setLoadingTimeline(false);
      setLoadingRecs(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username === 'john_gamer' && password === 'pass123') {
      setLoginError('');
      // Logged in via store ( DEFAULT_CUSTOMER state is loaded in store )
    } else {
      setLoginError('Invalid credentials');
    }
  };

  const handleCheckIn = async () => {
    if (!customer || !selectedStore) return;
    
    setLoadingAssignment(true);
    try {
      // 1. Post store visit event
      await apiClient.trackEvent({
        customer_id: customer.id,
        event_type: 'store_visit',
        channel: 'store',
        metadata: { 
          store_id: selectedStore.id,
          store_location: selectedStore.name 
        },
      });
      
      setCheckedIn(true);
      
      // 2. Call assign-employee on backend
      const assignmentRes = await apiClient.assignEmployee(customer.id, selectedStore.id);
      
      // Fetch details for assigned employee
      setAssignedEmployee({
        employee_id: assignmentRes.employee_id,
        employee_name: assignmentRes.employee_name,
        expertise_tags: insight ? [insight.predicted_category || 'Electronics'] : ['General Specialist'],
        score: assignmentRes.score
      });
      
      // Reload history & recommendations to reflect store visit
      await loadTimelineAndRecommendations();
    } catch (err) {
      console.error('Check in/assignment error:', err);
    } finally {
      setLoadingAssignment(false);
    }
  };

  const checkActiveAssignment = async () => {
    if (!customer) return;
    setLoadingAssignment(true);
    try {
      const active = await apiClient.getActiveAssignment(customer.id);
      if (active) {
        setAssignedEmployee({
          employee_id: active.employee_id,
          employee_name: active.employee_name,
          expertise_tags: active.expertise_tags && active.expertise_tags.length > 0 ? active.expertise_tags : ['General Specialist'],
          score: active.score
        });
        setCheckedIn(true);
      } else {
        // Triggers assign-employee on dashboard load if no current assignment exists
        await handleCheckIn();
      }
    } catch (err) {
      console.error('Error checking active assignment:', err);
    } finally {
      setLoadingAssignment(false);
    }
  };

  useEffect(() => {
    if (customer && username === 'john_gamer' && selectedStore && !checkedIn && !assignedEmployee && !loadingAssignment) {
      checkActiveAssignment();
    }
  }, [customer, username, selectedStore, checkedIn, assignedEmployee, loadingAssignment]);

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

  if (loginError || (!username && !password)) {
    return (
      <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center px-4">
        <div className="w-full max-w-sm animate-slide-in">
          <div className="neo-card p-8 bg-white shadow-[6px_6px_0_#1A1A1A]">
            <h1 className="text-2xl font-black uppercase tracking-tight text-[#1A1A1A] mb-1">
              Store Visit
            </h1>
            <p className="text-xs font-bold text-[#6B7280] mb-6">
              Sign in to check into the store
            </p>
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-black uppercase text-[#1A1A1A] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full neo-input"
                  placeholder="john_gamer"
                />
              </div>
              <div>
                <label className="block text-xs font-black uppercase text-[#1A1A1A] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full neo-input"
                  placeholder="pass123"
                />
              </div>
              {loginError && (
                <div className="text-xs font-black uppercase bg-[#FF6B9D] text-white border-3 border-[#1A1A1A] p-2.5 shadow-[2px_2px_0_#1A1A1A]">
                  ⚠️ {loginError}
                </div>
              )}
              <button
                type="submit"
                className="w-full neo-btn py-3 text-sm shadow-[3px_3px_0_#1A1A1A] cursor-pointer"
              >
                Log In
              </button>
            </form>
            <p className="text-xs font-bold text-center text-[#6B7280] mt-5">
              Demo: Use <span className="underline">john_gamer</span> / <span className="underline">pass123</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-24">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 animate-slide-in">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl md:text-5xl font-black uppercase text-[#1A1A1A] inline-block bg-[#FFE566] px-5 py-2.5 border-4 border-[#1A1A1A] shadow-[5px_5px_0_#1A1A1A] rotate-[-1deg]">
              Store Experience
            </h1>
            {stores.length > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-black uppercase text-[#6B7280]">Select Store Location:</span>
                <select
                  value={selectedStore?.id || ''}
                  onChange={(e) => {
                    const st = stores.find(s => s.id === e.target.value);
                    if (st) setSelectedStore(st);
                  }}
                  className="bg-white border-2 border-[#1A1A1A] font-black text-xs px-2 py-1 shadow-[2px_2px_0_#1A1A1A]"
                >
                  {stores.map(st => (
                    <option key={st.id} value={st.id}>{st.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <button
            onClick={() => {
              setUsername('');
              setPassword('');
              setCheckedIn(false);
              setAssignedEmployee(null);
            }}
            className="neo-btn neo-btn-secondary px-5 py-2.5 text-xs font-black uppercase shadow-[3px_3px_0_#1A1A1A] border-3 border-[#1A1A1A] hover:bg-[#F7F4EB] cursor-pointer"
          >
            Log Out
          </button>
        </div>

        {/* Customer Overview & AI Insight Cards */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Customer Overview Card */}
          <div className="neo-card p-6 bg-white shadow-[6px_6px_0_#1A1A1A] animate-slide-in">
            <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-6 pb-2 border-b-3 border-[#1A1A1A]">
              Customer Overview
            </h2>
            <div className="space-y-4">
              <div>
                <span className="text-xs font-black uppercase text-[#6B7280]">Name</span>
                <p className="font-black text-lg text-[#1A1A1A]">
                  {customer?.full_name}
                </p>
              </div>
              <div>
                <span className="text-xs font-black uppercase text-[#6B7280]">Category Preference</span>
                <p className="font-bold text-sm text-[#1A1A1A]">
                  {customer?.customer_category}
                </p>
              </div>
              <div>
                <span className="text-xs font-black uppercase text-[#6B7280]">Lifetime Value</span>
                <div>
                  <p className="text-xl font-black bg-[#FFE566] border-3 border-[#1A1A1A] px-3 py-1 inline-block shadow-[3px_3px_0_#1A1A1A] mt-1 text-[#1A1A1A]">
                    ${customer?.lifetime_value}
                  </p>
                </div>
              </div>
            </div>
            {!checkedIn && (
              <button
                onClick={handleCheckIn}
                disabled={loadingAssignment}
                className="w-full mt-8 neo-btn neo-btn-pink py-3 text-sm shadow-[3px_3px_0_#1A1A1A] cursor-pointer"
              >
                {loadingAssignment ? 'Checking In & Assigning...' : 'Confirm Store Check-In'}
              </button>
            )}
            {checkedIn && (
              <div className="mt-8 text-center py-2.5 border-3 border-[#1A1A1A] bg-[#7AE8A3] text-sm font-black uppercase shadow-[3px_3px_0_#1A1A1A] text-[#1A1A1A]">
                ✓ Visit Checked In
              </div>
            )}
          </div>

          {/* AI Insight Card */}
          <div className="neo-card p-6 bg-white shadow-[6px_6px_0_#1A1A1A] animate-slide-in">
            <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-6 pb-2 border-b-3 border-[#1A1A1A]">
              AI Insight & Scores
            </h2>
            {insight ? (
              <div className="space-y-5">
                <div>
                  <span className="text-xs font-black uppercase text-[#6B7280]">Predicted Category</span>
                  <p className="font-black text-lg text-[#1A1A1A] mt-1">
                    {insight.predicted_category || 'Analyzing...'}
                  </p>
                </div>
                {insight.summary && (
                  <div>
                    <span className="text-xs font-black uppercase text-[#6B7280]">AI-Generated Customer Summary</span>
                    <p className="text-xs font-semibold text-[#1A1A1A] mt-1 leading-relaxed p-2.5 bg-[#F7F4EB] border-2 border-[#1A1A1A] shadow-[2px_2px_0_#1A1A1A]">
                      {insight.summary}
                    </p>
                  </div>
                )}
                <div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-black uppercase text-[#6B7280]">Purchase Intent</span>
                    <span className="text-xs font-black text-[#1A1A1A]">{Math.round(insight.purchase_intent_score * 100)}%</span>
                  </div>
                  <div className="neo-intent-bar mt-2">
                    <div
                      className="neo-intent-bar-fill bg-[#FFE566]"
                      style={{ width: `${insight.purchase_intent_score * 100}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs font-black uppercase text-[#6B7280]">Engagement Score</span>
                    <span className="text-xs font-black text-[#1A1A1A]">{Math.round(insight.engagement_score * 100)}%</span>
                  </div>
                  <div className="neo-intent-bar mt-2">
                    <div
                      className="neo-intent-bar-fill bg-[#FF6B9D]"
                      style={{ width: `${insight.engagement_score * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm font-bold text-[#6B7280]">No insights generated yet.</p>
            )}
          </div>
        </div>

        {/* Assigned Employee Section */}
        {checkedIn && (
          <div className="neo-card p-6 bg-white shadow-[6px_6px_0_#1A1A1A] animate-slide-in">
            <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-3 border-[#1A1A1A]">
              Assigned Store Employee
            </h2>
            {loadingAssignment ? (
              <div className="text-center py-6">
                <div className="w-8 h-8 border-3 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto mb-2" />
                <span className="text-xs font-black uppercase">Finding matches...</span>
              </div>
            ) : assignedEmployee ? (
              <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-[#F7F4EB] border-3 border-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A]">
                {/* Photo Placeholder */}
                <div className="w-20 h-20 rounded-full border-3 border-[#1A1A1A] bg-[#FFE566] flex items-center justify-center text-4xl shadow-[2px_2px_0_#1A1A1A] flex-shrink-0">
                  👤
                </div>
                <div className="flex-grow text-center sm:text-left space-y-2">
                  <h3 className="text-xl font-black text-[#1A1A1A]">{assignedEmployee.employee_name}</h3>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    {assignedEmployee.expertise_tags.map(tag => (
                      <span key={tag} className="neo-badge neo-badge-lilac text-[10px] py-0.5 px-2">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs font-bold text-[#6B7280]">
                    Match Score: <span className="text-[#1A1A1A] font-black">{Math.round(assignedEmployee.score * 100)}%</span>
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm font-bold text-[#6B7280]">No employee assigned yet. Check in to get matched.</p>
            )}
          </div>
        )}

        {/* Recommended Products Section */}
        <div className="neo-card p-6 bg-white shadow-[6px_6px_0_#1A1A1A] animate-slide-in">
          <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-6 pb-2 border-b-3 border-[#1A1A1A]">
            Recommended Products For This Visit
          </h2>
          {loadingRecs ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-3 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto" />
            </div>
          ) : recommended.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {recommended.map(prod => (
                <div key={prod.id} className="border-3 border-[#1A1A1A] p-4 bg-[#FFFDF7] shadow-[3px_3px_0_#1A1A1A] flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-[#FF6B9D]">{prod.category}</span>
                    <h4 className="text-sm font-black text-[#1A1A1A] mt-1 line-clamp-1">{prod.name}</h4>
                    <p className="text-[10px] font-bold text-[#6B7280] bg-[#FFE566] border border-[#1A1A1A] px-1.5 py-0.5 inline-block mt-2">
                      💡 {prod.reason}
                    </p>
                  </div>
                  <div className="mt-4 pt-2 border-t-2 border-[#1A1A1A] flex items-center justify-between">
                    <span className="text-sm font-black">${prod.price}</span>
                    <span className="text-xs text-[#FFE566] filter drop-shadow-[1px_1px_0_#1A1A1A]">★ {prod.rating}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-bold text-[#6B7280]">No recommendations loaded.</p>
          )}
        </div>

        {/* Recent Activity Timeline */}
        <div className="neo-card p-6 bg-white shadow-[6px_6px_0_#1A1A1A] animate-slide-in">
          <h2 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-6 pb-2 border-b-3 border-[#1A1A1A]">
            Recent Activity Timeline
          </h2>
          {loadingTimeline ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-3 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto" />
            </div>
          ) : timeline.length > 0 ? (
            <div className="space-y-1">
              {timeline.slice(0, 8).map((event, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 py-3 px-2 border-b-2 border-dashed border-[#1D1D1D]/10 last:border-b-0"
                >
                  <div className="w-8 h-8 border-2 border-[#1A1A1A] bg-white flex items-center justify-center text-sm shadow-[1px_1px_0_#1A1A1A] rounded flex-shrink-0">
                    {getEventIcon(event.event_type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#1A1A1A] leading-snug">
                      {event.text}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] font-black uppercase bg-[#FFE566] border border-[#1A1A1A] px-1 py-0.2 shadow-[1px_1px_0_#1A1A1A]">
                        {event.relative_label}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm font-bold text-[#6B7280]">No history found.</p>
          )}
        </div>

      </div>
    </div>
  );
}
