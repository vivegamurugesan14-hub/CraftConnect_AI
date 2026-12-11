import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, Factory, FileSpreadsheet, ShieldCheck, Truck } from 'lucide-react';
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
import { formatDate } from '../../utils/formatters';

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

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}

      {stats.verificationStatus !== 'approved' && (
        <AlertBanner
          type="warning"
          message={`Your supplier account status is "${stats.verificationStatus}". Admin verification is required before listing active products or submitting RFQ quotations.`}
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          label="Verification Status"
          value={String(stats.verificationStatus || '—').replace(/_/g, ' ')}
          icon={ShieldCheck}
        />
        <StatCard label="Active RFQs" value={stats.activeRfqs ?? 0} icon={ClipboardList} />
        <StatCard label="Pending Quotations" value={stats.pendingQuotations ?? 0} icon={FileSpreadsheet} />
        <StatCard label="Active Orders" value={stats.activeOrdersCount ?? 0} icon={Truck} />
        <StatCard
          label="Available Capacity"
          value={`${stats.availableCapacity ?? 0} units`}
          hint={`Reserved: ${stats.reservedCapacity ?? 0}`}
          icon={Factory}
        />
      </div>

      <Card>
        <CardHeader
          title="Recent Activity & Purchase Orders"
          action={
            <Link to="/supplier/orders" className="text-xs font-medium text-forest-800 hover:underline">
              Manage Orders →
            </Link>
          }
        />
        <CardBody>
          {data?.recentPurchaseOrders?.length > 0 ? (
            <div className="divide-y divide-stone-100">
              {data.recentPurchaseOrders.slice(0, 6).map((po) => (
                <div key={po._id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-stone-900">{po.poNumber}</p>
                    <p className="text-stone-500">
                      {po.productNameSnapshot} ({po.allocatedQuantity} units) • Due: {formatDate(po.productionDeadline)}
                    </p>
                  </div>
                  <StatusBadge status={po.status} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-stone-500">No purchase orders assigned yet.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
