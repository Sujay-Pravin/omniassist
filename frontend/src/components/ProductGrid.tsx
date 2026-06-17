interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  rating: number;
  review_count: number;
  image_url?: string;
  stock: number;
}

interface ProductGridProps {
  products: Product[];
  onProductClick: (product: Product) => void;
}

export function ProductGrid({ products, onProductClick }: ProductGridProps) {
  if (!products.length) {
    return (
      <div className="flex justify-center items-center py-16 bg-white border-3 border-[#1A1A1A] shadow-[5px_5px_0_#1A1A1A]">
        <p className="text-lg font-black uppercase tracking-wider text-[#6B7280]">
          No products found
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
      {products.map((product) => (
        <div
          key={product.id}
          onClick={() => onProductClick(product)}
          className="neo-card neo-card-interactive cursor-pointer overflow-hidden flex flex-col h-full bg-white"
        >
          {/* Image Placeholder */}
          <div
            className="relative h-44 flex items-center justify-center bg-[#F7F4EB] border-b-3 border-[#1A1A1A]"
          >
            <span
              className="text-4xl font-black text-[#1A1A1A] opacity-30 transition-transform duration-200 group-hover:scale-110"
            >
              ◆
            </span>

            {/* Category Badge */}
            <div className="absolute top-3 left-3">
              <span className="neo-badge neo-badge-blue shadow-[2px_2px_0_#1A1A1A] text-xs font-black">
                {product.category}
              </span>
            </div>

            {/* Low Stock Badge */}
            {product.stock < 5 && product.stock > 0 && (
              <div className="absolute top-3 right-3">
                <span className="neo-badge neo-badge-pink shadow-[2px_2px_0_#1A1A1A] text-xs font-black">
                  Low Stock
                </span>
              </div>
            )}

            {/* Out of Stock Badge */}
            {product.stock === 0 && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="neo-badge neo-badge-pink shadow-[3px_3px_0_#1A1A1A] text-sm font-black scale-110">
                  OUT OF STOCK
                </span>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="p-5 flex flex-col justify-between flex-grow gap-4">
            <div className="flex flex-col gap-2">
              <h3 className="text-base font-black text-[#1A1A1A] line-clamp-2 hover:underline">
                {product.name}
              </h3>

              {/* Rating */}
              <div className="flex items-center gap-2">
                <div className="flex gap-0.5 text-sm">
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
                <span className="text-xs font-bold text-[#6B7280]">
                  {product.rating.toFixed(1)} ({product.review_count})
                </span>
              </div>
            </div>

            <div className="border-t-2 border-[#1A1A1A] my-1" />

            {/* Price & Stock */}
            <div className="flex items-center justify-between">
              <div className="bg-[#FFE566] text-[#1A1A1A] px-3 py-1 border-3 border-[#1A1A1A] font-black text-xl shadow-[3px_3px_0_#1A1A1A]">
                ${product.price}
              </div>
              <div className="text-right">
                <p className="text-xs font-black uppercase text-[#6B7280]">Stock</p>
                <p
                  className={`text-sm font-black ${
                    product.stock > 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'
                  }`}
                >
                  {product.stock > 0 ? `${product.stock} units` : 'Out of Stock'}
                </p>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
