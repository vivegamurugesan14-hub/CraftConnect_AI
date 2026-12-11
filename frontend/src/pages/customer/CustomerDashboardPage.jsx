import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ClipboardList, FileSpreadsheet, PackageCheck, PlusCircle, ShoppingBag, Truck } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    requirementApi
      .getCustomerDashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={5} />;

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}

      <Card className="p-6 bg-gradient-to-r from-forest-900 to-emerald-800 text-white border-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-200">Corporate Buyer Workspace</p>
            <h2 className="text-2xl font-bold mt-1">Welcome back, {user?.fullName}</h2>
            <p className="text-sm text-emerald-100 mt-1">{company?.name}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/customer/requirements">
              <Button variant="secondary" size="sm">
                <PlusCircle className="w-4 h-4" /> New Gifting Requirement
              </Button>
            </Link>
            <Link to="/customer/marketplace">
              <Button variant="outline" size="sm" className="bg-white/10 text-white border-white/30 hover:bg-white/20">
                <ShoppingBag className="w-4 h-4" /> Explore Products
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Requirements" value={stats.totalRequirements ?? 0} icon={ClipboardList} />
        <StatCard label="Pending Quotations" value={stats.pendingQuotations ?? 0} icon={FileSpreadsheet} />
        <StatCard label="Active Orders" value={stats.activeOrdersCount ?? 0} icon={Truck} />
        <StatCard
          label="Completed Orders"
          value={stats.completedOrdersCount ?? 0}
          hint={`Total Spend: ${formatCurrency(stats.totalProcurementSpend || 0)}`}
          icon={PackageCheck}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader title="Monthly Procurement Spending" subtitle="Calculated from non-cancelled corporate orders" />
          <CardBody className="h-72">
            {data?.procurementChart?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.procurementChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(val) => formatCurrency(val)} />
                  <Bar dataKey="spend" fill="#15803d" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">
                No procurement spending recorded yet. Place your first bulk order to populate analytics.
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recent Notifications" />
          <CardBody className="space-y-3">
            {data?.notifications?.length > 0 ? (
              data.notifications.slice(0, 5).map((n) => (
                <div key={n._id} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-500">No recent notifications.</p>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Recent Corporate Orders"
            action={
              <Link to="/customer/orders" className="text-xs font-medium text-forest-800 hover:underline">
                View all →
              </Link>
            }
          />
          <CardBody>
            {data?.recentOrders?.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {data.recentOrders.map((o) => (
                  <Link
                    key={o._id}
                    to={`/customer/orders/${o._id}`}
                    className="py-3 flex items-center justify-between hover:bg-slate-50 px-2 rounded-lg"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{o.orderNumber}</p>
                      <p className="text-xs text-slate-500">Expected: {formatDate(o.expectedDeliveryDate)}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-sm font-semibold text-slate-900">{formatCurrency(o.totalAmount)}</p>
                      <StatusBadge status={o.status} />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No orders placed yet.</p>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Recommended Sustainable Products"
            action={
              <Link to="/customer/marketplace" className="text-xs font-medium text-forest-800 hover:underline">
                Browse catalog →
              </Link>
            }
          />
          <CardBody>
            {data?.recommendedProducts?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.recommendedProducts.slice(0, 4).map((p) => (
                  <div key={p._id} className="p-3 rounded-lg border border-slate-200 space-y-1">
                    <p className="text-xs font-semibold text-slate-900 line-clamp-1">{p.name}</p>
                    <p className="text-[11px] text-slate-500">{p.supplierId?.businessName}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-forest-900">{formatCurrency(p.basePrice)}</span>
                      <StatusBadge status={p.sustainabilityStatus} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No approved products available yet.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
