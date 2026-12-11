import React, { useEffect, useState } from 'react';
import { adminApi, orderApi } from '../../services/domainServices';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  LoadingSkeleton,
  StatusBadge,
} from '../../components/common/UI';
import { formatCategoryLabel, formatCurrency, formatDate } from '../../utils/formatters';

export const AdminSuppliersPage = () => {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setSuppliers(await adminApi.listSuppliers());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (id, verificationStatus) => {
    setError('');
    try {
      await adminApi.verifySupplier(id, { verificationStatus });
      setMsg(`Supplier marked ${verificationStatus}.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-slate-900">Supplier Verification & Onboarding</h2>
      {error && <AlertBanner type="error" message={error} />}
      {msg && <AlertBanner type="success" message={msg} />}
      <div className="space-y-3">
        {suppliers.map((s) => (
          <Card key={s._id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{s.businessName}</span>
                <Badge>{formatCategoryLabel(s.category)}</Badge>
                <StatusBadge status={s.verificationStatus} />
              </div>
              <p className="text-xs text-slate-600">
                Owner: {s.ownerName} • {s.email} • Capacity: {s.totalMonthlyCapacity}/mo • {s.address}
              </p>
              <p className="text-xs text-slate-500">{s.description}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {s.verificationStatus !== 'approved' && (
                <Button size="sm" onClick={() => decide(s._id, 'approved')}>Approve</Button>
              )}
              {s.verificationStatus !== 'rejected' && (
                <Button size="sm" variant="danger" onClick={() => decide(s._id, 'rejected')}>Reject</Button>
              )}
              {s.verificationStatus === 'approved' && (
                <Button size="sm" variant="outline" onClick={() => decide(s._id, 'suspended')}>Suspend</Button>
              )}
              {s.verificationStatus === 'suspended' && (
                <Button size="sm" variant="secondary" onClick={() => decide(s._id, 'approved')}>Reactivate</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const AdminProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setProducts(await adminApi.listProducts());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (id, approvalStatus) => {
    try {
      await adminApi.approveProduct(id, { approvalStatus });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-slate-900">Product Catalog Moderation</h2>
      {error && <AlertBanner type="error" message={error} />}
      <div className="space-y-3">
        {products.map((p) => (
          <Card key={p._id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{p.name}</span>
                <StatusBadge status={p.approvalStatus} />
                <StatusBadge status={p.sustainabilityStatus} />
              </div>
              <p className="text-xs text-slate-600">
                Supplier: {p.supplierId?.businessName} • {formatCurrency(p.basePrice)} • MOQ {p.moq} • Material: {p.materialComposition}
              </p>
            </div>
            <div className="flex gap-2">
              {p.approvalStatus !== 'approved' && (
                <Button size="sm" onClick={() => decide(p._id, 'approved')}>Approve Product</Button>
              )}
              {p.approvalStatus !== 'rejected' && (
                <Button size="sm" variant="danger" onClick={() => decide(p._id, 'rejected')}>Reject</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const AdminSustainabilityPage = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setRecords(await adminApi.listSustainability());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (id, status) => {
    try {
      await adminApi.reviewSustainability(id, { status });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold text-slate-900">Sustainability Evidence Verification</h2>
      {error && <AlertBanner type="error" message={error} />}
      {records.map((ev) => (
        <Card key={ev._id} className="p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-slate-900">{ev.title}</span>
              <span className="text-xs text-slate-500 ml-2">
                {ev.supplierId?.businessName} • Product: {ev.productId?.name || 'Company-level'}
              </span>
            </div>
            <StatusBadge status={ev.status} />
          </div>
          <p className="text-xs text-slate-600">Issuer: {ev.issuer} • Cert #: {ev.certificateNumber || 'N/A'}</p>
          {ev.aiExtractedSummary && (
            <p className="text-xs bg-emerald-50 border border-emerald-100 p-2.5 rounded text-slate-700">
              {ev.aiExtractedSummary}
            </p>
          )}
          <div className="flex gap-2 pt-1">
            {ev.status !== 'verified' && <Button size="sm" onClick={() => decide(ev._id, 'verified')}>Verify Evidence</Button>}
            {ev.status !== 'rejected' && <Button size="sm" variant="danger" onClick={() => decide(ev._id, 'rejected')}>Reject</Button>}
          </div>
        </Card>
      ))}
    </div>
  );
};

export const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [pos, setPos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [ordList, poList] = await Promise.all([adminApi.listOrders(), orderApi.listPurchaseOrders()]);
      setOrders(ordList);
      setPos(poList);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const inspectPass = async (po) => {
    try {
      if (po.status === 'Ready For Collection') {
        await orderApi.updatePoStatus(po._id, { status: 'Collected' });
      }
      if (['Ready For Collection', 'Collected', 'Dispatched', 'Delivered'].includes(po.status)) {
        await orderApi.updatePoStatus(po._id, { status: 'Quality Inspection' });
      }
      await orderApi.createInspection({
        masterOrderId: po.masterOrderId?._id || po.masterOrderId,
        purchaseOrderId: po._id,
        receivedQuantity: po.allocatedQuantity,
        passedQuantity: po.allocatedQuantity,
        failedQuantity: 0,
        result: 'passed',
        qualityNotes: 'Admin QC check passed.',
      });
      setMsg(`Quality inspection passed for ${po.poNumber}.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Corporate Orders & Quality Inspection Control</h2>
      {error && <AlertBanner type="error" message={error} />}
      {msg && <AlertBanner type="success" message={msg} />}

      <Card>
        <CardHeader title="Master Corporate Orders" />
        <CardBody className="space-y-3">
          {orders.map((o) => (
            <div key={o._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-sm text-slate-900">{o.orderNumber}</span> — {o.companyId?.name}
                <p className="text-slate-500 mt-0.5">
                  Total: {formatCurrency(o.totalAmount)} • Assembly: {o.hamperAssemblyStatus} • Expected: {formatDate(o.expectedDeliveryDate)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={o.status} />
                {o.hamperAssemblyStatus === 'pending' && o.fulfillmentMode !== 'direct_single' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await orderApi.updateAssembly(o._id, { hamperAssemblyStatus: 'completed' });
                      await load();
                    }}
                  >
                    Complete Assembly
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Purchase Orders Inspection Queue" />
        <CardBody className="space-y-3">
          {pos.map((po) => (
            <div key={po._id} className="p-3.5 rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-900">{po.poNumber}</span> — {po.productNameSnapshot} ({po.allocatedQuantity} units)
                <p className="text-slate-500">Supplier: {po.supplierId?.businessName}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={po.status} />
                {['Ready For Collection', 'Collected', 'Quality Inspection', 'Dispatched', 'Delivered'].includes(po.status) && (
                  <Button size="sm" onClick={() => inspectPass(po)}>Record QC Pass</Button>
                )}
              </div>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
};

export const AdminAnalyticsAndLogsPage = ({ section = 'analytics' }) => {
  const [analytics, setAnalytics] = useState(null);
  const [logs, setLogs] = useState([]);
  const [weights, setWeights] = useState({
    quality: 30,
    price: 25,
    capacity: 20,
    deliveryReliability: 15,
    sustainabilityEvidence: 10,
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [an, lg, wt] = await Promise.all([
        adminApi.getAnalytics(),
        adminApi.getAuditLogs(),
        adminApi.getRankingWeights(),
      ]);
      setAnalytics(an);
      setLogs(lg);
      setWeights(wt);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveWeights = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await adminApi.updateRankingWeights(weights);
      setMsg('Supplier ranking weights saved.');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}
      {msg && <AlertBanner type="success" message={msg} />}

      {section === 'analytics' && analytics && (
        <>
          <h2 className="text-2xl font-bold text-slate-900">Procurement Analytics & Anomaly Review</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Order Completion Rate</p>
              <p className="text-2xl font-bold text-forest-900 mt-1">{analytics.orderCompletionRate}%</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Requirements</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{analytics.requirementsCount}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Flagged Unusual Quotations</p>
              <p className="text-2xl font-bold text-amber-700 mt-1">{analytics.flaggedQuotations?.length || 0}</p>
            </Card>
          </div>

          <Card>
            <CardHeader title="Flagged Unusual Quotations (Requires Human Review)" />
            <CardBody className="space-y-3 text-xs">
              {analytics.flaggedQuotations?.length > 0 ? (
                analytics.flaggedQuotations.map((q) => (
                  <div key={q._id} className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
                    <div>
                      <strong>{q.supplierId?.businessName}</strong> — {q.productId?.name} ({formatCurrency(q.unitPrice)})
                      <p className="text-slate-700">{q.anomalyCheck?.reason}</p>
                    </div>
                    {q.anomalyCheck?.reviewedByAdmin ? (
                      <Badge variant="success">Reviewed</Badge>
                    ) : (
                      <Button
                        size="sm"
                        onClick={async () => {
                          await adminApi.reviewAnomaly(q._id, { adminReviewNote: 'Verified by Admin' });
                          await load();
                        }}
                      >
                        Mark Reviewed
                      </Button>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-slate-500">No unusual quotations flagged.</p>
              )}
            </CardBody>
          </Card>
        </>
      )}

      {section === 'auditLogs' && (
        <Card>
          <CardHeader title="Platform Audit Logs" subtitle="Security, AI decisions, verifications & order state changes" />
          <CardBody className="divide-y divide-slate-100 text-xs">
            {logs.map((l) => (
              <div key={l._id} className="py-2.5 flex justify-between gap-4">
                <div>
                  <span className="font-bold text-slate-900">{l.action}</span> ({l.actorRole}) — {l.summary}
                </div>
                <span className="text-slate-400 shrink-0">{formatDate(l.createdAt)}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      {section === 'settings' && (
        <Card>
          <CardHeader title="Configurable Supplier Ranking Weights" subtitle="Weights must sum to exactly 100%" />
          <CardBody>
            <form onSubmit={handleSaveWeights} className="grid grid-cols-1 sm:grid-cols-5 gap-4">
              <Input label="Quality (%)" type="number" value={weights.quality} onChange={(e) => setWeights({ ...weights, quality: Number(e.target.value) })} />
              <Input label="Price (%)" type="number" value={weights.price} onChange={(e) => setWeights({ ...weights, price: Number(e.target.value) })} />
              <Input label="Capacity (%)" type="number" value={weights.capacity} onChange={(e) => setWeights({ ...weights, capacity: Number(e.target.value) })} />
              <Input label="Delivery (%)" type="number" value={weights.deliveryReliability} onChange={(e) => setWeights({ ...weights, deliveryReliability: Number(e.target.value) })} />
              <Input label="Sustainability (%)" type="number" value={weights.sustainabilityEvidence} onChange={(e) => setWeights({ ...weights, sustainabilityEvidence: Number(e.target.value) })} />
              <div className="sm:col-span-5">
                <Button type="submit">Update Ranking Weights</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
};
