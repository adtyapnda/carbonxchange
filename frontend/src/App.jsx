import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Marketplace from './pages/Marketplace';
import CreditDetail from './pages/CreditDetail';
import Cart from './pages/Cart';
import Verify from './pages/Verify';
import Monitor from './pages/Monitor';
import ListCredits from './pages/ListCredits';
import { healthCheck } from './api/client';

export default function App() {
  const [backendOnline, setBackendOnline] = useState(null);

  useEffect(() => {
    healthCheck()
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));
  }, []);

  return (
    <div style={{
      minHeight: '100vh', width: '100%', margin: 0, padding: 0,
      backgroundColor: '#f9fafb',
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
    }}>
      <Navbar backendOnline={backendOnline} />

      <Routes>
        <Route path="/" element={<Marketplace />} />
        <Route path="/credit/:id" element={<CreditDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/monitor" element={<Monitor />} />
        <Route path="/list" element={<ListCredits />} />
      </Routes>

      <footer style={{
        backgroundColor: '#111827',
        color: 'rgba(255,255,255,0.25)',
        fontSize: '11px',
        padding: '20px',
        textAlign: 'center',
        fontFamily: 'monospace',
      }}>
        CarbonXchange v1.0
      </footer>
    </div>
  );
}
