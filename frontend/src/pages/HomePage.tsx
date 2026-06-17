import { Link } from 'react-router-dom';

const FEATURES = [
  {
    to: '/website',
    icon: '🌐',
    title: 'Website',
    desc: 'Browse products with AI-powered recommendations',
  },
  {
    to: '/mobile',
    icon: '📱',
    title: 'Mobile',
    desc: 'Experience the mobile app preview',
  },
  {
    to: '/store',
    icon: '🏪',
    title: 'Store',
    desc: 'In-store visit with customer recognition',
  },
  {
    to: '/employee',
    icon: '👤',
    title: 'Employee',
    desc: 'AI-powered customer insight dashboard',
  },
  {
    to: '/assistant',
    icon: '🤖',
    title: 'Assistant',
    desc: 'Context-aware AI shopping assistant',
  },
  {
    to: '/profile',
    icon: '📊',
    title: 'Profile',
    desc: 'Unified customer profile & timeline',
  },
];

const CARD_COLORS = [
  'bg-[#FFE566]', // Yellow
  'bg-[#FF6B9D]', // Pink
  'bg-[#7EB6FF]', // Blue
  'bg-[#C4B5FD]', // Lilac
  'bg-[#7AE8A3]', // Green
  'bg-[#FFFFFF]', // White
];

export function HomePage() {
  return (
    <div className="min-h-screen bg-[#FFFDF7] flex flex-col">
      {/* Hero */}
      <div className="flex-grow flex flex-col items-center justify-center px-6 py-16 md:py-24">
        <div className="text-center max-w-4xl animate-slide-in flex flex-col items-center">
          {/* Badge */}
          <div className="neo-badge neo-badge-lilac shadow-[3px_3px_0_#1A1A1A] text-xs font-black uppercase py-1.5 px-4 mb-8">
            Omnichannel AI Platform
          </div>

          {/* Heading */}
          <h1 className="text-5xl md:text-8xl font-black uppercase tracking-tighter mb-8 leading-none text-[#1A1A1A]">
            <span className="bg-[#FFE566] px-5 py-3 border-4 border-[#1A1A1A] inline-block shadow-[6px_6px_0_#1A1A1A] rotate-[-1.5deg] hover:rotate-[1deg] transition-transform duration-200">
              OmniAssist
            </span>
            <br />
            <span className="block mt-4 md:mt-6 font-extrabold text-4xl md:text-7xl">
              Connected Retail AI
            </span>
          </h1>

          <p className="text-base md:text-lg max-w-xl mx-auto mb-10 font-bold leading-relaxed text-[#2D3748]">
            Unified customer experience across every channel — powered by persistent AI-driven memory and real-time insights.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mb-16">
            <Link
              to="/website"
              className="neo-btn neo-btn-pink px-8 py-3.5 text-sm font-black shadow-[4px_4px_0_#1A1A1A] hover:shadow-[5px_5px_0_#1A1A1A]"
            >
              Explore Products
            </Link>
            <Link
              to="/assistant"
              className="neo-btn neo-btn-secondary px-8 py-3.5 text-sm font-black shadow-[4px_4px_0_#1A1A1A] hover:shadow-[5px_5px_0_#1A1A1A]"
            >
              Try AI Assistant
            </Link>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="w-full max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {FEATURES.map((feature, idx) => {
              const bgClass = CARD_COLORS[idx % CARD_COLORS.length];
              return (
                <Link
                  key={feature.to}
                  to={feature.to}
                  className={`neo-card neo-card-interactive p-6 flex flex-col justify-between group cursor-pointer animate-slide-in ${bgClass}`}
                  style={{ textDecoration: 'none' }}
                >
                  <div className="flex flex-col gap-4">
                    {/* Icon */}
                    <div className="w-12 h-12 border-3 border-[#1A1A1A] bg-white flex items-center justify-center text-2xl shadow-[2.5px_2.5px_0_#1A1A1A] group-hover:scale-105 transition-transform">
                      {feature.icon}
                    </div>
                    {/* Title */}
                    <h3 className="text-xl font-black uppercase tracking-tight text-[#1A1A1A]">
                      {feature.title}
                    </h3>
                    {/* Desc */}
                    <p className="text-sm text-[#1A1A1A] font-semibold leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>

                  {/* Open Link */}
                  <div className="mt-8 inline-flex items-center gap-1.5 text-xs font-black uppercase bg-white border-3 border-[#1A1A1A] px-3 py-1.5 shadow-[3px_3px_0_#1A1A1A] self-start transition-all group-hover:translate-y-[-2px] group-hover:shadow-[4px_4px_0_#1A1A1A] active:translate-y-[0px] active:shadow-[1px_1px_0_#1A1A1A]">
                    Open Channel
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t-4 border-[#1A1A1A] py-6 text-center text-xs font-black uppercase tracking-widest text-[#1A1A1A]">
        OmniAssist AI — Omnichannel Customer Intelligence
      </footer>
    </div>
  );
}
