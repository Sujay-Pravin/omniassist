import { useEffect, useState } from 'react';
import { useCustomerStore } from '../stores/customerStore';
import { useProductStore } from '../stores/productStore';
import { useInsightStore } from '../stores/insightStore';
import { apiClient } from '../lib/api';
import { type Product } from '../stores/productStore';
import { ProductGrid } from '../components/ProductGrid';
import { ProductDetailModal } from '../components/ProductDetailModal';

const CATEGORIES = [
  'Gaming Laptops',
  'Ultrabooks',
  'Smartphones',
  'Tablets',
  'Accessories',
  'Monitors',
  'Keyboards',
  'Mice',
  'Audio',
  'Smart Home',
];

export function WebsitePage() {
  const customer = useCustomerStore((state) => state.customer);
  const products = useProductStore((state) => state.products);
  const filteredCategory = useProductStore((state) => state.filteredCategory);
  const searchTerm = useProductStore((state) => state.searchTerm);
  const setProducts = useProductStore((state) => state.setProducts);
  const setFilteredCategory = useProductStore((state) => state.setFilteredCategory);
  const setSearchTerm = useProductStore((state) => state.setSearchTerm);
  const insight = useInsightStore((state) => state.insight);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [recommendedProducts, setRecommendedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const allProducts = await apiClient.getProducts();
        setProducts(allProducts);

        if (customer) {
          const recs = await apiClient.getRecommendedProducts(customer.id);
          setRecommendedProducts(recs);
        }

        setLoading(false);
      } catch (error) {
        console.error('Error loading products:', error);
        setLoading(false);
      }
    };

    loadData();
  }, [customer, setProducts]);

  useEffect(() => {
    if (selectedProduct && customer) {
      apiClient.trackEvent({
        customer_id: customer.id,
        event_type: 'viewed_product',
        channel: 'website',
        product_id: selectedProduct.id,
        metadata: { product_name: selectedProduct.name },
      }).catch(console.error);
    }
  }, [selectedProduct, customer]);

  let displayedProducts = products;

  if (filteredCategory) {
    displayedProducts = displayedProducts.filter(
      (p) => p.category === filteredCategory
    );
  }

  if (searchTerm) {
    const searchLower = searchTerm.toLowerCase();
    displayedProducts = displayedProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(searchLower) ||
        p.description.toLowerCase().includes(searchLower)
    );
  }

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term && customer) {
      apiClient.trackEvent({
        customer_id: customer.id,
        event_type: 'searched_product',
        channel: 'website',
        metadata: { search_term: term },
      }).catch(console.error);
    }
  };

  const trendingProducts = products
    .sort((a, b) => b.rating * b.review_count - a.rating * a.review_count)
    .slice(0, 8);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7]">
        <div className="neo-card p-8 bg-white max-w-sm text-center animate-slide-in">
          <div className="w-12 h-12 border-4 border-[#1A1A1A] border-t-[#FFE566] rounded-full mx-auto mb-4 animate-spin" />
          <p className="text-lg font-black uppercase tracking-wider text-[#1A1A1A]">
            Loading Products...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-24">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-16">

        {/* Hero Section */}
        <div className="text-center space-y-4 pt-4">
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tight text-[#1A1A1A]">
            <span className="bg-[#FF6B9D] text-white px-5 py-2 border-4 border-[#1A1A1A] inline-block shadow-[5px_5px_0_#1A1A1A] rotate-[-1deg]">
              Explore Products
            </span>
          </h1>
          <p className="text-base font-bold max-w-lg mx-auto text-[#6B7280]">
            Discover the perfect products tailored to your interests. Persistent AI-powered insights across your journey.
          </p>
        </div>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
          <div className="flex-grow">
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full neo-input"
            />
          </div>
          <button
            onClick={() => {
              setFilteredCategory(null);
              setSearchTerm('');
            }}
            className="neo-btn neo-btn-pink font-black text-sm uppercase tracking-wider py-3 shadow-[3px_3px_0_#1A1A1A] cursor-pointer"
          >
            Clear Filters
          </button>
        </div>

        {/* Category Filter */}
        <div className="space-y-4">
          <h3 className="text-lg font-black uppercase tracking-wider text-[#1A1A1A]">
            Browse by Category
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {CATEGORIES.map((category) => {
              const isSelected = filteredCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setFilteredCategory(isSelected ? null : category)}
                  className={`px-4 py-2.5 border-3 text-sm font-black tracking-wide uppercase transition-all duration-100 ${
                    isSelected
                      ? 'bg-[#FFE566] text-[#1A1A1A] border-[#1A1A1A] shadow-[3px_3px_0_#1A1A1A] translate-y-[-2px]'
                      : 'bg-white text-[#2D3748] border-[#1A1A1A] hover:bg-[#F7F4EB] hover:translate-y-[-2px] hover:shadow-[3px_3px_0_#1A1A1A] active:translate-y-[0px] active:shadow-[1px_1px_0_#1A1A1A]'
                  } cursor-pointer`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Trending Products */}
        {trendingProducts.length > 0 && !filteredCategory && !searchTerm && (
          <section className="space-y-6 pt-4 border-t-4 border-[#1A1A1A]">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-black uppercase text-[#1A1A1A] inline-block bg-[#FFE566] px-4 py-1.5 border-3 border-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A] self-start">
                Trending Now
              </h2>
              <p className="text-sm font-bold text-[#6B7280]">
                Most popular products this week
              </p>
            </div>
            <ProductGrid products={trendingProducts.slice(0, 8)} onProductClick={setSelectedProduct} />
          </section>
        )}

        {/* All Products */}
        <section className="space-y-6 pt-4 border-t-4 border-[#1A1A1A]">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-black uppercase text-[#1A1A1A] inline-block bg-[#7EB6FF] px-4 py-1.5 border-3 border-[#1A1A1A] shadow-[4px_4px_0_#1A1A1A] self-start">
              {filteredCategory ? `${filteredCategory}` : 'All Products'}
            </h2>
            <p className="text-sm font-bold text-[#6B7280]">
              {displayedProducts.length} product{displayedProducts.length !== 1 ? 's' : ''} found
            </p>
          </div>
          {displayedProducts.length > 0 ? (
            <ProductGrid products={displayedProducts} onProductClick={setSelectedProduct} />
          ) : (
            <div className="bg-white border-3 border-[#1A1A1A] p-12 text-center shadow-[4px_4px_0_#1A1A1A]">
              <p className="text-lg font-black uppercase text-[#6B7280]">
                No products found matching your search
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Product Detail Modal */}
      <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </div>
  );
}
