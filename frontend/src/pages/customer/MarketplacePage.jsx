import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, Search, ShieldCheck, X } from 'lucide-react';
import { productApi } from '../../services/domainServices';
import { useLanguage } from '../../context/LanguageContext';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
} from '../../components/common/UI';
import { formatCategoryLabel, formatCurrency } from '../../utils/formatters';

export const MarketplacePage = () => {
  const { language } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    maxPrice: '',
    sustainabilityStatus: '',
  });
  const [selectedDetail, setSelectedDetail] = useState(null);

  const loadProducts = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const data = await productApi.list(activeFilters);
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const openDetails = useCallback(async (productId) => {
    try {
      const detail = await productApi.getById(productId);
      setSelectedDetail(detail);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadProducts(filters);
  }, []);

  useEffect(() => {
    const productParam = searchParams.get('product');
    if (productParam) {
      openDetails(productParam);
    }
  }, [searchParams, openDetails]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadProducts(filters);
  };

  const closeDetails = () => {
    setSelectedDetail(null);
    if (searchParams.get('product')) {
      searchParams.delete('product');
      setSearchParams(searchParams, { replace: true });
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Sustainable Product Marketplace</h1>
        <p className="text-sm text-stone-600 mt-1">
          Browse approved sustainable products from verified makers and manufacturers.
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      <Card>
        <CardBody className="p-4">
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="md:col-span-2">
              <Input
                label="Search Products (EN / தமிழ்)"
                placeholder="Search reusable bottles, organic soaps, bamboo..."
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              />
            </div>
            <Select
              label="Category"
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            >
              <option value="">All Categories</option>
              <option value="handicraft">Handicraft</option>
              <option value="eco_friendly">Eco-Friendly</option>
              <option value="sustainable_lifestyle">Sustainable Lifestyle</option>
              <option value="organic">Organic</option>
              <option value="sustainable_packaging">Sustainable Packaging</option>
            </Select>
            <Input
              label="Max Price (₹)"
              type="number"
              placeholder="e.g. 600"
              value={filters.maxPrice}
              onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value }))}
            />
            <Select
              label="Sustainability Evidence"
              value={filters.sustainabilityStatus}
              onChange={(e) => setFilters((f) => ({ ...f, sustainabilityStatus: e.target.value }))}
            >
              <option value="">Any Status</option>
              <option value="verified">Verified Only</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="supplier_declared">Supplier Declared</option>
            </Select>
            <Button type="submit" className="w-full">
              <Search className="w-4 h-4" /> Search
            </Button>
          </form>
        </CardBody>
      </Card>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : products.length === 0 ? (
        <EmptyState
          title="No Matching Sustainable Products"
          description="Try broadening your search query, price ceiling, or sustainability filter."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <Card key={p._id} className="overflow-hidden flex flex-col hover:border-forest-200 transition-colors">
              <div className="aspect-[4/3] bg-stone-100 overflow-hidden">
                {p.images?.[0]?.url ? (
                  <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="h-full flex items-center justify-center text-stone-400">
                    <Package className="w-8 h-8" />
                  </div>
                )}
              </div>
              <CardBody className="flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-medium text-forest-700">{formatCategoryLabel(p.category)}</span>
                    <StatusBadge status={p.sustainabilityStatus} />
                  </div>
                  <h3 className="font-semibold text-stone-900 text-sm line-clamp-1">
                    {language === 'ta' && p.nameTa ? p.nameTa : p.name}
                  </h3>
                  <p className="text-xs text-stone-500 mt-1 line-clamp-1">
                    {p.supplier?.businessName || 'Verified Supplier'} • MOQ {p.moq}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                  <span className="text-sm font-semibold text-stone-900">{formatCurrency(p.basePrice)}</span>
                  <Button variant="outline" size="sm" onClick={() => openDetails(p._id)}>
                    View Details
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-stone-900/50 flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-semibold text-base text-stone-900">{selectedDetail.product.name}</h3>
              <button type="button" onClick={closeDetails} className="p-1 rounded hover:bg-stone-100">
                <X className="w-5 h-5 text-stone-600" />
              </button>
            </div>
            <CardBody className="space-y-4 text-sm">
              <p className="text-stone-600 leading-relaxed">{selectedDetail.product.description}</p>
              <div className="grid grid-cols-2 gap-3 text-xs bg-[#FAF9F6] border border-stone-200 p-4 rounded-lg">
                <div><span className="text-stone-500">Base Price:</span> <strong>{formatCurrency(selectedDetail.product.basePrice)}</strong></div>
                <div><span className="text-stone-500">MOQ:</span> <strong>{selectedDetail.product.moq} units</strong></div>
                <div><span className="text-stone-500">Available Stock:</span> <strong>{selectedDetail.product.availableStock}</strong></div>
                <div><span className="text-stone-500">Monthly Capacity:</span> <strong>{selectedDetail.product.monthlyProductionCapacity}</strong></div>
                <div><span className="text-stone-500">Lead Time:</span> <strong>{selectedDetail.product.productionTimeDays} days</strong></div>
                <div><span className="text-stone-500">Customization:</span> <strong>{selectedDetail.product.customizationAvailable ? `Yes (+${formatCurrency(selectedDetail.product.customizationCharge)})` : 'No'}</strong></div>
              </div>

              <div>
                <h4 className="font-semibold text-stone-900 text-xs uppercase tracking-wider mb-2">
                  Supplier Verification & Sustainability Evidence
                </h4>
                <div className="p-3.5 rounded-lg border border-stone-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-900">{selectedDetail.supplier?.businessName}</span>
                    <StatusBadge status={selectedDetail.supplier?.verificationStatus} />
                  </div>
                  <p className="text-stone-600">Material Composition: {selectedDetail.product.materialComposition}</p>
                  {selectedDetail.sustainabilityEvidence?.length > 0 ? (
                    selectedDetail.sustainabilityEvidence.map((ev) => (
                      <div key={ev._id} className="flex items-center justify-between bg-forest-50 p-2 rounded">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-forest-800" />
                          {ev.title} ({ev.issuer})
                        </span>
                        <StatusBadge status={ev.status} />
                      </div>
                    ))
                  ) : (
                    <Badge variant="neutral">Status: {selectedDetail.product.sustainabilityStatus}</Badge>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
};
