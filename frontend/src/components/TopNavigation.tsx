import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCustomerStore } from '../stores/customerStore';
import { useInsightStore } from '../stores/insightStore';

const NAV_LINKS = [
  { to: '/website', label: 'Website' },
  { to: '/mobile', label: 'Mobile' },
  { to: '/store', label: 'Store' },
  { to: '/employee', label: 'Employee' },
  { to: '/assistant', label: 'Assistant' },
  { to: '/analytics', label: 'Analytics' },
  { to: '/profile', label: 'Profile' },
];

export function TopNavigation() {
  const customer = useCustomerStore((state) => state.customer);
  const insight = useInsightStore((state) => state.insight);
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <nav
        id="top-nav"
        className="fixed top-0 w-full z-50 bg-white border-b-4 border-[#1A1A1A]"
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-8">
            <Link
              to="/"
              className="flex items-center font-black text-xl tracking-tight transition-transform hover:scale-102"
            >
              <span className="bg-[#FFE566] text-[#1A1A1A] px-3 py-1.5 border-3 border-[#1A1A1A] font-black text-lg flex items-center gap-1.5 shadow-[3px_3px_0_#1A1A1A]">
                <span className="text-xl">◆</span>
                OmniAssist
              </span>
            </Link>

            {/* Desktop Links */}
            <div className="hidden lg:flex items-center gap-2">
              {NAV_LINKS.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`px-4 py-2 border-3 text-sm font-black tracking-wide uppercase transition-all duration-100 ${
                      isActive
                        ? 'bg-[#FFE566] text-[#1A1A1A] border-[#1A1A1A] shadow-[3px_3px_0_#1A1A1A] translate-y-[-2px]'
                        : 'bg-transparent text-[#2D3748] border-transparent hover:bg-[#F7F4EB] hover:border-[#1A1A1A] hover:shadow-[3px_3px_0_#1A1A1A] hover:translate-y-[-2px] active:translate-y-[0px] active:shadow-[1px_1px_0_#1A1A1A]'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">
            {/* Insight Badge */}
            {insight && (
              <div
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-[#FF6B9D] border-3 border-[#1A1A1A] text-xs font-black text-[#1A1A1A] uppercase tracking-wider shadow-[3px_3px_0_#1A1A1A]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFE566] border border-[#1A1A1A]" />
                <span>
                  {insight.predicted_category || 'Analyzing'} • {Math.round(insight.purchase_intent_score * 100)}% Intent
                </span>
              </div>
            )}

            {/* User Info */}
            <div
              className="flex flex-col justify-center text-right px-4 py-1.5 bg-[#F7F4EB] border-3 border-[#1A1A1A] shadow-[3px_3px_0_#1A1A1A] min-w-[100px]"
            >
              <div className="text-sm font-black text-[#1A1A1A]">
                {customer?.full_name || 'Guest'}
              </div>
              <div className="text-xs font-bold text-[#6B7280]">
                {customer?.username ? `@${customer.username}` : 'anonymous'}
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              className="lg:hidden p-2 border-3 border-[#1A1A1A] bg-[#FFE566] hover:bg-[#FF6B9D] shadow-[3px_3px_0_#1A1A1A] active:translate-y-[2px] active:shadow-[1px_1px_0_#1A1A1A] transition-all cursor-pointer"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                {mobileOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="6" x2="21" y2="6" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div
            className="lg:hidden px-6 pb-4 border-t-3 border-[#1A1A1A] bg-white animate-slide-in"
          >
            <div className="flex flex-col gap-2 pt-4">
              {NAV_LINKS.map((link) => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileOpen(false)}
                    className={`px-4 py-3 border-3 text-sm font-black tracking-wide uppercase transition-all ${
                      isActive
                        ? 'bg-[#FFE566] text-[#1A1A1A] border-[#1A1A1A] shadow-[3px_3px_0_#1A1A1A] translate-y-[-2px]'
                        : 'bg-white text-[#2D3748] border-[#1A1A1A] hover:bg-[#F7F4EB] shadow-[2px_2px_0_#1A1A1A] hover:shadow-[3px_3px_0_#1A1A1A]'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Spacer for fixed nav */}
      <div style={{ height: '76px' }} />
    </>
  );
}
