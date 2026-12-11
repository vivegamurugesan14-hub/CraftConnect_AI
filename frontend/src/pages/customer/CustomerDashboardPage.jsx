import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, FileSpreadsheet, PlusCircle, Truck } from 'lucide-react';
import { requirementApi } from '../../services/domainServices';
import { useAuth } from '../../context/AuthContext';
import {
  AlertBanner,
  Button,
  Card,
  CardBody,
  CardHeader,
  LoadingSkeleton,
  StatCard,
  StatusBadge,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const CustomerDashboardPage = () => {
  const { user, company } = useAuth();
  const [data, setData] = useState(null);
  const [recentRequirements, setRecentRequirements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([requirementApi.getCustomerDashboard(), requirementApi.list()])
      .then(([dash, reqs]) => {
        setData(dash);
        setRecentRequirements(Array.isArray(reqs) ? reqs.slice(0, 5) : []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-forest-700">{company?.name || 'Corporate Workspace'}</p>
            <h2 className="text-xl font-semibold text-stone-900 mt-0.5">Welcome back, {user?.fullName}</h2>
          </div>
          <Link to="/customer/requirements">
            <Button size="sm">
              <PlusCircle className="w-4 h-4" /> Create Requirement
            </Button>
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Active Orders" value={stats.activeOrdersCount ?? 0} icon={Truck} />
        <StatCard label="Pending Quotations" value={stats.pendingQuotations ?? 0} icon={FileSpreadsheet} />
        <StatCard label="Total Requirements" value={stats.totalRequirements ?? 0} icon={ClipboardList} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Recent Requirements"
            action={
              <Link to="/customer/requirements" className="text-xs font-medium text-forest-800 hover:underline">
                View all →
              </Link>
            }
          />
          <CardBody>
            {recentRequirements.length > 0 ? (
              <div className="divide-y divide-stone-100">
                {recentRequirements.map((r) => (
                  <div key={r._id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-stone-900">{r.occasion}</p>
                      <p className="text-xs text-stone-500">
                        {r.quantity} hampers • {formatCurrency(r.budgetPerHamper)}/hamper
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-stone-500">No gifting requirements created yet.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Recent Activity"
            action={
              <Link to="/customer/orders" className="text-xs font-medium text-forest-800 hover:underline">
                Orders →
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {data?.recentOrders?.length > 0 ? (
              data.recentOrders.slice(0, 4).map((o) => (
                <Link
                  key={o._id}
                  to={`/customer/orders/${o._id}`}
                  className="p-3 rounded-lg border border-stone-200 flex items-center justify-between hover:bg-stone-50 transition-colors"
                >
                  <div>
                    <p className="text-sm font-medium text-stone-900">{o.orderNumber}</p>
                    <p className="text-xs text-stone-500">Expected: {formatDate(o.expectedDeliveryDate)}</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-xs font-semibold text-stone-900">{formatCurrency(o.totalAmount)}</p>
                    <StatusBadge status={o.status} />
                  </div>
                </Link>
              ))
            ) : data?.notifications?.length > 0 ? (
              data.notifications.slice(0, 4).map((n) => (
                <div key={n._id} className="p-3 rounded-lg bg-[#FAF9F6] border border-stone-200">
                  <p className="text-xs font-semibold text-stone-900">{n.title}</p>
                  <p className="text-xs text-stone-600 mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-stone-500">No recent procurement activity yet.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
