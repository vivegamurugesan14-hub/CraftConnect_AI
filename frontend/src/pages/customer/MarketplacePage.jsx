import React, { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, Sparkles, X } from 'lucide-react';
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
  const [products, setProducts] = useState([]);
  const [searchMeta, setSearchMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    category: '',
    maxPrice: '',
    material: '',
    sustainabilityStatus: '',
  });
  const [selectedDetail, setSelectedDetail] = useState(null);

  const loadProducts = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const data = await productApi.list(activeFilters);
      setProducts(data.products || []);
      setSearchMeta(data.searchMetadata || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(filters);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadProducts(filters);
  };

  const openDetails = async (productId) => {
    try {
      const detail = await productApi.getById(productId);
      setSelectedDetail(detail);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Sustainable Product Marketplace</h2>
          <p className="text-xs text-slate-600 mt-1">
            Semantic multilingual search (English & தமிழ்) across verified manufacturers and approved eco-products.
          </p>
        </div>
        {searchMeta?.mode && (
          <Badge variant="info">
            <Sparkles className="w-3 h-3 mr-1" />
            Search Mode: {searchMeta.mode.replace(/_/g, ' ')}
          </Badge>
        )}
      </div>

      {error && <AlertBanner type="error" message={error} />}

      <Card>
        <CardBody>
          <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="md:col-span-2">
              <Input
                label="Semantic Search (English or தமிழ்)"
                placeholder="e.g. reusable gifts for employees / மூங்கில் பாட்டில்"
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
              <option value="">Any Evidence</option>
              <option value="verified">Admin Verified Only</option>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((p) => (
            <Card key={p._id} className="overflow-hidden flex flex-col">
              <div className="h-44 bg-emerald-50 overflow-hidden">
                {p.images?.[0]?.url ? (
                  <img src={p.images[0].url} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-forest-800">
                    Sustainable Product
                  </div>
                )}
              </div>
              <CardBody className="flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge>{formatCategoryLabel(p.category)}</Badge>
                    <StatusBadge status={p.sustainabilityStatus} />
                  </div>
                  <h3 className="font-semibold text-slate-900 text-sm">
                    {language === 'ta' && p.nameTa ? p.nameTa : p.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {language === 'ta' && p.descriptionTa ? p.descriptionTa : p.description}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-2">
                    <span className="font-medium">Material:</span> {p.materialComposition}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Supplier: {p.supplier?.businessName || 'Verified Supplier'} • Cap: {p.monthlyProductionCapacity}/mo
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-base font-bold text-forest-900">{formatCurrency(p.basePrice)}</span>
                    <span className="text-[11px] text-slate-500 ml-1">MOQ {p.moq}</span>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => openDetails(p._id)}>
                    Inspect Details
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-lg text-slate-900">{selectedDetail.product.name}</h3>
              <button type="button" onClick={() => setSelectedDetail(null)} className="p-1 rounded hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <CardBody className="space-y-4 text-sm">
              <p className="text-slate-600">{selectedDetail.product.description}</p>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-lg">
                <div><span className="text-slate-500">Base Price:</span> <strong>{formatCurrency(selectedDetail.product.basePrice)}</strong></div>
                <div><span className="text-slate-500">MOQ:</span> <strong>{selectedDetail.product.moq} units</strong></div>
                <div><span className="text-slate-500">Available Stock:</span> <strong>{selectedDetail.product.availableStock}</strong></div>
                <div><span className="text-slate-500">Monthly Capacity:</span> <strong>{selectedDetail.product.monthlyProductionCapacity}</strong></div>
                <div><span className="text-slate-500">Lead Time:</span> <strong>{selectedDetail.product.productionTimeDays} days</strong></div>
                <div><span className="text-slate-500">Customization:</span> <strong>{selectedDetail.product.customizationAvailable ? `Yes (+${formatCurrency(selectedDetail.product.customizationCharge)})` : 'No'}</strong></div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-2">
                  Supplier Verification & Sustainability Evidence
                </h4>
                <div className="p-3 rounded-lg border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{selectedDetail.supplier?.businessName}</span>
                    <StatusBadge status={selectedDetail.supplier?.verificationStatus} />
                  </div>
                  <p className="text-slate-600">Material Composition: {selectedDetail.product.materialComposition}</p>
                  {selectedDetail.sustainabilityEvidence?.length > 0 ? (
                    selectedDetail.sustainabilityEvidence.map((ev) => (
                      <div key={ev._id} className="flex items-center justify-between bg-emerald-50/60 p-2 rounded">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-forest-800" />
                          {ev.title} ({ev.issuer})
                        </span>
                        <StatusBadge status={ev.status} />
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500">Status: {selectedDetail.product.sustainabilityStatus}</p>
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
