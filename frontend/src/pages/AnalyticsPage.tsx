import { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';

interface AnalyticsData {
  customer_metrics: {
    total_customers: number;
    avg_lifetime_value: number;
    avg_purchase_intent: number;
    avg_engagement: number;
    churn_risk_high: number;
  };
  employee_metrics: {
    top_performer_name: string;
    top_conversion_rate: number;
    avg_rating: number;
    total_active_customers: number;
  };
  store_metrics: Array<{
    store_name: string;
    total_visits: number;
    avg_assignment_score: number;
  }>;
  channel_metrics: Record<string, number>;
  totals: {
    total_events: number;
    total_purchases: number;
    total_spend: number;
    conversion_rate: number;
  };
  top_categories: Array<{
    category: string;
    count: number;
  }>;
  purchase_intent_distribution: Record<string, number>;
}

const COLORS = [
  '#FFE566', // Yellow
  '#FF6B9D', // Pink
  '#7EB6FF', // Blue
  '#7AE8A3', // Green
  '#C4B5FD', // Lilac
];

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const result = await apiClient.getAnalytics();
        setData(result);
      } catch (err) {
        console.error('Error fetching analytics data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7]">
        <div className="neo-card p-8 bg-white max-w-sm text-center">
          <div className="w-12 h-12 border-4 border-[#1A1A1A] border-t-[#FFE566] rounded-full mx-auto mb-4 animate-spin" />
          <p className="text-lg font-black uppercase tracking-wider text-[#1A1A1A]">
            Loading Analytics...
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7]">
        <div className="neo-card p-12 text-center bg-white max-w-md">
          <h2 className="text-xl font-black uppercase text-[#1A1A1A]">Connection Failed</h2>
          <p className="text-sm font-bold text-[#6B7280] mt-2">
            Could not retrieve analytics data. Make sure backend and database are online.
          </p>
        </div>
      </div>
    );
  }

  // Format channel metrics for PieChart
  const channelData = Object.entries(data.channel_metrics).map(([name, value]) => ({
    name: name.toUpperCase(),
    value
  }));

  // Format purchase intent distribution for BarChart
  const intentData = Object.entries(data.purchase_intent_distribution).map(([range, count]) => ({
    range,
    count
  }));

  // Format store metrics for BarChart
  const storeData = data.store_metrics.map(st => ({
    name: st.store_name.split(' ')[0], // Short name
    Visits: st.total_visits,
    'Match Score %': Math.round(st.avg_assignment_score * 100)
  }));

  // Custom Tooltip style for Neo-Brutalist look
  const tooltipStyle = {
    background: '#FFFDF7',
    border: '3px solid #1A1A1A',
    borderRadius: '4px',
    boxShadow: '3px 3px 0 #1A1A1A',
    fontFamily: 'Outfit, Inter, sans-serif',
    fontWeight: 'bold',
    color: '#1A1A1A'
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-24">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
        
        {/* Title Section */}
        <div className="animate-slide-in">
          <h1 className="text-3xl md:text-5xl font-black uppercase text-[#1A1A1A] inline-block bg-[#FFE566] px-5 py-2.5 border-4 border-[#1A1A1A] shadow-[5px_5px_0_#1A1A1A] rotate-[-1deg] mb-3">
            Omnichannel Analytics
          </h1>
          <p className="text-sm font-bold text-[#6B7280]">
            Global system monitoring across customer segments, physical store channels, employee conversion, and AI.
          </p>
        </div>

        {/* Totals Summary Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 animate-slide-in">
          <div className="neo-card p-5 bg-[#FFE566] text-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#1A1A1A]/80 block">Total Events logged</span>
            <span className="text-2xl md:text-3xl font-black block mt-1">{data.totals.total_events}</span>
          </div>
          <div className="neo-card p-5 bg-[#FF6B9D] text-white shadow-[4px_4px_0_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-wider text-white/80 block">Completed Sales</span>
            <span className="text-2xl md:text-3xl font-black block mt-1">{data.totals.total_purchases}</span>
          </div>
          <div className="neo-card p-5 bg-[#7EB6FF] text-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#1A1A1A]/80 block">Total Sales Amount</span>
            <span className="text-2xl md:text-3xl font-black block mt-1">${data.totals.total_spend}</span>
          </div>
          <div className="neo-card p-5 bg-[#7AE8A3] text-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A]">
            <span className="text-[10px] font-black uppercase tracking-wider text-[#1A1A1A]/80 block">Overall Conversion</span>
            <span className="text-2xl md:text-3xl font-black block mt-1">{data.totals.conversion_rate}%</span>
          </div>
        </div>

        {/* Customer & Employee Metrics Summaries */}
        <div className="grid md:grid-cols-2 gap-8 animate-slide-in">
          {/* Customer Metrics */}
          <div className="neo-card p-6 bg-white shadow-[5px_5px_0_#1A1A1A]">
            <h2 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-3 border-[#1A1A1A]">
              👥 Customer Base Metrics
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Total Customers</span>
                <p className="text-lg font-black">{data.customer_metrics.total_customers}</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Avg Lifetime Value</span>
                <p className="text-lg font-black">${data.customer_metrics.avg_lifetime_value}</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Avg Purchase Intent</span>
                <p className="text-lg font-black">{Math.round(data.customer_metrics.avg_purchase_intent * 100)}%</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Avg Engagement Score</span>
                <p className="text-lg font-black">{Math.round(data.customer_metrics.avg_engagement * 100)}%</p>
              </div>
            </div>
          </div>

          {/* Employee Metrics */}
          <div className="neo-card p-6 bg-white shadow-[5px_5px_0_#1A1A1A]">
            <h2 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-3 border-[#1A1A1A]">
              💼 Employee Performance
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Top Performer</span>
                <p className="text-sm font-black truncate">{data.employee_metrics.top_performer_name}</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Top Conversion Rate</span>
                <p className="text-lg font-black">{Math.round(data.employee_metrics.top_conversion_rate * 100)}%</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Avg Customer Rating</span>
                <p className="text-lg font-black">★ {data.employee_metrics.avg_rating}</p>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#6B7280]">Total Active Customers</span>
                <p className="text-lg font-black">{data.employee_metrics.total_active_customers}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-slide-in">
          
          {/* Chart 1: Purchase Intent Distribution */}
          <div className="neo-card bg-white p-6 shadow-[5px_5px_0_#1A1A1A] border-3 border-[#1A1A1A]">
            <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-2 border-[#1A1A1A]">
              🎯 Purchase Intent Distribution
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={intentData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="range" tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#1A1A1A" />
                  <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#1A1A1A" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(26, 26, 26, 0.05)' }} />
                  <Bar dataKey="count" fill="#FFE566" stroke="#1A1A1A" strokeWidth={2.5}>
                    {intentData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Product Category Popularity */}
          <div className="neo-card bg-white p-6 shadow-[5px_5px_0_#1A1A1A] border-3 border-[#1A1A1A]">
            <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-2 border-[#1A1A1A]">
              🏷️ Product Category Popularity
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.top_categories} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="category" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#1A1A1A" />
                  <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#1A1A1A" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(26, 26, 26, 0.05)' }} />
                  <Bar dataKey="count" fill="#7EB6FF" stroke="#1A1A1A" strokeWidth={2.5} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Channel Activity */}
          <div className="neo-card bg-white p-6 shadow-[5px_5px_0_#1A1A1A] border-3 border-[#1A1A1A]">
            <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-2 border-[#1A1A1A]">
              📡 Activity Logs by Channel
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channelData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="#1A1A1A"
                    strokeWidth={2}
                  >
                    {channelData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 10, fontFamily: 'Outfit, sans-serif', fontWeight: 'bold' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Store Visits and Match Score */}
          <div className="neo-card bg-white p-6 shadow-[5px_5px_0_#1A1A1A] border-3 border-[#1A1A1A]">
            <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-4 pb-2 border-b-2 border-[#1A1A1A]">
              🏪 Store Footprint & Match Scores
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={storeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#1A1A1A" />
                  <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#1A1A1A" />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(26, 26, 26, 0.05)' }} />
                  <Legend wrapperStyle={{ fontSize: 10, fontFamily: 'Outfit, sans-serif', fontWeight: 'bold' }} />
                  <Bar dataKey="Visits" fill="#FF6B9D" stroke="#1A1A1A" strokeWidth={2} />
                  <Bar dataKey="Match Score %" fill="#7AE8A3" stroke="#1A1A1A" strokeWidth={2} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
