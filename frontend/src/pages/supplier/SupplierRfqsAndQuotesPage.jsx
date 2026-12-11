import React, { useEffect, useState } from 'react';
import { quotationApi } from '../../services/domainServices';
import {
  AlertBanner,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Input,
  LoadingSkeleton,
  StatusBadge,
  Textarea,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const SupplierRfqsAndQuotesPage = () => {
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [activeRfqItem, setActiveRfqItem] = useState(null);
  const [editingQuoteId, setEditingQuoteId] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    unitPrice: 300,
    quantityOffered: 200,
    customizationChargePerUnit: 20,
    packagingChargePerUnit: 15,
    deliveryCharge: 1000,
    productionDurationDays: 10,
    estimatedDeliveryDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    validUntil: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    sampleRequired: false,
    notes: '',
  });

  const loadRfqs = async () => {
    setLoading(true);
    try {
      const data = await quotationApi.listRfqs();
      setRfqs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRfqs();
  }, []);

  const handleRfqResponse = async (rfqId, status) => {
    setError('');
    try {
      await quotationApi.respondToRfq(rfqId, { status });
      setMsg(`RFQ ${status}.`);
      await loadRfqs();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitQuotation = async (e) => {
    e.preventDefault();
    if (!activeRfqItem) return;
    setError('');
    try {
      const payload = {
        ...quoteForm,
        unitPrice: Number(quoteForm.unitPrice),
        quantityOffered: Number(quoteForm.quantityOffered),
        customizationChargePerUnit: Number(quoteForm.customizationChargePerUnit),
        packagingChargePerUnit: Number(quoteForm.packagingChargePerUnit),
        deliveryCharge: Number(quoteForm.deliveryCharge),
        productionDurationDays: Number(quoteForm.productionDurationDays),
      };
      if (editingQuoteId) {
        await quotationApi.reviseQuotation(editingQuoteId, payload);
        setMsg('Quotation revised successfully.');
      } else {
        await quotationApi.submitQuotation({
          quotationRequestId: activeRfqItem.rfq._id,
          productId: activeRfqItem.item.productId,
          ...payload,
        });
        setMsg('Private quotation submitted successfully.');
      }
      setActiveRfqItem(null);
      setEditingQuoteId(null);
      await loadRfqs();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleWithdraw = async (quoteId) => {
    try {
      await quotationApi.withdrawQuotation(quoteId);
      setMsg('Quotation withdrawn.');
      await loadRfqs();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Incoming RFQs & Private Quotations</h2>
        <p className="text-xs text-slate-600 mt-1">All submitted supplier quotations are strictly private to you and the corporate buyer.</p>
      </div>

      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg} onClose={() => setMsg('')} />}

      {rfqs.length === 0 ? (
        <EmptyState title="No RFQs Yet" description="You will receive notifications here when matched with corporate buyer requirements." />
      ) : (
        <div className="space-y-4">
          {rfqs.map((rfq) => {
            const myInvite = rfq.invitedSuppliers?.[0];
            return (
              <Card key={rfq._id}>
                <CardHeader
                  title={`${rfq.rfqNumber} — ${rfq.title}`}
                  subtitle={`Location: ${rfq.deliveryLocation} • Buyer Deadline: ${formatDate(rfq.deliveryDeadline)}`}
                  action={<StatusBadge status={myInvite?.status || rfq.status} />}
                />
                <CardBody className="space-y-3">
                  {myInvite?.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleRfqResponse(rfq._id, 'accepted')}>Accept RFQ</Button>
                      <Button size="sm" variant="outline" onClick={() => handleRfqResponse(rfq._id, 'rejected')}>Decline</Button>
                    </div>
                  )}

                  {rfq.items?.map((item) => {
                    const existingQuote = rfq.myQuotations?.find(
                      (q) => String(q.productId) === String(item.productId)
                    );
                    return (
                      <div key={item._id || item.productId} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{item.productName}</p>
                          <p className="text-slate-600">Requested Qty: {item.requiredQuantity} units</p>
                        </div>
                        {existingQuote ? (
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="font-bold text-forest-900">{formatCurrency(existingQuote.totalAmount)} (v{existingQuote.currentVersion})</p>
                              <StatusBadge status={existingQuote.status} />
                            </div>
                            {!existingQuote.isLocked && !['withdrawn', 'rejected', 'accepted'].includes(existingQuote.status) && (
                              <div className="flex gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditingQuoteId(existingQuote._id);
                                    setActiveRfqItem({ rfq, item });
                                    setQuoteForm({
                                      unitPrice: existingQuote.unitPrice,
                                      quantityOffered: existingQuote.quantityOffered,
                                      customizationChargePerUnit: existingQuote.customizationChargePerUnit || 0,
                                      packagingChargePerUnit: existingQuote.packagingChargePerUnit || 0,
                                      deliveryCharge: existingQuote.deliveryCharge || 0,
                                      productionDurationDays: existingQuote.productionDurationDays,
                                      estimatedDeliveryDate: String(existingQuote.estimatedDeliveryDate).slice(0, 10),
                                      validUntil: String(existingQuote.validUntil).slice(0, 10),
                                      sampleRequired: Boolean(existingQuote.sampleRequired),
                                      notes: existingQuote.notes || '',
                                    });
                                  }}
                                >
                                  Revise
                                </Button>
                                <Button size="sm" variant="danger" onClick={() => handleWithdraw(existingQuote._id)}>
                                  Withdraw
                                </Button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => {
                              setActiveRfqItem({ rfq, item });
                              setQuoteForm((f) => ({ ...f, quantityOffered: item.requiredQuantity }));
                            }}
                          >
                            Submit Quotation
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      {activeRfqItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-xl w-full max-h-[90vh] overflow-y-auto">
            <CardHeader title={`Submit Private Quotation — ${activeRfqItem.item.productName}`} />
            <CardBody>
              <form onSubmit={handleSubmitQuotation} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label="Unit Price (₹)" type="number" required value={quoteForm.unitPrice} onChange={(e) => setQuoteForm({ ...quoteForm, unitPrice: e.target.value })} />
                <Input label="Quantity Offered" type="number" required value={quoteForm.quantityOffered} onChange={(e) => setQuoteForm({ ...quoteForm, quantityOffered: e.target.value })} />
                <Input label="Customization / Unit (₹)" type="number" value={quoteForm.customizationChargePerUnit} onChange={(e) => setQuoteForm({ ...quoteForm, customizationChargePerUnit: e.target.value })} />
                <Input label="Packaging / Unit (₹)" type="number" value={quoteForm.packagingChargePerUnit} onChange={(e) => setQuoteForm({ ...quoteForm, packagingChargePerUnit: e.target.value })} />
                <Input label="Delivery Charge (₹)" type="number" value={quoteForm.deliveryCharge} onChange={(e) => setQuoteForm({ ...quoteForm, deliveryCharge: e.target.value })} />
                <Input label="Production Duration (days)" type="number" required value={quoteForm.productionDurationDays} onChange={(e) => setQuoteForm({ ...quoteForm, productionDurationDays: e.target.value })} />
                <Input label="Estimated Delivery Date" type="date" required value={quoteForm.estimatedDeliveryDate} onChange={(e) => setQuoteForm({ ...quoteForm, estimatedDeliveryDate: e.target.value })} />
                <Input label="Quotation Valid Until" type="date" required value={quoteForm.validUntil} onChange={(e) => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} />
                <div className="sm:col-span-2 flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={quoteForm.sampleRequired} onChange={(e) => setQuoteForm({ ...quoteForm, sampleRequired: e.target.checked })} />
                  <span>Require pre-production sample approval before bulk run</span>
                </div>
                <div className="sm:col-span-2">
                  <Textarea label="Notes" rows={2} value={quoteForm.notes} onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })} />
                </div>
                <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setActiveRfqItem(null)}>Cancel</Button>
                  <Button type="submit" size="sm">Submit Quotation</Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
};
