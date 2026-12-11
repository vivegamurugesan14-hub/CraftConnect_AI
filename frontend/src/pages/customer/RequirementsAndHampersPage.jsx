import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Send, Sparkles, Trash2 } from 'lucide-react';
import { aiApi, hamperApi, productApi, quotationApi, requirementApi } from '../../services/domainServices';
import { useLanguage } from '../../context/LanguageContext';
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
import { formatCurrency, formatDate } from '../../utils/formatters';

const structuredSchema = z.object({
  occasion: z.string().min(2, 'Occasion is required'),
  quantity: z.coerce.number().int().min(1, 'At least 1 hamper'),
  budgetPerHamper: z.coerce.number().min(50, 'Minimum ₹50'),
  deliveryDeadline: z.string().min(1, 'Deadline required'),
  packagingPreferences: z.string().optional(),
  customizationRequirements: z.string().optional(),
  requireVerifiedEvidence: z.boolean().optional(),
  additionalInstructions: z.string().optional(),
});

export const RequirementsAndHampersPage = () => {
  const { language, t } = useLanguage();
  const navigate = useNavigate();

  const [tab, setTab] = useState('nl');
  const [nlPrompt, setNlPrompt] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [selectedReq, setSelectedReq] = useState(null);
  const [hampers, setHampers] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  // Customization & RFQ state
  const [addProdChoice, setAddProdChoice] = useState({});
  const [rfqLocation, setRfqLocation] = useState('Chennai Corporate Campus');
  const [explanationModal, setExplanationModal] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(structuredSchema),
    defaultValues: {
      quantity: 200,
      budgetPerHamper: 1500,
      deliveryDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    },
  });

  const loadInitial = async () => {
    setLoading(true);
    try {
      const [reqs, prodData] = await Promise.all([
        requirementApi.list(),
        productApi.list({ limit: 50 }),
      ]);
      setRequirements(reqs);
      setCatalogProducts(prodData.products || []);
      if (reqs.length > 0 && !selectedReq) {
        await selectRequirement(reqs[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  const selectRequirement = async (reqId) => {
    try {
      const detail = await requirementApi.getById(reqId);
      setSelectedReq(detail.requirement);
      setHampers(detail.hampers || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAnalyzeNL = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await aiApi.analyzeRequirement({ prompt: nlPrompt, language });
      setStatusMsg(
        res.usedFallback
          ? 'Requirement analyzed with deterministic parser (GEMINI_API_KEY not configured) and saved.'
          : `Requirement analyzed by ${res.modelUsed} and saved.`
      );
      setNlPrompt('');
      const updatedList = await requirementApi.list();
      setRequirements(updatedList);
      await selectRequirement(res.requirement._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const onStructuredSubmit = async (values) => {
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      const created = await requirementApi.createStructured({
        language,
        occasion: values.occasion,
        quantity: values.quantity,
        budgetPerHamper: values.budgetPerHamper,
        deliveryDeadline: values.deliveryDeadline,
        packagingPreferences: values.packagingPreferences || '',
        customizationRequirements: values.customizationRequirements || '',
        sustainabilityRequirements: {
          requireVerifiedEvidence: Boolean(values.requireVerifiedEvidence),
        },
        additionalInstructions: values.additionalInstructions || '',
      });
      setStatusMsg('Structured requirement saved to MongoDB.');
      const updatedList = await requirementApi.list();
      setRequirements(updatedList);
      await selectRequirement(created._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateHampers = async () => {
    if (!selectedReq) return;
    setBusy(true);
    setError('');
    setStatusMsg('');
    try {
      const res = await aiApi.generateHampers({ requirementId: selectedReq._id, language });
      setHampers((prev) => [...(res.hampers || []), ...prev]);
      setStatusMsg(
        `Generated ${res.hampers?.length || 0} hampers (${res.generationSource}) validated against real MongoDB products and backend pricing.`
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleHamperItemChange = async (hamper, nextItems) => {
    if (nextItems.length === 0) {
      setError('A hamper must contain at least one product.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const updated = await hamperApi.update(hamper._id, {
        hamperQuantity: hamper.hamperQuantity,
        items: nextItems.map((it) => ({
          productId: it.productId,
          quantityPerHamper: it.quantityPerHamper,
          isCustomized: it.isCustomized,
        })),
      });
      setHampers((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setStatusMsg('Hamper updated and prices recalculated on backend.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleExplain = async (hamperId) => {
    setBusy(true);
    try {
      const res = await aiApi.explainRecommendation({ hamperId, language });
      setExplanationModal(res.explanation);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendRfq = async (hamper) => {
    if (!selectedReq) return;
    setBusy(true);
    setError('');
    try {
      const rfq = await quotationApi.createRfq({
        requirementId: selectedReq._id,
        hamperId: hamper._id,
        deliveryLocation: rfqLocation,
        items: hamper.items.map((it) => ({
          productId: it.productId,
          requiredQuantity: it.totalProductQuantity,
          customizationRequested: it.isCustomized,
        })),
      });
      setStatusMsg(`RFQ ${rfq.rfqNumber} created and sent to matched verified suppliers.`);
      navigate(`/customer/rfqs`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {statusMsg && <AlertBanner type="success" message={statusMsg} onClose={() => setStatusMsg('')} />}

      <Card>
        <CardHeader
          title={t('requirements.title')}
          subtitle="Describe your requirement in English or Tamil, or fill out the structured procurement specification."
          action={
            <div className="flex gap-2">
              <Button size="sm" variant={tab === 'nl' ? 'primary' : 'outline'} onClick={() => setTab('nl')}>
                {t('requirements.nlTab')}
              </Button>
              <Button size="sm" variant={tab === 'structured' ? 'primary' : 'outline'} onClick={() => setTab('structured')}>
                {t('requirements.structuredTab')}
              </Button>
            </div>
          }
        />
        <CardBody>
          {tab === 'nl' ? (
            <form onSubmit={handleAnalyzeNL} className="space-y-4">
              <Textarea
                rows={4}
                value={nlPrompt}
                onChange={(e) => setNlPrompt(e.target.value)}
                placeholder={t('requirements.nlPlaceholder')}
                required
              />
              <Button type="submit" disabled={busy || nlPrompt.trim().length < 10}>
                <Sparkles className="w-4 h-4" />
                {busy ? 'Analyzing...' : t('actions.analyzeWithAi')}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onStructuredSubmit)} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Input label={t('requirements.occasion')} {...register('occasion')} error={errors.occasion?.message} />
              <Input label={t('requirements.quantity')} type="number" {...register('quantity')} error={errors.quantity?.message} />
              <Input label={t('requirements.budgetPerHamper')} type="number" {...register('budgetPerHamper')} error={errors.budgetPerHamper?.message} />
              <Input label={t('requirements.deliveryDeadline')} type="date" {...register('deliveryDeadline')} error={errors.deliveryDeadline?.message} />
              <Input label={t('requirements.packaging')} className="sm:col-span-2" {...register('packagingPreferences')} />
              <Input label={t('requirements.customization')} className="sm:col-span-2" {...register('customizationRequirements')} />
              <div className="sm:col-span-4 flex items-center gap-2">
                <input type="checkbox" id="reqVerified" {...register('requireVerifiedEvidence')} className="rounded" />
                <label htmlFor="reqVerified" className="text-xs font-medium text-slate-700">
                  Require Admin-Verified Sustainability Evidence only
                </label>
              </div>
              <div className="sm:col-span-4">
                <Button type="submit" disabled={busy}>Save Structured Requirement</Button>
              </div>
            </form>
          )}
        </CardBody>
      </Card>

      {loading ? (
        <LoadingSkeleton rows={3} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">Saved Requirements</h3>
            {requirements.length === 0 ? (
              <Card className="p-5 text-xs text-slate-500">Create your first requirement above.</Card>
            ) : (
              requirements.map((r) => (
                <button
                  key={r._id}
                  type="button"
                  onClick={() => selectRequirement(r._id)}
                  className={`w-full text-left p-4 rounded-xl border transition ${
                    selectedReq?._id === r._id
                      ? 'bg-emerald-50 border-forest-700 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{r.occasion}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {r.quantity} hampers • {formatCurrency(r.budgetPerHamper)}/hamper
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Deadline: {formatDate(r.deliveryDeadline)} • Mode: {r.inputMode}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {selectedReq && (
              <>
                <Card className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-slate-900">{selectedReq.occasion}</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Quantity: <strong>{selectedReq.quantity}</strong> • Target: <strong>{formatCurrency(selectedReq.budgetPerHamper)}</strong>/hamper (Total {formatCurrency(selectedReq.totalBudget)})
                    </p>
                  </div>
                  <Button onClick={handleGenerateHampers} disabled={busy}>
                    <Sparkles className="w-4 h-4" />
                    {busy ? 'Working...' : t('actions.generateHampers')}
                  </Button>
                </Card>

                <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                  <span className="text-xs font-medium text-slate-700 shrink-0">Delivery Location for RFQ:</span>
                  <Input
                    value={rfqLocation}
                    onChange={(e) => setRfqLocation(e.target.value)}
                    className="py-1.5 text-xs"
                  />
                </div>

                {hampers.length === 0 ? (
                  <Card className="p-8 text-center text-sm text-slate-500">
                    Click "Generate AI Hampers" to retrieve matching sustainable products and compose personalized hampers.
                  </Card>
                ) : (
                  hampers.map((hamper) => (
                    <Card key={hamper._id}>
                      <CardHeader
                        title={hamper.name}
                        subtitle={`${hamper.theme} • Packaging: ${hamper.packagingDescription}`}
                        action={<StatusBadge status={hamper.budgetStatus} />}
                      />
                      <CardBody className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-lg text-xs">
                          <div>
                            <span className="text-slate-500">Cost / Hamper</span>
                            <p className="text-base font-bold text-forest-900">{formatCurrency(hamper.costPerHamper)}</p>
                          </div>
                          <div>
                            <span className="text-slate-500">Total ({hamper.hamperQuantity} hampers)</span>
                            <p className="text-base font-bold text-slate-900">{formatCurrency(hamper.estimatedTotalCost)}</p>
                          </div>
                          <div>
                            <span className="text-slate-500">Source</span>
                            <p className="font-semibold text-slate-800">{hamper.generationSource}</p>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 bg-emerald-50/70 border border-emerald-100 p-3 rounded-lg">
                          <strong>Why Recommended:</strong> {hamper.recommendationExplanation}
                        </p>

                        {hamper.validationWarnings?.length > 0 && (
                          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-1">
                            {hamper.validationWarnings.map((w, idx) => (
                              <p key={idx}>⚠ {w}</p>
                            ))}
                          </div>
                        )}

                        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {hamper.items.map((item) => (
                            <div key={item._id || item.productId} className="p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                              <div>
                                <p className="font-semibold text-slate-900">{item.productNameSnapshot}</p>
                                <p className="text-slate-500">
                                  Unit: {formatCurrency(item.unitPriceSnapshot)} • Total Qty Needed: {item.totalProductQuantity}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <StatusBadge status={item.sustainabilityStatusSnapshot} />
                                <input
                                  type="number"
                                  min={1}
                                  max={10}
                                  value={item.quantityPerHamper}
                                  onChange={(e) => {
                                    const nextQty = Math.max(1, Number(e.target.value) || 1);
                                    const nextItems = hamper.items.map((x) =>
                                      x.productId === item.productId ? { ...x, quantityPerHamper: nextQty } : x
                                    );
                                    handleHamperItemChange(hamper, nextItems);
                                  }}
                                  className="w-14 border border-slate-300 rounded px-2 py-1 text-center"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleHamperItemChange(
                                      hamper,
                                      hamper.items.filter((x) => x.productId !== item.productId)
                                    )
                                  }
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                                  title="Remove product"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Select
                            value={addProdChoice[hamper._id] || ''}
                            onChange={(e) => setAddProdChoice((p) => ({ ...p, [hamper._id]: e.target.value }))}
                            className="text-xs py-1.5"
                          >
                            <option value="">+ Add product from catalog...</option>
                            {catalogProducts.map((cp) => (
                              <option key={cp._id} value={cp._id}>
                                {cp.name} ({formatCurrency(cp.basePrice)})
                              </option>
                            ))}
                          </Select>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!addProdChoice[hamper._id] || busy}
                            onClick={() => {
                              const pid = addProdChoice[hamper._id];
                              if (!pid) return;
                              handleHamperItemChange(hamper, [
                                ...hamper.items,
                                { productId: pid, quantityPerHamper: 1, isCustomized: false },
                              ]);
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" /> Add
                          </Button>
                          <div className="flex-1" />
                          <Button size="sm" variant="secondary" onClick={() => handleExplain(hamper._id)} disabled={busy}>
                            Explain
                          </Button>
                          <Button size="sm" onClick={() => handleSendRfq(hamper)} disabled={busy}>
                            <Send className="w-3.5 h-3.5" /> {t('actions.requestRfq')}
                          </Button>
                        </div>
                      </CardBody>
                    </Card>
                  ))
                )}
              </>
            )}
          </div>
        </div>
      )}

      {explanationModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-lg w-full p-6 space-y-4">
            <h3 className="font-bold text-slate-900">AI Recommendation Explanation</h3>
            <p className="text-sm text-slate-700 leading-relaxed">{explanationModal}</p>
            <div className="text-right">
              <Button size="sm" onClick={() => setExplanationModal(null)}>Close</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
