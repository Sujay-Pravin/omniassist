import { useEffect, useState } from 'react';
import { useCartStore } from '../stores/cartStore';
import { apiClient } from '../lib/api';

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  rating: number;
  review_count: number;
  description: string;
  tags: string[];
  stock: number;
  related_product_ids?: string[];
}

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductDetailModal({ product, onClose }: ProductDetailModalProps) {
  const addItem = useCartStore((state) => state.addItem);
  const [addedSuccess, setAddedSuccess] = useState(false);

  useEffect(() => {
    if (product) {
      apiClient.trackEvent({
        customer_id: '550e8400-e29b-41d4-a716-446655440000',
        event_type: 'viewed_product',
        channel: 'website',
        product_name: product.name,
        product_id: product.id,
      });
    }
  }, [product]);

  if (!product) return null;

  const handleAddToCart = () => {
    addItem({
      product_id: product.id,
      name: product.name,
      price: product.price,
      quantity: 1,
    });

    setAddedSuccess(true);
    setTimeout(() => setAddedSuccess(false), 2500);

    apiClient.trackEvent({
      customer_id: '550e8400-e29b-41d4-a716-446655440000',
      event_type: 'added_to_cart',
      channel: 'website',
      product_name: product.name,
      product_id: product.id,
    });
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-black/60"
      onClick={onClose}
    >
      <div
        className="bg-white border-4 border-[#1A1A1A] shadow-[8px_8px_0_#1A1A1A] max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[#FFE566] border-b-3 border-[#1A1A1A] p-5 flex items-center justify-between z-10">
          <h2 className="text-xl font-black uppercase tracking-wider text-[#1A1A1A]">
            Product Details
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center border-2 border-[#1A1A1A] bg-white hover:bg-[#FF6B9D] font-black text-base transition-all active:translate-y-[2px] active:shadow-none shadow-[2px_2px_0_#1A1A1A] cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Image */}
            <div className="flex flex-col gap-6">
              <div className="h-64 md:h-80 bg-[#F7F4EB] border-3 border-[#1A1A1A] flex items-center justify-center text-5xl text-[#1A1A1A] opacity-30 shadow-[4px_4px_0_#1A1A1A]">
                ◆
              </div>
            </div>

            {/* Details */}
            <div className="flex flex-col gap-5">
              {/* Category */}
              <div>
                <span className="neo-badge neo-badge-blue shadow-[2px_2px_0_#1A1A1A] text-xs font-black">
                  {product.category}
                </span>
              </div>

              {/* Title & Rating */}
              <div>
                <h1 className="text-2xl md:text-3xl font-black text-[#1A1A1A] mb-2 leading-tight">
                  {product.name}
                </h1>
                <div className="flex items-center gap-2 text-sm font-bold text-[#6B7280]">
                  <div className="flex gap-0.5">
                    {Array(Math.floor(product.rating))
                      .fill(0)
                      .map((_, i) => (
                        <span key={i} className="text-[#FFE566] filter drop-shadow-[1px_1px_0_#1A1A1A]">★</span>
                      ))}
                    {Array(5 - Math.floor(product.rating))
                      .fill(0)
                      .map((_, i) => (
                        <span key={`e${i}`} className="text-[#E5E7EB] filter drop-shadow-[1px_1px_0_#1A1A1A]">★</span>
                      ))}
                  </div>
                  <span>
                    {product.rating.toFixed(1)} ({product.review_count} reviews)
                  </span>
                </div>
              </div>

              <div className="border-t-2 border-[#1A1A1A] my-1" />

              {/* Price & Stock */}
              <div className="flex items-end justify-between">
                <div className="bg-[#FFE566] text-[#1A1A1A] px-4 py-1.5 border-3 border-[#1A1A1A] font-black text-2xl shadow-[3px_3px_0_#1A1A1A]">
                  ${product.price}
                </div>
                <div className="text-right">
                  <p className="text-xs font-black uppercase text-[#6B7280]">Available Stock</p>
                  <p
                    className={`text-sm font-black ${
                      product.stock > 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                    }`}
                  >
                    {product.stock > 0 ? `${product.stock} units` : 'Out of Stock'}
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-1.5">
                  Description
                </h3>
                <p className="text-sm text-[#2D3748] leading-relaxed font-semibold">
                  {product.description}
                </p>
              </div>

              {/* Tags */}
              {product.tags && product.tags.length > 0 && (
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider text-[#1A1A1A] mb-2">
                    Features
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag) => (
                      <span
                        key={tag}
                        className="neo-badge neo-badge-lilac shadow-[2px_2px_0_#1A1A1A] text-xs font-bold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t-2 border-[#1A1A1A] my-1" />

              {addedSuccess && (
                <div className="p-3 border-3 border-[#1A1A1A] bg-[#7AE8A3] text-xs font-black uppercase shadow-[3px_3px_0_#1A1A1A] text-center animate-pop-in text-[#1A1A1A]">
                  ✓ {product.name} Added to Cart!
                </div>
              )}

              {/* Add to Cart */}
              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className={`w-full py-3.5 text-base ${
                  product.stock > 0
                    ? 'neo-btn neo-btn-pink w-full shadow-[4px_4px_0_#1A1A1A] hover:shadow-[5px_5px_0_#1A1A1A]'
                    : 'neo-btn-disabled'
                }`}
              >
                {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
