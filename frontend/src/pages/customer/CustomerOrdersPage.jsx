import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CreditCard, Download, RefreshCw, ShieldAlert, Star } from 'lucide-react';
import { orderApi } from '../../services/domainServices';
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
  Textarea,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const CustomerOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    orderApi
      .list()
      .then(setOrders)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Corporate Master Orders</h2>
        <p className="text-xs text-slate-600 mt-1">Track master orders, supplier purchase orders, samples, inspections, and deliveries.</p>
      </div>
      {error && <AlertBanner type="error" message={error} />}
      {orders.length === 0 ? (
        <EmptyState title="No Corporate Orders Yet" description="Approve a supplier quotation from RFQs & Quotations to place a bulk order." />
      ) : (
        <div className="space-y-3">
          {orders.map((ord) => (
            <Card key={ord._id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-slate-900">{ord.orderNumber}</span>
                  <StatusBadge status={ord.status} />
                  <StatusBadge status={ord.paymentStatus} />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {ord.lines?.length || 0} supplier product lines • Expected Delivery: {formatDate(ord.expectedDeliveryDate)}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-slate-500">Grand Total</p>
                  <p className="text-base font-bold text-forest-900">{formatCurrency(ord.totalAmount)}</p>
                </div>
                <Link to={`/customer/orders/${ord._id}`}>
                  <Button size="sm">Manage & Track</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export const CustomerOrderDetailPage = () => {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [alternatives, setAlternatives] = useState(null);
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [reviewForm, setReviewForm] = useState({ purchaseOrderId: '', productRating: 5, supplierRating: 5, comment: '' });
  const [exceptionDesc, setExceptionDesc] = useState('');

  const loadOrder = async () => {
    setLoading(true);
    try {
      const data = await orderApi.getById(id);
      setDetail(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handlePayment = async () => {
    setError('');
    try {
      await orderApi.simulatePayment({ masterOrderId: id, paymentMethod: 'corporate_invoice_simulated' });
      setMsg('Simulated corporate payment recorded.');
      await loadOrder();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSampleDecision = async (sampleId, status) => {
    setError('');
    try {
      await orderApi.reviewSample(sampleId, {
        status,
        rejectionReason: rejectionReasons[sampleId] || '',
      });
      setMsg(`Sample ${status}.`);
      await loadOrder();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFetchAlternatives = async (poId) => {
    setError('');
    try {
      const data = await orderApi.getAlternatives(poId);
      setAlternatives(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReplaceSupplier = async (poId, supplierId, productId) => {
    setError('');
    try {
      await orderApi.replaceSupplier(poId, {
        replacementSupplierId: supplierId,
        replacementProductId: productId,
        reason: 'Customer approved alternative supplier recovery',
      });
      setAlternatives(null);
      setMsg('Replacement supplier Purchase Order created.');
      await loadOrder();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleException = async (e) => {
    e.preventDefault();
    if (!exceptionDesc.trim()) return;
    try {
      await orderApi.addException(id, { type: 'dispute', description: exceptionDesc });
      setExceptionDesc('');
      setMsg('Exception / dispute logged in order audit trail.');
      await loadOrder();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    try {
      await orderApi.createReview({
        masterOrderId: id,
        purchaseOrderId: reviewForm.purchaseOrderId,
        productRating: Number(reviewForm.productRating),
        supplierRating: Number(reviewForm.supplierRating),
        comment: reviewForm.comment,
      });
      setMsg('Thank you! Your review has been recorded and supplier performance updated.');
      setReviewForm({ purchaseOrderId: '', productRating: 5, supplierRating: 5, comment: '' });
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (!detail) return <AlertBanner type="error" message={error || 'Order not found'} />;

  const { order, purchaseOrders, samples, inspections, payments } = detail;

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg} onClose={() => setMsg('')} />}

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-2xl font-bold text-slate-900">{order.orderNumber}</h2>
              <StatusBadge status={order.status} />
              <StatusBadge status={order.paymentStatus} />
            </div>
            <p className="text-xs text-slate-600 mt-1">
              Delivery: {order.deliveryAddress} • Expected: {formatDate(order.expectedDeliveryDate)} • Mode:{' '}
              {order.fulfillmentMode}
            </p>
            {order.requiresCompanyApproval && (
              <p className="text-xs text-amber-800 mt-1">
                Company Threshold Approval: <strong>{order.companyApprovalStatus}</strong>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={orderApi.downloadPdfUrl(order._id)} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm">
                <Download className="w-4 h-4" /> Consolidated PDF
              </Button>
            </a>
            {order.paymentStatus === 'unpaid' && order.status !== 'Cancelled' && (
              <Button size="sm" onClick={handlePayment}>
                <CreditCard className="w-4 h-4" /> Record Simulated Payment ({formatCurrency(order.totalAmount)})
              </Button>
            )}
            {!['Completed', 'Cancelled', 'Delivered'].includes(order.status) && (
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  try {
                    await orderApi.cancelOrder(order._id, { reason: 'Cancelled by corporate buyer' });
                    setMsg('Corporate order cancelled and supplier capacities released.');
                    await loadOrder();
                  } catch (err) {
                    setError(err.message);
                  }
                }}
              >
                Cancel Order
              </Button>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
          <div>Subtotal: <strong>{formatCurrency(order.subtotalAmount)}</strong></div>
          <div>Taxes: <strong>{formatCurrency(order.taxAmount)}</strong></div>
          <div>Grand Total: <strong className="text-forest-900">{formatCurrency(order.totalAmount)}</strong></div>
          <div>Assembly: <strong>{order.hamperAssemblyStatus}</strong></div>
        </div>
      </Card>

      {/* Purchase Orders & Failure Recovery */}
      <Card>
        <CardHeader title="Supplier Purchase Orders" subtitle="Independent supplier commitments derived into Master Order status" />
        <CardBody className="space-y-4">
          {purchaseOrders.map((po) => (
            <div key={po._id} className="p-4 rounded-xl border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-sm text-slate-900">{po.poNumber}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    {po.productNameSnapshot} ({po.allocatedQuantity} units)
                  </span>
                </div>
                <StatusBadge status={po.status} />
              </div>
              <p className="text-xs text-slate-600">
                Supplier: <strong>{po.supplierId?.businessName}</strong> • Total:{' '}
                <strong>{formatCurrency(po.pricingSnapshot?.totalAmount)}</strong> • Deadline:{' '}
                {formatDate(po.productionDeadline)}
              </p>
              {po.dispatchDetails?.trackingNumber && (
                <p className="text-xs text-emerald-800">
                  Dispatch: {po.dispatchDetails.carrier} • Tracking #{po.dispatchDetails.trackingNumber}
                </p>
              )}

              {['Rejected', 'Replacement Required'].includes(po.status) && (
                <div className="pt-2">
                  <Button size="sm" variant="secondary" onClick={() => handleFetchAlternatives(po._id)}>
                    <RefreshCw className="w-3.5 h-3.5" /> Find Alternative Eligible Suppliers
                  </Button>
                </div>
              )}
            </div>
          ))}

          {alternatives && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <h4 className="text-sm font-bold text-amber-950">
                Alternative Suppliers for {alternatives.failedPurchaseOrder.productNameSnapshot} (Remaining Qty:{' '}
                {alternatives.remainingQuantity})
              </h4>
              {alternatives.alternatives.length === 0 ? (
                <p className="text-xs text-amber-800">No alternative approved suppliers currently match.</p>
              ) : (
                alternatives.alternatives.map((alt) => (
                  <div key={`${alt.supplierId}-${alt.productId}`} className="bg-white p-3 rounded-lg border border-amber-200 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{alt.businessName} — {alt.productName}</p>
                      <p className="text-slate-600">
                        Unit: {formatCurrency(alt.unitPrice)} • Available Cap: {alt.availableMonthlyCapacity} • Lead: {alt.productionTimeDays}d
                      </p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() =>
                        handleReplaceSupplier(alternatives.failedPurchaseOrder._id, alt.supplierId, alt.productId)
                      }
                    >
                      Approve Replacement
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Sample Approvals */}
      {samples.length > 0 && (
        <Card>
          <CardHeader title="Pre-Production Sample Approvals" />
          <CardBody className="space-y-3">
            {samples.map((s) => (
              <div key={s._id} className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">Sample Submission</span>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-slate-600 mt-1">{s.sampleNotes || 'No notes'}</p>
                </div>
                {s.status === 'pending_review' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      placeholder="Rejection reason (if rejecting)"
                      value={rejectionReasons[s._id] || ''}
                      onChange={(e) => setRejectionReasons((r) => ({ ...r, [s._id]: e.target.value }))}
                      className="py-1 text-xs"
                    />
                    <Button size="sm" onClick={() => handleSampleDecision(s._id, 'approved')}>
                      Approve Sample
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleSampleDecision(s._id, 'rejected')}>
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      {/* Timeline & Inspections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Order Visual Timeline" />
          <CardBody className="space-y-3">
            {order.statusHistory?.map((h, i) => (
              <div key={i} className="flex items-start gap-3 text-xs">
                <span className="w-2.5 h-2.5 rounded-full bg-forest-700 mt-1 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">{h.status}</p>
                  <p className="text-slate-500">{h.reason} • {formatDate(h.changedAt)}</p>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Quality Inspections & Payments" />
          <CardBody className="space-y-3 text-xs">
            {inspections.length === 0 ? (
              <p className="text-slate-500">No quality inspections recorded yet.</p>
            ) : (
              inspections.map((ins) => (
                <div key={ins._id} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex justify-between">
                    <strong>Inspection ({ins.inspectorName})</strong>
                    <StatusBadge status={ins.result} />
                  </div>
                  <p className="text-slate-600 mt-1">
                    Passed: {ins.passedQuantity}/{ins.expectedQuantity} • {ins.qualityNotes}
                  </p>
                </div>
              ))
            )}
            {payments.map((pay) => (
              <div key={pay._id} className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-200">
                <strong>Payment Ref: {pay.transactionReference}</strong>
                <p className="text-slate-700 mt-0.5">
                  {formatCurrency(pay.orderAmount)} • {pay.paymentMethod} • Simulated: Yes
                </p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* Review & Exception Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {['Delivered', 'Completed'].includes(order.status) && (
          <Card>
            <CardHeader title="Submit Product & Supplier Review" />
            <CardBody>
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <select
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  value={reviewForm.purchaseOrderId}
                  onChange={(e) => setReviewForm((f) => ({ ...f, purchaseOrderId: e.target.value }))}
                  required
                >
                  <option value="">Select Purchase Order to review...</option>
                  {purchaseOrders.map((po) => (
                    <option key={po._id} value={po._id}>
                      {po.poNumber} — {po.productNameSnapshot}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Product Rating (1-5)"
                    type="number"
                    min={1}
                    max={5}
                    value={reviewForm.productRating}
                    onChange={(e) => setReviewForm((f) => ({ ...f, productRating: e.target.value }))}
                  />
                  <Input
                    label="Supplier Rating (1-5)"
                    type="number"
                    min={1}
                    max={5}
                    value={reviewForm.supplierRating}
                    onChange={(e) => setReviewForm((f) => ({ ...f, supplierRating: e.target.value }))}
                  />
                </div>
                <Textarea
                  label="Feedback"
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                />
                <Button type="submit" size="sm">
                  <Star className="w-3.5 h-3.5" /> Submit Review
                </Button>
              </form>
            </CardBody>
          </Card>
        )}

        <Card>
          <CardHeader title="Order Exception / Dispute Desk" />
          <CardBody>
            <form onSubmit={handleException} className="space-y-3">
              <Textarea
                label="Report Issue / Raise Dispute"
                placeholder="Describe delivery delay, quantity shortage, or quality issue..."
                value={exceptionDesc}
                onChange={(e) => setExceptionDesc(e.target.value)}
              />
              <Button type="submit" variant="outline" size="sm">
                <ShieldAlert className="w-3.5 h-3.5" /> Log Exception
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
