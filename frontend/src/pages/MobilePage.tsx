import { useEffect, useState } from 'react';
import { useCustomerStore } from '../stores/customerStore';
import { useProductStore, type Product } from '../stores/productStore';
import { useInsightStore } from '../stores/insightStore';
import { useCartStore } from '../stores/cartStore';
import { apiClient } from '../lib/api';
import { ProductDetailModal } from '../components/ProductDetailModal';

export function MobilePage() {
  const customer = useCustomerStore((state) => state.customer);
  const products = useProductStore((state) => state.products);
  const insight = useInsightStore((state) => state.insight);
  const setProducts = useProductStore((state) => state.setProducts);
  const cartItems = useCartStore((state) => state.items);
  const addCartItem = useCartStore((state) => state.addItem);
  const removeCartItem = useCartStore((state) => state.removeItem);
  const updateCartQuantity = useCartStore((state) => state.updateQuantity);
  const clearCart = useCartStore((state) => state.clearCart);

  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Local Wishlist state
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const data = await apiClient.getProducts();
        setProducts(data);
      } catch (error) {
        console.error('Error loading products:', error);
      } finally {
        setLoading(false);
      }
    };
    if (products.length === 0) {
      loadProducts();
    } else {
      setLoading(false);
    }
  }, [products.length, setProducts]);

  const toggleWishlist = (productId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop from opening the details modal
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleMobileCheckout = async () => {
    if (!customer) return;

    for (const item of cartItems) {
      await apiClient.trackEvent({
        customer_id: customer.id,
        event_type: 'purchase_completed',
        channel: 'mobile',
        product_id: item.product_id,
        metadata: { quantity: item.quantity, total: item.price * item.quantity, source: 'mobile_emulator' },
      }).catch(console.error);
    }

    clearCart();
    setCheckoutSuccess(true);
    setTimeout(() => setCheckoutSuccess(false), 3000);
  };

  const displayedProducts = searchTerm
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.description.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : products;

  const totalCartQty = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FFFDF7] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm flex flex-col items-center animate-slide-in">
        {/* Phone Header Indicator */}
        <div className="bg-[#FFE566] text-[#1A1A1A] w-[340px] text-center py-2.5 border-4 border-[#1A1A1A] border-b-0 font-black text-xs uppercase tracking-widest shadow-[4px_4px_0_#1A1A1A] z-10">
          Mobile Emulator
        </div>

        {/* Outer Phone Frame */}
        <div className="w-[340px] bg-white border-4 border-[#1A1A1A] shadow-[8px_8px_0_#1A1A1A] relative overflow-hidden flex flex-col">
          
          {/* Inner Screen */}
          <div className="h-[580px] flex flex-col relative bg-[#FFFDF7]">
            
            {/* Status Bar */}
            <div className="flex justify-between items-center px-4 py-2 text-[10px] font-black border-b-2 border-[#1A1A1A] bg-white text-[#1A1A1A] z-20">
              <span>9:41 AM</span>
              <div className="flex items-center gap-1">
                <span>5G</span>
                <span>100% 🔋</span>
              </div>
            </div>

            {/* Simulated App Bar */}
            <div className="flex justify-between items-center px-4 py-2.5 border-b-3 border-[#1A1A1A] bg-white text-[#1A1A1A] z-20">
              <span className="font-black tracking-tight text-[#1A1A1A] text-sm uppercase">
                ⚡ OmniStore
              </span>
              <span className="text-xs bg-[#FFE566] border-2 border-[#1A1A1A] px-2 py-0.5 font-black uppercase">
                Mobile
              </span>
            </div>

            {/* Scrollable Content Area */}
            <div className="flex-grow overflow-y-auto p-3 pb-20 custom-scrollbar z-10">
              
              {/* HOME TAB */}
              {activeTab === 'home' && (
                <div className="space-y-4 animate-slide-in">
                  {/* Customer Segment Insight Card */}
                  {insight && (
                    <div className="p-3 bg-[#FFE566] border-3 border-[#1A1A1A] shadow-[2.5px_2.5px_0_#1A1A1A] rounded">
                      <p className="text-[10px] font-black uppercase tracking-wider text-[#6B7280]">
                        AI Recommendations Segment
                      </p>
                      <p className="font-black text-sm text-[#1A1A1A] mt-0.5">
                        🎯 {insight.predicted_category || 'General Shopping'}
                      </p>
                      <p className="text-[9px] font-bold text-[#1A1A1A] mt-1 bg-white border border-[#1A1A1A] px-1.5 py-0.5 inline-block">
                        Intent Score: {Math.round(insight.purchase_intent_score * 100)}%
                      </p>
                    </div>
                  )}

                  <div>
                    <h2 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-3">
                      Products for You
                    </h2>
                    {loading ? (
                      <div className="text-center py-12">
                        <div className="w-8 h-8 border-3 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto mb-2" />
                        <span className="text-xs font-black uppercase tracking-wider">Loading...</span>
                      </div>
                    ) : (
                      /* Compact Custom Mobile 2-Column Grid */
                      <div className="grid grid-cols-2 gap-3">
                        {products.map((product) => {
                          const isWishlisted = wishlist.includes(product.id);
                          return (
                            <div
                              key={product.id}
                              onClick={() => setSelectedProduct(product)}
                              className="border-3 border-[#1A1A1A] bg-white p-2.5 flex flex-col justify-between cursor-pointer hover:translate-y-[-1px] transition-transform shadow-[2px_2px_0_#1A1A1A] rounded relative"
                            >
                              {/* Wishlist Heart Overlay */}
                              <button
                                onClick={(e) => toggleWishlist(product.id, e)}
                                className="absolute top-1.5 right-1.5 w-6 h-6 border-2 border-[#1A1A1A] bg-white hover:bg-[#FF6B9D] rounded-full flex items-center justify-center text-xs shadow-[1px_1px_0_#1A1A1A] cursor-pointer"
                              >
                                {isWishlisted ? '❤️' : '🖤'}
                              </button>

                              {/* Small Thumbnail */}
                              <div className="h-20 bg-[#F7F4EB] border-2 border-[#1A1A1A] flex items-center justify-center text-xl text-[#1A1A1A] opacity-20 mb-2">
                                ◆
                              </div>

                              <div>
                                <span className="text-[9px] font-black uppercase text-[#FF6B9D] block mb-0.5">
                                  {product.category}
                                </span>
                                <h3 className="text-xs font-black text-[#1A1A1A] line-clamp-2 leading-tight">
                                  {product.name}
                                </h3>
                              </div>

                              <div className="mt-2 pt-2 border-t border-dashed border-[#1A1A1A] flex items-center justify-between">
                                <span className="text-xs font-black text-[#1A1A1A]">
                                  ${product.price}
                                </span>
                                <span className="text-[9px] font-bold text-[#6B7280]">
                                  {product.stock > 0 ? `${product.stock} left` : 'Out'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SEARCH TAB */}
              {activeTab === 'search' && (
                <div className="space-y-4 animate-slide-in">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search products..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full border-3 border-[#1A1A1A] bg-white p-2.5 pr-8 text-xs font-bold outline-none shadow-[2px_2px_0_#1A1A1A] rounded focus:shadow-[2px_2px_0_#FFE566]"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-2.5 top-3.5 text-xs font-bold text-[#6B7280] hover:text-[#1A1A1A]"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div>
                    <h2 className="text-xs font-black uppercase tracking-wider text-[#1A1A1A] mb-3">
                      Search Results ({displayedProducts.length})
                    </h2>
                    {loading ? (
                      <div className="text-center py-12">
                        <div className="w-8 h-8 border-3 border-[#1A1A1A] border-t-[#FFE566] rounded-full animate-spin mx-auto mb-2" />
                      </div>
                    ) : displayedProducts.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3">
                        {displayedProducts.map((product) => {
                          const isWishlisted = wishlist.includes(product.id);
                          return (
                            <div
                              key={product.id}
                              onClick={() => setSelectedProduct(product)}
                              className="border-3 border-[#1A1A1A] bg-white p-2.5 flex flex-col justify-between cursor-pointer hover:translate-y-[-1px] transition-transform shadow-[2px_2px_0_#1A1A1A] rounded relative"
                            >
                              <button
                                onClick={(e) => toggleWishlist(product.id, e)}
                                className="absolute top-1.5 right-1.5 w-6 h-6 border-2 border-[#1A1A1A] bg-white hover:bg-[#FF6B9D] rounded-full flex items-center justify-center text-xs shadow-[1px_1px_0_#1A1A1A] cursor-pointer"
                              >
                                {isWishlisted ? '❤️' : '🖤'}
                              </button>

                              <div className="h-20 bg-[#F7F4EB] border-2 border-[#1A1A1A] flex items-center justify-center text-xl text-[#1A1A1A] opacity-20 mb-2">
                                ◆
                              </div>

                              <div>
                                <span className="text-[9px] font-black uppercase text-[#FF6B9D] block mb-0.5">
                                  {product.category}
                                </span>
                                <h3 className="text-xs font-black text-[#1A1A1A] line-clamp-2 leading-tight">
                                  {product.name}
                                </h3>
                              </div>

                              <div className="mt-2 pt-2 border-t border-dashed border-[#1A1A1A] flex items-center justify-between">
                                <span className="text-xs font-black text-[#1A1A1A]">
                                  ${product.price}
                                </span>
                                <span className="text-[9px] font-bold text-[#6B7280]">
                                  {product.stock > 0 ? `${product.stock} left` : 'Out'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="bg-white border-3 border-[#1A1A1A] p-6 text-center shadow-[2px_2px_0_#1A1A1A] rounded">
                        <p className="text-xs font-black uppercase text-[#6B7280]">
                          No products found
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* WISHLIST TAB */}
              {activeTab === 'wishlist' && (
                <div className="space-y-4 animate-slide-in">
                  <h2 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A]">
                    My Wishlist
                  </h2>
                  
                  {wishlist.length === 0 ? (
                    <div className="bg-white border-3 border-[#1A1A1A] p-8 text-center shadow-[2px_2px_0_#1A1A1A] rounded">
                      <div className="text-3xl mb-2">❤️</div>
                      <p className="text-xs font-black uppercase text-[#6B7280]">
                        Wishlist is empty
                      </p>
                      <p className="text-[10px] font-bold text-[#9CA3AF] mt-1">
                        Tap hearts on products to save them
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      {products
                        .filter((p) => wishlist.includes(p.id))
                        .map((product) => (
                          <div
                            key={product.id}
                            onClick={() => setSelectedProduct(product)}
                            className="border-3 border-[#1A1A1A] bg-white p-2.5 flex flex-col justify-between cursor-pointer hover:translate-y-[-1px] transition-transform shadow-[2px_2px_0_#1A1A1A] rounded relative"
                          >
                            <button
                              onClick={(e) => toggleWishlist(product.id, e)}
                              className="absolute top-1.5 right-1.5 w-6 h-6 border-2 border-[#1A1A1A] bg-white hover:bg-[#FF6B9D] rounded-full flex items-center justify-center text-xs shadow-[1px_1px_0_#1A1A1A] cursor-pointer"
                            >
                              ❤️
                            </button>

                            <div className="h-20 bg-[#F7F4EB] border-2 border-[#1A1A1A] flex items-center justify-center text-xl text-[#1A1A1A] opacity-20 mb-2">
                              ◆
                            </div>

                            <div>
                              <h3 className="text-xs font-black text-[#1A1A1A] line-clamp-2 leading-tight">
                                {product.name}
                              </h3>
                            </div>

                            <div className="mt-2 pt-2 border-t border-dashed border-[#1A1A1A] flex items-center justify-between">
                              <span className="text-xs font-black text-[#1A1A1A]">
                                ${product.price}
                              </span>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* CART TAB */}
              {activeTab === 'cart' && (
                <div className="space-y-4 animate-slide-in">
                  <h2 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A]">
                    Shopping Cart
                  </h2>

                  {checkoutSuccess && (
                    <div className="bg-[#7AE8A3] border-3 border-[#1A1A1A] p-3 text-xs font-black uppercase shadow-[2px_2px_0_#1A1A1A] rounded">
                      🎉 Order placed successfully!
                    </div>
                  )}

                  {cartItems.length === 0 ? (
                    <div className="bg-white border-3 border-[#1A1A1A] p-8 text-center shadow-[2px_2px_0_#1A1A1A] rounded">
                      <div className="text-3xl mb-2">🛒</div>
                      <p className="text-xs font-black uppercase text-[#6B7280]">
                        Cart is empty
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {cartItems.map((item) => (
                        <div
                          key={item.product_id}
                          className="border-3 border-[#1A1A1A] bg-white p-3 flex items-center gap-3 shadow-[2px_2px_0_#1A1A1A] rounded"
                        >
                          <div className="flex-grow min-w-0">
                            <h3 className="text-xs font-black text-[#1A1A1A] truncate">
                              {item.name}
                            </h3>
                            <p className="text-[10px] font-bold text-[#6B7280] mt-0.5">
                              ${item.price.toFixed(2)} x {item.quantity}
                            </p>
                          </div>

                          {/* Mobile Qty Control */}
                          <div className="flex items-center border-2 border-[#1A1A1A] bg-white text-xs">
                            <button
                              onClick={() => updateCartQuantity(item.product_id, item.quantity - 1)}
                              className="w-5 h-5 flex items-center justify-center font-black bg-white hover:bg-[#FFE566] border-r-2 border-[#1A1A1A]"
                            >
                              −
                            </button>
                            <span className="w-5 text-center font-black text-[10px]">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateCartQuantity(item.product_id, item.quantity + 1)}
                              className="w-5 h-5 flex items-center justify-center font-black bg-white hover:bg-[#FFE566] border-l-2 border-[#1A1A1A]"
                            >
                              +
                            </button>
                          </div>

                          <button
                            onClick={() => removeCartItem(item.product_id)}
                            className="p-1 border-2 border-[#1A1A1A] bg-[#FF6B9D] hover:bg-white text-[9px] font-black uppercase shadow-[1px_1px_0_#1A1A1A] active:translate-y-[1px] active:shadow-none cursor-pointer"
                          >
                            Del
                          </button>
                        </div>
                      ))}

                      {/* Summary & Checkout */}
                      <div className="border-3 border-[#1A1A1A] bg-[#F7F4EB] p-3 shadow-[2px_2px_0_#1A1A1A] rounded space-y-2 text-xs font-bold text-[#1A1A1A]">
                        <div className="flex justify-between">
                          <span className="text-[#6B7280]">Total Items:</span>
                          <span>{totalCartQty}</span>
                        </div>
                        <div className="flex justify-between text-sm font-black pt-1.5 border-t border-dashed border-[#1A1A1A]">
                          <span>Subtotal:</span>
                          <span>${cartSubtotal.toFixed(2)}</span>
                        </div>
                        
                        <button
                          onClick={handleMobileCheckout}
                          className="w-full mt-2 neo-btn neo-btn-pink py-2 text-xs shadow-[2px_2px_0_#1A1A1A] active:translate-y-[1px]"
                        >
                          Checkout
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Tab Bar inside Phone container */}
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-white border-t-3 border-[#1A1A1A] flex justify-around items-center z-20">
              {[
                { id: 'home', label: '🏠' },
                { id: 'search', label: '🔍' },
                { id: 'wishlist', label: '❤️' },
                { id: 'cart', label: '🛒' },
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setCheckoutSuccess(false);
                    }}
                    className={`text-lg p-2 rounded border-2 transition-all relative ${
                      isActive
                        ? 'bg-[#FFE566] text-[#1A1A1A] border-[#1A1A1A] shadow-[2px_2px_0_#1A1A1A] translate-y-[-2px]'
                        : 'bg-transparent text-[#6B7280] border-transparent hover:bg-[#F7F4EB]'
                    } cursor-pointer`}
                  >
                    {tab.label}
                    {tab.id === 'cart' && totalCartQty > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-[#FF6B9D] text-white border border-[#1A1A1A] text-[8px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-[1px_1px_0_#1A1A1A]">
                        {totalCartQty}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

          </div>
        </div>
      </div>
      
      {/* Product Detail Modal */}
      <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />

      {/* Hide scrollbar utility for phone viewport */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .custom-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
