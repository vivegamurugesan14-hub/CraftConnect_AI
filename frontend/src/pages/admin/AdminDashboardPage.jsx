import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Building2, Factory, Package, ShoppingCart, UserCheck } from 'lucide-react';
import { adminApi } from '../../services/domainServices';
import {
  AlertBanner,
  Card,
  CardBody,
  CardHeader,
  LoadingSkeleton,
  StatCard,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Customers" value={s.totalCustomers ?? 0} icon={Building2} />
        <StatCard label="Suppliers" value={s.totalSuppliers ?? 0} icon={Factory} />
        <StatCard label="Pending Verifications" value={s.pendingSuppliers ?? 0} icon={UserCheck} />
        <StatCard label="Products" value={s.totalProducts ?? 0} icon={Package} />
        <StatCard label="Active Orders" value={s.activeOrders ?? 0} icon={ShoppingCart} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Monthly Order Value" subtitle="Aggregated from corporate orders" />
          <CardBody className="h-64">
            {data?.monthlyOrderTrends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyOrderTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Bar dataKey="value" fill="#185c37" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-stone-500">
                No order trends recorded yet.
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Recent Platform Activity" />
          <CardBody>
            {data?.recentActivities?.length > 0 ? (
              <div className="divide-y divide-stone-100 text-xs">
                {data.recentActivities.slice(0, 6).map((act) => (
                  <div key={act._id} className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-stone-700 truncate">
                      <strong className="text-stone-900">{act.action}</strong> — {act.summary}
                    </span>
                    <span className="text-stone-400 shrink-0">{formatDate(act.createdAt)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-stone-500">No recent activities.</p>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
