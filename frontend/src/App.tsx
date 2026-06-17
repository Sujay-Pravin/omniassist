import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { TopNavigation } from './components/TopNavigation';
import { useCustomerInsight } from './lib/useCustomerInsight';
import { HomePage } from './pages/HomePage';
import { WebsitePage } from './pages/WebsitePage';
import { CartPage } from './pages/CartPage';
import { MobilePage } from './pages/MobilePage';
import { StorePage } from './pages/StorePage';
import { EmployeePage } from './pages/EmployeePage';
import { AssistantPage } from './pages/AssistantPage';
import { ProfilePage } from './pages/ProfilePage';
import { AnalyticsPage } from './pages/AnalyticsPage';

function AppContent() {
  // Fetch customer insights on app load and when customer changes
  useCustomerInsight();

  return (
    <>
      <TopNavigation />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/website" element={<WebsitePage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/mobile" element={<MobilePage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/employee" element={<EmployeePage />} />
        <Route path="/assistant" element={<AssistantPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
