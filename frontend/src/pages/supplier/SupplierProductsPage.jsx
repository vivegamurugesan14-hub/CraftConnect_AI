import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Upload } from 'lucide-react';
import { productApi } from '../../services/domainServices';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
  Textarea,
} from '../../components/common/UI';
import { formatCategoryLabel, formatCurrency } from '../../utils/formatters';

export const SupplierProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [evidenceForProduct, setEvidenceForProduct] = useState(null);

  const [form, setForm] = useState({
    name: '',
    nameTa: '',
    category: 'eco_friendly',
    description: '',
    basePrice: 250,
    materialComposition: '',
    sustainabilityDetails: '',
    availableStock: 500,
    moq: 25,
    maxCapacity: 1500,
    monthlyProductionCapacity: 1500,
    productionTimeDays: 10,
    customizationAvailable: true,
    customizationCharge: 20,
    packagingDetails: 'Recycled kraft box',
    recycled: false,
    reusable: true,
    biodegradable: false,
    organic: false,
    plasticFreePackaging: true,
    imageUrl: '',
  });

  const [evForm, setEvForm] = useState({
    title: '',
    claimType: 'recycled_content',
    issuer: '',
    certificateNumber: '',
    description: '',
    documentUrl: '',
  });

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await productApi.list({ mine: 'true' });
      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleUploadImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'products');
    try {
      const uploaded = await productApi.uploadMedia(fd);
      setForm((f) => ({ ...f, imageUrl: uploaded.url }));
      setMsg('Image uploaded.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await productApi.create({
        name: form.name,
        nameTa: form.nameTa,
        category: form.category,
        description: form.description,
        basePrice: Number(form.basePrice),
        materialComposition: form.materialComposition,
        sustainabilityDetails: form.sustainabilityDetails,
        availableStock: Number(form.availableStock),
        moq: Number(form.moq),
        maxCapacity: Number(form.maxCapacity),
        monthlyProductionCapacity: Number(form.monthlyProductionCapacity),
        productionTimeDays: Number(form.productionTimeDays),
        customizationAvailable: form.customizationAvailable,
        customizationCharge: Number(form.customizationCharge),
        packagingDetails: form.packagingDetails,
        images: form.imageUrl ? [{ url: form.imageUrl, alt: form.name }] : [],
        sustainabilityFlags: {
          recycled: form.recycled,
          reusable: form.reusable,
          biodegradable: form.biodegradable,
          organic: form.organic,
          plasticFreePackaging: form.plasticFreePackaging,
        },
      });
      setMsg('Product submitted for Admin approval.');
      setShowForm(false);
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitEvidence = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await productApi.submitEvidence({
        productId: evidenceForProduct._id,
        ...evForm,
      });
      setEvidenceForProduct(null);
      setEvForm({ title: '', claimType: 'recycled_content', issuer: '', certificateNumber: '', description: '', documentUrl: '' });
      setMsg('Sustainability evidence submitted for Admin review.');
      await loadProducts();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Supplier Product Catalog</h2>
          <p className="text-xs text-slate-600 mt-1">Only Admin-approved active products appear in the Corporate Marketplace.</p>
        </div>
        <Button onClick={() => setShowForm((s) => !s)}>
          <Plus className="w-4 h-4" /> {showForm ? 'Close Form' : 'Add Sustainable Product'}
        </Button>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg} onClose={() => setMsg('')} />}

      {showForm && (
        <Card>
          <CardHeader title="Create New Product Listing" />
          <CardBody>
            <form onSubmit={handleCreateProduct} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input label="Product Name (EN)" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input label="Product Name (Tamil - Optional)" value={form.nameTa} onChange={(e) => setForm({ ...form, nameTa: e.target.value })} />
              <Select label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option value="handicraft">Handicraft</option>
                <option value="eco_friendly">Eco-Friendly</option>
                <option value="sustainable_lifestyle">Sustainable Lifestyle</option>
                <option value="organic">Organic</option>
                <option value="sustainable_packaging">Sustainable Packaging</option>
              </Select>
              <Input label="Base Price (₹)" type="number" required value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} />
              <Input label="MOQ" type="number" required value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} />
              <Input label="Available Stock" type="number" required value={form.availableStock} onChange={(e) => setForm({ ...form, availableStock: e.target.value })} />
              <Input label="Monthly Capacity" type="number" required value={form.monthlyProductionCapacity} onChange={(e) => setForm({ ...form, monthlyProductionCapacity: e.target.value, maxCapacity: e.target.value })} />
              <Input label="Production Lead Time (days)" type="number" required value={form.productionTimeDays} onChange={(e) => setForm({ ...form, productionTimeDays: e.target.value })} />
              <Input label="Customization Charge (₹)" type="number" value={form.customizationCharge} onChange={(e) => setForm({ ...form, customizationCharge: e.target.value })} />
              <Input label="Material Composition" className="sm:col-span-2" required value={form.materialComposition} onChange={(e) => setForm({ ...form, materialComposition: e.target.value })} />
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700">Product Image Upload</label>
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-xs cursor-pointer hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" /> Upload Image
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadImage} />
                </label>
                {form.imageUrl && <p className="text-[11px] text-emerald-700 truncate">Uploaded: {form.imageUrl}</p>}
              </div>
              <div className="sm:col-span-3">
                <Textarea label="Product Description" required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="sm:col-span-3 flex flex-wrap gap-4 text-xs">
                {[
                  ['recycled', 'Recycled'],
                  ['reusable', 'Reusable'],
                  ['biodegradable', 'Biodegradable'],
                  ['organic', 'Organic'],
                  ['plasticFreePackaging', 'Plastic-Free Packaging'],
                ].map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5">
                    <input type="checkbox" checked={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} />
                    {label}
                  </label>
                ))}
              </div>
              <div className="sm:col-span-3">
                <Button type="submit">Submit Product for Approval</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => (
            <Card key={p._id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900">{p.name}</h3>
                  <p className="text-xs text-slate-500">
                    {formatCategoryLabel(p.category)} • {formatCurrency(p.basePrice)} • MOQ {p.moq} • Cap {p.monthlyProductionCapacity}/mo
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={p.approvalStatus} />
                  <StatusBadge status={p.sustainabilityStatus} />
                </div>
              </div>
              <p className="text-xs text-slate-600">{p.materialComposition}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <Badge variant="neutral">Lead: {p.productionTimeDays}d</Badge>
                <Button size="sm" variant="secondary" onClick={() => setEvidenceForProduct(p)}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Submit Sustainability Evidence
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {evidenceForProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-lg w-full">
            <CardHeader title={`Sustainability Evidence — ${evidenceForProduct.name}`} />
            <CardBody>
              <form onSubmit={handleSubmitEvidence} className="space-y-3">
                <Input label="Evidence / Certificate Title" required value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} />
                <Select label="Claim Type" value={evForm.claimType} onChange={(e) => setEvForm({ ...evForm, claimType: e.target.value })}>
                  <option value="recycled_content">Recycled Content</option>
                  <option value="organic_certification">Organic Certification</option>
                  <option value="biodegradable">Biodegradable</option>
                  <option value="reusable">Reusable</option>
                  <option value="eco_packaging">Eco Packaging</option>
                  <option value="artisan_origin">Artisan Origin</option>
                </Select>
                <Input label="Issuing Authority / Lab" value={evForm.issuer} onChange={(e) => setEvForm({ ...evForm, issuer: e.target.value })} />
                <Input label="Certificate Reference Number" value={evForm.certificateNumber} onChange={(e) => setEvForm({ ...evForm, certificateNumber: e.target.value })} />
                <Textarea label="Supporting Details" rows={3} value={evForm.description} onChange={(e) => setEvForm({ ...evForm, description: e.target.value })} />
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setEvidenceForProduct(null)}>Cancel</Button>
                  <Button type="submit" size="sm">Submit for Admin Verification</Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
};
