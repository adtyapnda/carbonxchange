import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const C = {
  navy: '#1a2332', green: '#00b865', greenBg: '#e6f9ef',
  text: '#091e42', textSec: '#505f79', textTer: '#8993a4',
  border: '#e4e8ee', bg: '#f4f5f7', card: '#fff', red: '#d63031',
};

export default function Cart() {
  const { items, removeFromCart, updateQuantity, clearCart, totalPrice } = useCart();
  const [checkingOut, setCheckingOut] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const handleCheckout = () => {
    setCheckingOut(true);
    setTimeout(() => { setCheckingOut(false); setOrderPlaced(true); clearCart(); }, 2000);
  };

  if (orderPlaced) {
    return (
      <div style={{ backgroundColor: C.bg, minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`,
          padding: '48px', textAlign: 'center', maxWidth: '480px',
        }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%',
            backgroundColor: C.greenBg, margin: '0 auto 20px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '28px', color: C.green,
          }}>&#10003;</div>
          <h2 style={{ fontSize: '22px', fontWeight: 800, color: C.text, margin: '0 0 8px 0' }}>
            Order Placed Successfully!
          </h2>
          <p style={{ fontSize: '14px', color: C.textSec, margin: '0 0 8px 0' }}>
            Your carbon credit purchase is being processed. Retirement certificates will be emailed within 2-3 business days.
          </p>
          <p style={{ fontSize: '12px', color: C.textTer, margin: '0 0 24px 0' }}>
            Order # <span style={{ fontWeight: 600, color: C.text }}>CX-{Math.random().toString(36).substring(2, 8).toUpperCase()}</span>
          </p>
          <Link to="/" style={{
            display: 'inline-block', padding: '12px 28px', borderRadius: '4px',
            backgroundColor: C.green, color: '#fff', textDecoration: 'none',
            fontSize: '14px', fontWeight: 700, fontFamily: 'Inter, sans-serif',
          }}>Continue Shopping</Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div style={{ backgroundColor: C.bg, minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{
          backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`,
          padding: '48px', textAlign: 'center', maxWidth: '480px',
        }}>
          <div style={{ fontSize: '48px', marginBottom: '12px', color: C.border }}>&#128722;</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: C.text, margin: '0 0 8px 0' }}>Your cart is empty</h2>
          <p style={{ fontSize: '14px', color: C.textSec, margin: '0 0 24px 0' }}>
            Browse our marketplace to find verified carbon credits from across India.
          </p>
          <Link to="/" style={{
            display: 'inline-block', padding: '10px 24px', borderRadius: '4px',
            backgroundColor: C.green, color: '#fff', textDecoration: 'none',
            fontSize: '14px', fontWeight: 600, fontFamily: 'Inter, sans-serif',
          }}>Browse Marketplace</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: C.bg, minHeight: '100vh' }}>
      <div style={{ backgroundColor: C.card, borderBottom: `1px solid ${C.border}`, padding: '10px 0' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', fontSize: '13px', color: C.textTer }}>
          <Link to="/" style={{ color: C.green, textDecoration: 'none' }}>Marketplace</Link>
          {' > '}<span style={{ color: C.text }}>Cart ({items.length})</span>
        </div>
      </div>

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '24px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 800, color: C.text, margin: '0 0 20px 0' }}>
          Shopping Cart
          <span style={{ fontWeight: 400, fontSize: '16px', color: C.textTer, marginLeft: '8px' }}>
            ({items.length} {items.length === 1 ? 'item' : 'items'})
          </span>
        </h1>

        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
          <div style={{ flex: 1 }}>
            {items.map((item) => (
              <div key={item.listing.id} style={{
                backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`,
                padding: '20px', marginBottom: '12px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <Link to={`/credit/${item.listing.id}`}
                      style={{ textDecoration: 'none', color: C.text, fontSize: '15px', fontWeight: 700 }}>
                      {item.listing.name}
                    </Link>
                    <p style={{ fontSize: '12px', color: C.textTer, margin: '4px 0 0 0' }}>
                      {item.listing.type} · {item.listing.registry} · {item.listing.registryId} · {item.listing.region}
                    </p>
                    <p style={{ fontSize: '13px', color: C.green, fontWeight: 600, margin: '4px 0 0 0' }}>
                      ₹{item.listing.pricePerTon.toLocaleString('en-IN')} / tCO2e
                    </p>
                  </div>
                  <button onClick={() => removeFromCart(item.listing.id)} style={{
                    padding: '4px 10px', borderRadius: '4px', border: '1px solid #fecaca',
                    backgroundColor: '#fef2f2', color: C.red, fontSize: '12px',
                    cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontWeight: 600,
                  }}>Remove</button>
                </div>

                <div style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  marginTop: '14px', paddingTop: '14px', borderTop: `1px solid ${C.border}`,
                }}>
                  <label style={{ fontSize: '12px', color: C.textTer }}>Tonnes:</label>
                  <input type="number" value={item.tons}
                    onChange={(e) => updateQuantity(item.listing.id, Math.min(item.listing.available, parseInt(e.target.value) || 0))}
                    min="1"
                    style={{
                      width: '110px', padding: '6px 10px', borderRadius: '4px',
                      border: `1px solid ${C.border}`, fontSize: '13px',
                      fontFamily: 'Inter, sans-serif', outline: 'none',
                    }}
                  />
                  <div style={{ marginLeft: 'auto', fontSize: '16px', fontWeight: 700, color: C.text }}>
                    ₹{(item.tons * item.listing.pricePerTon).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ width: '300px', flexShrink: 0 }}>
            <div style={{
              backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`,
              padding: '24px', position: 'sticky', top: '72px',
            }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '0 0 16px 0' }}>Order Summary</h3>

              {items.map((item) => (
                <div key={item.listing.id} style={{
                  display: 'flex', justifyContent: 'space-between',
                  fontSize: '12px', color: C.textSec, marginBottom: '8px',
                }}>
                  <span style={{ maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.listing.name}
                  </span>
                  <span style={{ fontWeight: 600 }}>
                    ₹{(item.tons * item.listing.pricePerTon).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              ))}

              <div style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '16px 0', borderTop: `1px solid ${C.border}`, marginTop: '12px',
              }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: C.textSec }}>Total</span>
                <span style={{ fontSize: '22px', fontWeight: 800, color: C.text }}>
                  ₹{totalPrice.toLocaleString('en-IN')}
                </span>
              </div>

              <div style={{ fontSize: '11px', color: C.textTer, marginBottom: '4px' }}>
                Total offset: {items.reduce((s, i) => s + i.tons, 0).toLocaleString('en-IN')} tCO2e
              </div>
              <div style={{ fontSize: '11px', color: C.textTer, marginBottom: '16px' }}>
                + 18% GST applicable at checkout
              </div>

              <button onClick={handleCheckout} disabled={checkingOut} style={{
                width: '100%', padding: '12px', borderRadius: '4px', border: 'none',
                backgroundColor: checkingOut ? C.textTer : C.red, color: '#fff',
                fontSize: '14px', fontWeight: 700, cursor: checkingOut ? 'wait' : 'pointer',
                fontFamily: 'Inter, sans-serif', marginBottom: '8px',
              }}>
                {checkingOut ? 'Processing...' : 'Proceed to Checkout'}
              </button>

              <Link to="/" style={{
                display: 'block', textAlign: 'center', fontSize: '13px',
                color: C.green, textDecoration: 'none', marginTop: '8px', fontWeight: 600,
              }}>Continue Shopping</Link>

              <div style={{
                marginTop: '20px', padding: '12px', backgroundColor: C.bg, borderRadius: '6px',
                fontSize: '11px', color: C.textTer, lineHeight: 1.6,
              }}>
                All credits include retirement certificates from Verra VCS or Gold Standard registries.
                Prices in INR. Payments via UPI, Net Banking, and Cards. Transactions processed within 2-3 business days.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
