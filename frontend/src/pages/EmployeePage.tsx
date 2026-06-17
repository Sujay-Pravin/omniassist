import { useState, useEffect } from 'react';
import { apiClient } from '../lib/api';

interface Employee {
  id: string;
  name: string;
  expertise_tags: string[];
  conversion_rate: number;
  customer_rating: number;
}

interface RecentlyViewedProd {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface AssignedCustomer {
  id: string;
  name: string;
  intent: number;
  category: string;
  summary: string;
  recently_viewed: RecentlyViewedProd[];
  talking_points: string[];
}

const HEADER_COLORS = [
  'bg-[#FFE566]', // Yellow
  'bg-[#FF6B9D]', // Pink
  'bg-[#7EB6FF]', // Blue
];

export function EmployeePage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [assignedCustomers, setAssignedCustomers] = useState<AssignedCustomer[]>([]);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  // Load employees list on mount
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await apiClient.getEmployees();
        setEmployees(data || []);
        if (data && data.length > 0) {
          setSelectedEmployee(data[0]);
        }
      } catch (err) {
        console.error('Error fetching employees:', err);
      }
    };
    fetchEmployees();
  }, []);

  // Fetch dashboard for selected employee
  useEffect(() => {
    if (selectedEmployee) {
      fetchDashboard(selectedEmployee.id);
    }
  }, [selectedEmployee]);

  const fetchDashboard = async (employeeId: string) => {
    setLoadingDashboard(true);
    try {
      const data = await apiClient.getEmployeeDashboard(employeeId);
      setAssignedCustomers(data || []);
    } catch (err) {
      console.error('Error fetching employee dashboard:', err);
    } finally {
      setLoadingDashboard(false);
    }
  };

  const getIntentColorClass = (intent: number) => {
    if (intent >= 0.8) return 'bg-[#7AE8A3]'; // Success Green
    if (intent >= 0.6) return 'bg-[#FFE566]'; // Accent Yellow
    return 'bg-[#FF6B9D]'; // Pink Accent
  };

  const getIntentTextClass = (intent: number) => {
    if (intent >= 0.8) return 'text-[#22C55E]';
    if (intent >= 0.6) return 'text-[#D97706]';
    return 'text-[#EF4444]';
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-24">
      <div className="max-w-7xl mx-auto px-6 py-16">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-12 animate-slide-in">
          <div className="space-y-2">
            <h1 className="text-3xl md:text-5xl font-black uppercase text-[#1A1A1A] inline-block bg-[#FFE566] px-5 py-2.5 border-4 border-[#1A1A1A] shadow-[5px_5px_0_#1A1A1A] rotate-[-1deg]">
              Employee Dashboard
            </h1>
            <p className="text-sm font-bold text-[#6B7280]">
              Personalized customer insights, recently viewed items, and suggested talking points.
            </p>
          </div>

          {/* Employee Dropdown Selector */}
          {employees.length > 0 && (
            <div className="flex items-center gap-2 bg-white border-3 border-[#1A1A1A] px-3 py-2 shadow-[3px_3px_0_#1A1A1A]">
              <span className="text-xs font-black uppercase text-[#6B7280]">Active Employee:</span>
              <select
                value={selectedEmployee?.id || ''}
                onChange={(e) => {
                  const emp = employees.find(emp => emp.id === e.target.value);
                  if (emp) setSelectedEmployee(emp);
                }}
                className="bg-transparent font-black text-xs px-2 py-1 focus:outline-none"
              >
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Assigned Customers Grid */}
        {loadingDashboard ? (
          <div className="text-center py-20">
            <div className="w-12 h-12 border-4 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto mb-4" />
            <p className="text-lg font-black uppercase text-[#1A1A1A]">Loading Assigned Customers...</p>
          </div>
        ) : assignedCustomers.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 animate-slide-in">
            {assignedCustomers.map((customer, idx) => {
              const headerBg = HEADER_COLORS[idx % HEADER_COLORS.length];
              return (
                <div
                  key={customer.id}
                  className="neo-card overflow-hidden bg-white shadow-[6px_6px_0_#1A1A1A] flex flex-col h-full"
                >
                  {/* Header */}
                  <div className={`p-6 border-b-3 border-[#1A1A1A] ${headerBg}`}>
                    <h2 className="text-xl font-black text-[#1A1A1A]">
                      {customer.name}
                    </h2>
                    <p className="text-xs font-black uppercase text-[#1A1A1A]/80 tracking-wider mt-1.5 inline-block bg-white border-2 border-[#1A1A1A] px-2 py-0.5 shadow-[1.5px_1.5px_0_#1A1A1A]">
                      Category: {customer.category}
                    </p>
                  </div>

                  {/* Content */}
                  <div className="p-6 flex-grow flex flex-col justify-between space-y-6">
                    <div className="flex flex-col gap-6">
                      {/* Intent Meter */}
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-black uppercase text-[#6B7280]">
                            Purchase Intent
                          </span>
                          <span className={`text-sm font-black ${getIntentTextClass(customer.intent)}`}>
                            {Math.round(customer.intent * 100)}%
                          </span>
                        </div>
                        <div className="neo-intent-bar">
                          <div
                            className={`neo-intent-bar-fill ${getIntentColorClass(customer.intent)}`}
                            style={{ width: `${customer.intent * 100}%` }}
                          />
                        </div>
                      </div>

                      {/* Summary */}
                      <div className="bg-[#F7F4EB] border-3 border-[#1A1A1A] p-4 shadow-[3px_3px_0_#1A1A1A] rounded">
                        <span className="text-[10px] font-black uppercase text-[#6B7280] block mb-1">
                          AI Insight Summary
                        </span>
                        <p className="text-xs font-semibold text-[#1A1A1A] leading-relaxed">
                          {customer.summary}
                        </p>
                      </div>

                      {/* Recently Viewed Products */}
                      {customer.recently_viewed && customer.recently_viewed.length > 0 && (
                        <div className="bg-[#FFFDF7] border-3 border-[#1A1A1A] p-4 shadow-[3px_3px_0_#1A1A1A] rounded">
                          <h3 className="text-xs font-black uppercase tracking-wider text-[#1A1A1A] mb-3">
                            🔍 Recently Viewed
                          </h3>
                          <div className="space-y-2">
                            {customer.recently_viewed.map(prod => (
                              <div key={prod.id} className="text-xs font-bold border-2 border-[#1A1A1A] bg-white px-3 py-1.5 flex justify-between shadow-[1.5px_1.5px_0_#1A1A1A]">
                                <span className="truncate max-w-[150px]">{prod.name}</span>
                                <span className="text-[#6B7280]">${prod.price}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Talking Points */}
                      <div className="bg-[#FFFDF7] border-3 border-[#1A1A1A] p-4 shadow-[3px_3px_0_#1A1A1A] rounded">
                        <h3 className="text-xs font-black uppercase tracking-wider text-[#1A1A1A] mb-3">
                          💬 Suggested Talking Points
                        </h3>
                        <ul className="space-y-2">
                          {customer.talking_points.map((point, pidx) => (
                            <li
                              key={pidx}
                              className="text-xs font-bold text-[#2D3748] bg-white border-2 border-[#1A1A1A] p-2.5 shadow-[2px_2px_0_#1A1A1A] rounded flex items-start gap-2"
                            >
                              <span className="text-[#FF6B9D] font-extrabold">•</span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4 border-t-2 border-[#1A1A1A]/10 mt-auto">
                      <button className="flex-grow neo-btn neo-btn-pink py-2.5 text-xs shadow-[2.5px_2.5px_0_#1A1A1A] active:translate-y-[1px] active:shadow-none hover:shadow-[3px_3px_0_#1A1A1A] cursor-pointer">
                        Contact
                      </button>
                      <button className="flex-grow neo-btn neo-btn-secondary py-2.5 text-xs shadow-[2.5px_2.5px_0_#1A1A1A] border-3 border-[#1A1A1A] hover:bg-[#F7F4EB] cursor-pointer">
                        Notes
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="neo-card p-12 text-center bg-white border-3 border-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A] max-w-md mx-auto">
            <div className="text-4xl mb-4">👤</div>
            <h2 className="text-lg font-black uppercase text-[#1A1A1A] mb-1">No Active Assignments</h2>
            <p className="text-xs font-bold text-[#6B7280]">
              Customers checked into store visits will appear here when they match this employee's expertise tags.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
