import { useState } from 'react';
import { useCartStore } from '../stores/cartStore';
import { useCustomerStore } from '../stores/customerStore';
import { apiClient } from '../lib/api';

export function CartPage() {
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);
  const getTotalPrice = useCartStore((state) => state.getTotalPrice);
  const customer = useCustomerStore((state) => state.customer);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  const handleCheckout = async () => {
    if (!customer) return;

    for (const item of items) {
      await apiClient.trackEvent({
        customer_id: customer.id,
        event_type: 'purchase_completed',
        channel: 'website',
        product_id: item.product_id,
        metadata: { quantity: item.quantity, total: item.price * item.quantity },
      }).catch(console.error);
    }

    clearCart();
    setCheckoutSuccess(true);
    setTimeout(() => setCheckoutSuccess(false), 5000);
  };

  const subtotal = getTotalPrice();
  const shipping = subtotal > 0 ? (subtotal > 100 ? 0 : 10) : 0;
  const tax = subtotal * 0.1;
  const total = subtotal + shipping + tax;

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-24">
      <div className="max-w-6xl mx-auto px-6 py-16">
        {/* Title */}
        <h1 className="text-4xl md:text-6xl font-black uppercase text-[#1A1A1A] inline-block bg-[#FFE566] px-5 py-2.5 border-4 border-[#1A1A1A] shadow-[5px_5px_0_#1A1A1A] rotate-[-1deg] mb-12">
          Shopping Cart
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-6">
            {items.length === 0 ? (
              <div className="neo-card p-12 text-center bg-white flex flex-col items-center shadow-[6px_6px_0_#1A1A1A]">
                {checkoutSuccess ? (
                  <>
                    <div className="text-4xl mb-4 p-3 border-3 border-[#1A1A1A] bg-[#7AE8A3] rounded shadow-[3px_3px_0_#1A1A1A] animate-pop-in">🎉</div>
                    <p className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-1">
                      Checkout Successful!
                    </p>
                    <p className="text-sm font-bold text-[#6B7280]">
                      Your order has been placed. Thank you for your purchase!
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-4xl mb-4 p-3 border-3 border-[#1A1A1A] bg-[#FFFDF7] rounded shadow-[3px_3px_0_#1A1A1A]">🛒</div>
                    <p className="text-lg font-black uppercase tracking-wider text-[#1A1A1A] mb-1">
                      Your cart is empty
                    </p>
                    <p className="text-sm font-bold text-[#6B7280]">
                      Add products to get started
                    </p>
                  </>
                )}
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.product_id}
                  className="neo-card p-6 flex flex-col sm:flex-row items-center gap-6 bg-white hover:translate-y-[-2px] transition-all"
                >
                  {/* Image Placeholder */}
                  <div className="w-20 h-20 bg-[#F7F4EB] border-3 border-[#1A1A1A] flex items-center justify-center flex-shrink-0 text-3xl text-[#1A1A1A] opacity-30 shadow-[2px_2px_0_#1A1A1A]">
                    ◆
                  </div>

                  {/* Info */}
                  <div className="flex-grow text-center sm:text-left">
                    <h3 className="text-lg font-black text-[#1A1A1A] truncate max-w-[280px] sm:max-w-[320px]">
                      {item.name}
                    </h3>
                    <p className="text-sm font-bold text-[#6B7280] mt-1">
                      ${item.price.toFixed(2)} per unit
                    </p>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center border-3 border-[#1A1A1A] bg-white shadow-[2px_2px_0_#1A1A1A]">
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                      className="w-8 h-8 flex items-center justify-center font-black text-lg bg-white hover:bg-[#FFE566] transition-colors border-r-3 border-[#1A1A1A] cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-9 text-center font-black text-sm text-[#1A1A1A]">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                      className="w-8 h-8 flex items-center justify-center font-black text-lg bg-white hover:bg-[#FFE566] transition-colors border-l-3 border-[#1A1A1A] cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  {/* Price */}
                  <div className="bg-[#FFE566] text-[#1A1A1A] px-3.5 py-1.5 border-3 border-[#1A1A1A] font-black text-lg shadow-[2px_2px_0_#1A1A1A] min-w-[95px] text-center">
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>

                  {/* Remove */}
                  <button
                    onClick={() => removeItem(item.product_id)}
                    className="neo-btn neo-btn-pink py-1.5 px-3 text-xs shadow-[2.5px_2.5px_0_#1A1A1A] active:translate-y-[2px] active:shadow-none hover:shadow-[3px_3px_0_#1A1A1A] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Order Summary */}
          <div className="neo-card p-6 md:p-8 bg-white h-fit lg:sticky lg:top-24 shadow-[6px_6px_0_#1A1A1A]">
            <h2 className="text-xl font-black uppercase tracking-wider text-[#1A1A1A] mb-6 pb-2 border-b-3 border-[#1A1A1A]">
              Order Summary
            </h2>

            <div className="space-y-4 mb-8 text-sm font-bold text-[#1A1A1A]">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Shipping</span>
                <span>{shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7280]">Tax (10%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>

              <div className="pt-4 flex items-center justify-between border-t-3 border-dashed border-[#1A1A1A]">
                <span className="text-base font-black uppercase">Total</span>
                <span className="text-2xl font-black text-[#1A1A1A]">
                  ${total.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={items.length === 0}
              className={`w-full py-4 text-base ${
                items.length > 0
                  ? 'neo-btn neo-btn-pink shadow-[4px_4px_0_#1A1A1A] hover:shadow-[5px_5px_0_#1A1A1A]'
                  : 'neo-btn-disabled'
              }`}
            >
              Proceed to Checkout
            </button>

            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="w-full mt-3 neo-btn neo-btn-secondary py-2.5 text-xs shadow-[3px_3px_0_#1A1A1A] border-3 border-[#1A1A1A] hover:bg-[#F7F4EB] cursor-pointer"
              >
                Clear Cart
              </button>
            )}

            {shipping === 0 && subtotal > 100 && (
              <div className="mt-4 p-3 border-3 border-[#1A1A1A] bg-[#7AE8A3] text-xs font-black uppercase shadow-[3px_3px_0_#1A1A1A]">
                ✓ Free shipping applied!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
