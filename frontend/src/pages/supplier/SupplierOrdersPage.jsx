import React, { useEffect, useState } from 'react';
import { orderApi, supplierApi } from '../../services/domainServices';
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

export const SupplierOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [dispatchForm, setDispatchForm] = useState({});
  const [sampleModalPo, setSampleModalPo] = useState(null);
  const [sampleNotes, setSampleNotes] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await orderApi.listPurchaseOrders();
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const transition = async (poId, status) => {
    setError('');
    setMsg('');
    try {
      await orderApi.updatePoStatus(poId, {
        status,
        dispatchDetails: status === 'Dispatched' ? dispatchForm[poId] : undefined,
      });
      setMsg(`Purchase Order updated to "${status}".`);
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitSample = async (e) => {
    e.preventDefault();
    try {
      await orderApi.submitSample({ purchaseOrderId: sampleModalPo._id, sampleNotes });
      setSampleModalPo(null);
      setSampleNotes('');
      setMsg('Pre-production sample submitted for buyer review.');
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Supplier Purchase Orders</h2>
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg} onClose={() => setMsg('')} />}

      {orders.length === 0 ? (
        <EmptyState title="No Purchase Orders Assigned" description="When a buyer selects your quotation, your purchase order appears here." />
      ) : (
        <div className="space-y-4">
          {orders.map((po) => (
            <Card key={po._id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{po.poNumber}</span>
                  <span className="text-xs text-slate-500 ml-2">
                    Master: {po.masterOrderId?.orderNumber} • {po.productNameSnapshot} ({po.allocatedQuantity} units)
                  </span>
                </div>
                <StatusBadge status={po.status} />
              </div>

              <p className="text-xs text-slate-600">
                PO Value: <strong>{formatCurrency(po.pricingSnapshot?.totalAmount)}</strong> • Production Deadline:{' '}
                {formatDate(po.productionDeadline)} • Sample Required: {po.sampleApprovalRequired ? (po.sampleApproved ? 'Approved' : 'Pending') : 'No'}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {po.status === 'Sent' && (
                  <>
                    <Button size="sm" onClick={() => transition(po._id, 'Accepted')}>Accept PO</Button>
                    <Button size="sm" variant="danger" onClick={() => transition(po._id, 'Rejected')}>Reject PO</Button>
                  </>
                )}
                {po.status === 'Accepted' && po.sampleApprovalRequired && !po.sampleApproved && (
                  <Button size="sm" variant="secondary" onClick={() => setSampleModalPo(po)}>
                    Submit Pre-Production Sample
                  </Button>
                )}
                {['Accepted', 'Sample Approved', 'Rework Required'].includes(po.status) &&
                  (!po.sampleApprovalRequired || po.sampleApproved) && (
                    <Button size="sm" onClick={() => transition(po._id, 'Production In Progress')}>
                      Start Bulk Production
                    </Button>
                  )}
                {po.status === 'Production In Progress' && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => transition(po._id, 'Ready For Collection')}>
                      Mark Ready For Collection
                    </Button>
                    <Input
                      placeholder="Carrier"
                      className="py-1 text-xs w-28"
                      value={dispatchForm[po._id]?.carrier || ''}
                      onChange={(e) =>
                        setDispatchForm((d) => ({ ...d, [po._id]: { ...d[po._id], carrier: e.target.value } }))
                      }
                    />
                    <Input
                      placeholder="Tracking #"
                      className="py-1 text-xs w-32"
                      value={dispatchForm[po._id]?.trackingNumber || ''}
                      onChange={(e) =>
                        setDispatchForm((d) => ({ ...d, [po._id]: { ...d[po._id], trackingNumber: e.target.value } }))
                      }
                    />
                    <Button size="sm" onClick={() => transition(po._id, 'Dispatched')}>Dispatch Direct</Button>
                  </>
                )}
                {po.status === 'Dispatched' && (
                  <Button size="sm" onClick={() => transition(po._id, 'Delivered')}>Mark Delivered</Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {sampleModalPo && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-5 space-y-4">
            <h3 className="font-bold text-slate-900">Submit Sample — {sampleModalPo.poNumber}</h3>
            <form onSubmit={handleSubmitSample} className="space-y-3">
              <Textarea label="Sample Details & Packaging Notes" required value={sampleNotes} onChange={(e) => setSampleNotes(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setSampleModalPo(null)}>Cancel</Button>
                <Button type="submit" size="sm">Submit Sample</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export const SupplierCapacityAndProfilePage = ({ mode = 'capacity' }) => {
  const [capacity, setCapacity] = useState(null);
  const [profile, setProfile] = useState(null);
  const [newTotal, setNewTotal] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [cap, prof] = await Promise.all([supplierApi.getCapacity(), supplierApi.getProfile()]);
      setCapacity(cap);
      setProfile(prof);
      setNewTotal(String(cap.current?.totalMonthlyCapacity ?? prof.totalMonthlyCapacity));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCapacitySave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await supplierApi.updateCapacity({ totalMonthlyCapacity: Number(newTotal) });
      setMsg('Monthly production capacity updated.');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await supplierApi.updateProfile(profile);
      setMsg('Supplier profile updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg} onClose={() => setMsg('')} />}

      {mode === 'capacity' ? (
        <>
          <Card>
            <CardHeader
              title={`Monthly Capacity Ledger (${capacity?.current?.periodKey})`}
              subtitle="Prevents double-allocation across concurrent corporate purchase orders"
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-slate-50">Total Monthly: <strong>{capacity?.current?.totalMonthlyCapacity}</strong></div>
                <div className="p-4 rounded-xl bg-amber-50">Reserved Commitments: <strong>{capacity?.current?.reservedCapacity}</strong></div>
                <div className="p-4 rounded-xl bg-emerald-50">Available: <strong className="text-forest-900">{capacity?.current?.availableCapacity}</strong></div>
              </div>
              <form onSubmit={handleCapacitySave} className="flex flex-wrap items-end gap-3">
                <Input label="Update Total Monthly Capacity (units)" type="number" value={newTotal} onChange={(e) => setNewTotal(e.target.value)} />
                <Button type="submit" size="sm">Update Capacity</Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Active Capacity Allocations" />
            <CardBody>
              {capacity?.current?.allocations?.length > 0 ? (
                <div className="divide-y divide-slate-100 text-xs">
                  {capacity.current.allocations.map((a) => (
                    <div key={a._id} className="py-2.5 flex justify-between">
                      <span>PO {a.purchaseOrderId} — {a.quantityReserved} units</span>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No capacity allocations recorded in this period.</p>
              )}
            </CardBody>
          </Card>
        </>
      ) : (
        profile && (
          <Card>
            <CardHeader title="Supplier Business Profile" action={<StatusBadge status={profile.verificationStatus} />} />
            <CardBody>
              <form onSubmit={handleProfileSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Business Name" value={profile.businessName || ''} onChange={(e) => setProfile({ ...profile, businessName: e.target.value })} />
                <Input label="Owner Name" value={profile.ownerName || ''} onChange={(e) => setProfile({ ...profile, ownerName: e.target.value })} />
                <Input label="Phone" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                <Input label="Default Lead Time (days)" type="number" value={profile.defaultLeadTimeDays || 14} onChange={(e) => setProfile({ ...profile, defaultLeadTimeDays: Number(e.target.value) })} />
                <div className="sm:col-span-2">
                  <Textarea label="Description" rows={3} value={profile.description || ''} onChange={(e) => setProfile({ ...profile, description: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit">Save Profile</Button>
                </div>
              </form>
            </CardBody>
          </Card>
        )
      )}
    </div>
  );
};
