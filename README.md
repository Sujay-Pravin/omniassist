# OmniAssist AI - Omnichannel Customer Experience Platform

A complete omnichannel customer experience platform with persistent AI-driven customer memory. Every interaction enriches memory, and memory personalizes every future interaction.

## Core Principles

**Two Rules, Applied Everywhere:**

1. **Track Everything**: Every customer action (viewing, searching, comparing, adding to cart, wishlisting, chatting, purchasing) immediately POSTs to `/events/track`. Nothing is too small to log.

2. **Personalize Everything**: Every page on every channel first fetches the customer's latest AI insight, using `predicted_category` and `purchase_intent_score` to reorder product recommendations, category emphasis, and recommended rails before rendering anything generic.

## Platform Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   Frontend (React + Vite)                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ 7 Channels: Website | Mobile | Store | Employee      │   │
│  │            | Assistant | Analytics | Profile         │   │
│  │                                                      │   │
│  │ Persistent TopNav with AI Insight Pill               │   │
│  │ (predicted_category + purchase_intent_score)         │   │
│  └──────────────────────────────────────────────────────┘   │
│        ↓ (Every action tracked)                             │
├─────────────────────────────────────────────────────────────┤
│              Backend (FastAPI + PostgreSQL)                 │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ Event Log (append-only): track all interactions      │   │
│  │ AI Insights (append-only): history of predictions    │   │
│  │ Products, Customers, Employees, Stores, etc.         │   │
│  └──────────────────────────────────────────────────────┘   │
│        ↑ (Insight generation on first fetch)                │
└─────────────────────────────────────────────────────────────┘
```

## What's Included

### Backend (FastAPI)
- ✅ Complete PostgreSQL schema with 11 tables
- ✅ Seed data: 50 products (10 categories), 10 customers, 20 employees across 5 stores
- ✅ Event tracking endpoint (all 11 event types)
- ✅ Customer history / timeline
- ✅ Personalized recommendations (rule-based: category-based → trending → exclude purchased)
- ✅ AI insight generation (rule-based fallback, ready for llama integration)
- ✅ Product search & filtering
- ✅ Automatic data seeding on startup

### Frontend (React + TypeScript)
- ✅ **Website**: Full ecommerce with search, categories, product detail, add-to-cart
- ✅ **Mobile**: iPhone frame simulator (390px) with bottom tab navigation
- ✅ **Store**: Login → customer overview + AI insight + check-in flow
- ✅ **Employee**: Dashboard with assigned customers, insights, talking points
- ✅ **Assistant**: ChatGPT-style chat interface
- ✅ **Analytics**: 6 interactive charts (intent distribution, channel activity, engagement trend)
- ✅ **Profile**: Customer stats + AI insight + activity timeline
- ✅ **Cart**: Full checkout flow with purchase tracking

### State Management
- ✅ 5 Zustand stores: `customerStore`, `productStore`, `cartStore`, `insightStore`, `chatStore`
- ✅ Event tracking integrated into every action
- ✅ Insight fetching on page load via `useCustomerInsight` hook

### Event Types Tracked
- `viewed_product` - User viewed a product
- `searched_product` - User searched for products
- `compared_product` - User opened comparison view
- `added_to_cart` - Item added to cart
- `removed_from_cart` - Item removed from cart
- `wishlist_add` - Product wishlist
- `ai_query` - User asked AI assistant
- `ai_response` - AI provided response
- `store_visit` - Customer checked into store
- `employee_assigned` - Employee assigned to customer
- `purchase_completed` - Purchase finalized

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Supabase account (free tier works)

### Backend Setup

```bash
cd backend

# Install dependencies
pip install -r requirements.txt

# Create .env file
cat > .env << EOF
SUPABASE_URL=your_supabase_url_here
SUPABASE_KEY=your_supabase_key_here
HUGGING_FACE_API_TOKEN=your_hf_token_here
EOF

# Run SQL migrations
# Copy content from database/init.sql into Supabase SQL editor and execute

# Start development server
uvicorn main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies (needs recharts, zustand, react-router-dom added)
npm install

# Create .env file
cat > .env << EOF
VITE_API_URL=http://localhost:8000
EOF

# Start development server
npm run dev
# Opens at http://localhost:5173
```

## Usage

### Test Credentials
- Username: `john_gamer`
- Password: `pass123`

### Key Flows

**Website Flow:**
1. Browse products → `viewed_product` event fires
2. Search/filter → `searched_product` event fires
3. Add to cart → `added_to_cart` event + insightStore updates
4. Checkout → `purchase_completed` event

**Personalization Flow:**
1. Customer action fires event
2. Backend receives event
3. On next page load, fetch `/insights/{customer_id}`
4. If no insight exists, generate one from recent events
5. insightStore updates
6. TopNav shows predicted_category + intent score
7. Website recommendations reorder based on predicted_category

**Store Flow:**
1. Employee logs in with customer credentials
2. Customer overview shown with AI insight
3. Employee sees assigned talking points based on customer's behavior
4. Check-in fires `store_visit` event
5. Employee assignment algorithm scores best employee for customer

**🟢 Fully Implemented:**
- Event tracking to database
- Product catalog with search/filter
- Customer insights (rule-based)
- Personalization based on predicted_category
- Timeline / activity history
- All 7 channel UIs

**🟡 Ready for Integration:**
- AI insights: Can call llama API instead of rule-based
- Chat: Can call llama with product grounding
- Embeddings: Can use BAAI/bge-small for semantic search
- Employee assignment: Algorithm implemented, ready for scoring

**🔴 Not Yet Implemented:**
- Wishlist data persistence
- Real user authentication (currently hardcoded john_gamer)
- Payment processing
- Image uploads
- Push notifications
- Multi-language support

## Performance Considerations

- Events are append-only for immutability
- Insights are cached as separate rows, never updated
- Indexes on (customer_id, created_at) for fast event queries
- Recommendations computed client-side for instant filtering
- Product catalog (~50) fits in frontend store

## Next Steps

1. Connect to your Supabase instance (run SQL migrations)
2. Set environment variables
3. Start backend: `uvicorn main:app --reload`
4. Start frontend: `npm run dev`
5. Test flows:
   - Visit /website → browse products → check cart
   - Go to /profile → see activity timeline
   - Go to /employee → see customer insights
   - Go to /analytics → see charts
6. Integrate real Hugging Face models for AI insights
7. Deploy to production (Vercel for frontend, Railway/Heroku for backend)

## Architecture Decisions

**Why Append-Only Event & Insight Tables?**
- Immutable history for audit trails
- Analytics can track changes over time
- No UPDATE required, only INSERT
- Natural fit for time-series data

**Why Rule-Based Recommendations?**
- Fast, deterministic, debuggable
- No ML training required
- Easy to customize logic
- Can swap for ML model later

## Support & Troubleshooting

**Backend won't start:**
- Check SUPABASE_URL and SUPABASE_KEY in .env
- Ensure Python 3.10+ is installed
- Run `pip install -r requirements.txt` again

**Frontend won't fetch data:**
- Check VITE_API_URL points to correct backend
- Ensure backend is running on :8000
- Check browser console for CORS errors

**No seed data:**
- Run SQL migrations from database/init.sql first
- Backend seeding runs on first app load
- Check Supabase tables directly

---

**Built with ❤️ to create customer experiences where every interaction enriches memory, and memory personalizes every future interaction.**
