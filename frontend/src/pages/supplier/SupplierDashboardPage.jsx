import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ClipboardList, Factory, Package, Truck } from 'lucide-react';
import { supplierApi } from '../../services/domainServices';
import {
  AlertBanner,
  Card,
  CardBody,
  CardHeader,
  LoadingSkeleton,
  StatCard,
  StatusBadge,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const SupplierDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    supplierApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const stats = data?.stats || {};
  const perf = data?.performance || {};
  const capChart = [
    { name: 'Available Capacity', units: stats.availableCapacity ?? 0 },
    { name: 'Reserved Commitments', units: stats.reservedCapacity ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}

      {stats.verificationStatus !== 'approved' && (
        <AlertBanner
          type="warning"
          message={`Your supplier account status is "${stats.verificationStatus}". Admin verification is required before listing active products or submitting RFQ quotations.`}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Verification" value={stats.verificationStatus?.replace(/_/g, ' ') || '—'} icon={Factory} />
        <StatCard label="Total Products" value={stats.totalProducts ?? 0} icon={Package} />
        <StatCard
          label="Active RFQs / Quotes"
          value={`${stats.activeRfqs ?? 0} / ${stats.pendingQuotations ?? 0}`}
          hint={`Accepted: ${stats.acceptedQuotations ?? 0}`}
          icon={ClipboardList}
        />
        <StatCard
          label="Active / Completed POs"
          value={`${stats.activeOrdersCount ?? 0} / ${stats.completedOrdersCount ?? 0}`}
          hint={`Sales: ${formatCurrency(stats.monthlySales || 0)}`}
          icon={Truck}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Monthly Production Capacity Allocation"
            subtitle={`Total Monthly Capacity: ${stats.totalMonthlyCapacity ?? 0} units`}
          />
          <CardBody className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={capChart}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="units" fill="#15803d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Supplier Performance Overview" subtitle="Computed strictly from completed platform transactions" />
          <CardBody className="space-y-3 text-sm">
            {!perf.hasSufficientHistory ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                <strong>Insufficient history</strong> — Complete at least 2 purchase orders to generate verified on-time delivery, QC pass rate, and completion metrics. CraftConnect AI never fabricates supplier scores.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50">On-Time Delivery: <strong>{perf.onTimeDeliveryRate}%</strong></div>
                <div className="p-3 rounded-lg bg-slate-50">Order Completion: <strong>{perf.orderCompletionRate}%</strong></div>
                <div className="p-3 rounded-lg bg-slate-50">QC Pass Rate: <strong>{perf.qualityInspectionPassRate}%</strong></div>
                <div className="p-3 rounded-lg bg-slate-50">Avg Customer Rating: <strong>{perf.averageRating ?? 'N/A'}</strong></div>
              </div>
            )}

            <div className="pt-2">
              <h4 className="text-xs font-semibold text-slate-700 uppercase mb-2">Recent Purchase Orders</h4>
              {data?.recentPurchaseOrders?.length > 0 ? (
                <div className="space-y-2">
                  {data.recentPurchaseOrders.slice(0, 4).map((po) => (
                    <div key={po._id} className="p-2.5 rounded-lg border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold">{po.poNumber}</span> — {po.productNameSnapshot} ({po.allocatedQuantity})
                        <p className="text-slate-400">Due: {formatDate(po.productionDeadline)}</p>
                      </div>
                      <StatusBadge status={po.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No purchase orders assigned yet.</p>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
