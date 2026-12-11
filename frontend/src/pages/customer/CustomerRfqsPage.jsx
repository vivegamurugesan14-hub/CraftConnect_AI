import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { quotationApi } from '../../services/domainServices';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  LoadingSkeleton,
  StatusBadge,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const CustomerRfqsPage = () => {
  const navigate = useNavigate();
  const [rfqs, setRfqs] = useState([]);
  const [selectedRfqId, setSelectedRfqId] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [selections, setSelections] = useState({});
  const [deliveryAddress, setDeliveryAddress] = useState('42 Tidal Park Road, Chennai, Tamil Nadu');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadRfqs = async () => {
    setLoading(true);
    try {
      const list = await quotationApi.listRfqs();
      setRfqs(list);
      if (list.length > 0) {
        await openComparison(list[0]._id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRfqs();
  }, []);

  const openComparison = async (rfqId) => {
    setSelectedRfqId(rfqId);
    setError('');
    try {
      const cmp = await quotationApi.compare(rfqId);
      setComparison(cmp);
      // Pre-populate top eligible quote per line as suggested default (customer still confirms)
      const defaults = {};
      (cmp.itemComparisons || []).forEach((line) => {
        const best = line.quotations.find((q) => q.isEligible);
        if (best) defaults[line.productId] = best.quotationId;
      });
      setSelections(defaults);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleConfirmOrder = async () => {
    if (!comparison) return;
    const payloadSelections = Object.entries(selections)
      .filter(([, qid]) => Boolean(qid))
      .map(([productId, quotationId]) => ({
        productId,
        quotationId,
      }));

    if (payloadSelections.length === 0) {
      setError('Select at least one eligible supplier quotation.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const res = await quotationApi.selectAndOrder({
        quotationRequestId: comparison.rfq._id,
        selections: payloadSelections,
        deliveryAddress,
      });
      navigate(`/customer/orders/${res.masterOrder._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">RFQs & Intelligent Supplier Comparison</h2>
        <p className="text-xs text-slate-600 mt-1">
          Transparent weighted supplier scoring (Quality, Price, Capacity, Delivery Reliability & Sustainability Evidence).
        </p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

      {rfqs.length === 0 ? (
        <EmptyState
          title="No RFQs Sent Yet"
          description="Create a gifting requirement and generate a hamper first, then click Request Supplier Quotations."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            {rfqs.map((r) => (
              <button
                key={r._id}
                type="button"
                onClick={() => openComparison(r._id)}
                className={`w-full text-left p-4 rounded-xl border transition ${
                  selectedRfqId === r._id
                    ? 'bg-emerald-50 border-forest-700'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{r.rfqNumber}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-slate-700 mt-1">{r.title}</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Deadline: {formatDate(r.deliveryDeadline)} • {r.items?.length || 0} item lines
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-5">
            {comparison && (
              <>
                <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-emerald-50/50 border-emerald-200">
                  <div className="text-xs text-slate-700">
                    <strong>Active Ranking Weights:</strong>{' '}
                    Quality {comparison.itemComparisons?.[0]?.weights?.quality ?? 30}% • Price{' '}
                    {comparison.itemComparisons?.[0]?.weights?.price ?? 25}% • Capacity{' '}
                    {comparison.itemComparisons?.[0]?.weights?.capacity ?? 20}% • Delivery{' '}
                    {comparison.itemComparisons?.[0]?.weights?.deliveryReliability ?? 15}% • Sustainability{' '}
                    {comparison.itemComparisons?.[0]?.weights?.sustainabilityEvidence ?? 10}%
                  </div>
                  <StatusBadge status={comparison.rfq.status} />
                </Card>

                {comparison.itemComparisons.map((line) => {
                  const chartData = line.quotations.map((q) => ({
                    name: q.supplierName.slice(0, 14),
                    score: q.totalScore,
                    total: q.totalAmount,
                  }));

                  return (
                    <Card key={line.productId}>
                      <CardHeader
                        title={line.productName}
                        subtitle={`Required Quantity: ${line.requiredQuantity} units`}
                      />
                      <CardBody className="space-y-4">
                        {line.quotations.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            No supplier quotations submitted for this product line yet.
                          </p>
                        ) : (
                          <>
                            <div className="h-44">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                                  <Tooltip />
                                  <Bar dataKey="score" name="Weighted Score" fill="#15803d" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>

                            <div className="space-y-3">
                              {line.quotations.map((q) => {
                                const isChosen = selections[line.productId] === q.quotationId;
                                return (
                                  <div
                                    key={q.quotationId}
                                    className={`p-4 rounded-xl border transition ${
                                      isChosen
                                        ? 'border-forest-700 bg-emerald-50/40'
                                        : 'border-slate-200 bg-white'
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-sm text-slate-900">{q.supplierName}</span>
                                          <StatusBadge status={q.verificationStatus} />
                                          <StatusBadge status={q.sustainabilityStatus} />
                                          {q.anomalyCheck?.isFlagged && (
                                            <Badge variant="danger">Unusual Quote Flagged</Badge>
                                          )}
                                        </div>
                                        <p className="text-xs text-slate-500 mt-1">
                                          Unit: <strong>{formatCurrency(q.unitPrice)}</strong> • Offered:{' '}
                                          <strong>{q.quantityOffered}</strong> • Total (incl. tax):{' '}
                                          <strong className="text-forest-900">{formatCurrency(q.totalAmount)}</strong> • Delivery:{' '}
                                          {formatDate(q.estimatedDeliveryDate)} ({q.productionDurationDays}d)
                                        </p>
                                        <p className="text-[11px] text-slate-500 mt-0.5">
                                          Available Capacity: {q.availableCapacity} • History: {q.performanceLabel}
                                        </p>
                                      </div>

                                      <div className="text-right space-y-2">
                                        <div>
                                          <span className="text-xs text-slate-500">Score</span>
                                          <p className="text-xl font-bold text-forest-900">{q.totalScore}/100</p>
                                        </div>
                                        {comparison.rfq.status !== 'selected' && (
                                          <Button
                                            size="sm"
                                            variant={isChosen ? 'primary' : 'outline'}
                                            disabled={!q.isEligible}
                                            onClick={() =>
                                              setSelections((s) => ({ ...s, [line.productId]: q.quotationId }))
                                            }
                                          >
                                            {isChosen ? (
                                              <>
                                                <CheckCircle2 className="w-3.5 h-3.5" /> Selected
                                              </>
                                            ) : (
                                              'Select Supplier'
                                            )}
                                          </Button>
                                        )}
                                      </div>
                                    </div>

                                    {/* Transparent Score Breakdown */}
                                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3 pt-3 border-t border-slate-100 text-[11px]">
                                      <div>Quality ({q.scoreBreakdown.quality.weight}%): <strong>{q.scoreBreakdown.quality.score}</strong></div>
                                      <div>Price ({q.scoreBreakdown.price.weight}%): <strong>{q.scoreBreakdown.price.score}</strong></div>
                                      <div>Capacity ({q.scoreBreakdown.capacity.weight}%): <strong>{q.scoreBreakdown.capacity.score}</strong></div>
                                      <div>Delivery ({q.scoreBreakdown.deliveryReliability.weight}%): <strong>{q.scoreBreakdown.deliveryReliability.score}</strong></div>
                                      <div>Sustain. ({q.scoreBreakdown.sustainabilityEvidence.weight}%): <strong>{q.scoreBreakdown.sustainabilityEvidence.score}</strong></div>
                                    </div>

                                    {!q.isEligible && q.eligibilityFailures?.length > 0 && (
                                      <div className="mt-2 text-xs text-red-700 bg-red-50 p-2 rounded">
                                        Ineligible: {q.eligibilityFailures.join(' | ')}
                                      </div>
                                    )}

                                    {q.riskEvaluation?.warnings?.length > 0 && (
                                      <div className="mt-2 text-xs text-amber-800 bg-amber-50 p-2 rounded flex items-start gap-1.5">
                                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                        <span>
                                          {q.riskEvaluation.warnings.map((w) => w.message).join(' | ')}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </CardBody>
                    </Card>
                  );
                })}

                {comparison.rfq.status !== 'selected' && (
                  <Card className="p-5 space-y-4">
                    <Input
                      label="Corporate Delivery Address"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                    />
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs text-slate-600 inline-flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-forest-800" />
                        Backend calculates consolidated totals, reserves capacity, and generates POs.
                      </span>
                      <Button onClick={handleConfirmOrder} disabled={submitting}>
                        {submitting ? 'Creating Bulk Order...' : 'Approve Selection & Create Bulk Order'}
                      </Button>
                    </div>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
