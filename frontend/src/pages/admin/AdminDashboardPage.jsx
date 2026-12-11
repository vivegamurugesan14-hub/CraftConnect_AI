import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { Building2, Factory, Package, ShoppingCart } from 'lucide-react';
import { adminApi } from '../../services/domainServices';
import {
  AlertBanner,
  Card,
  CardBody,
  CardHeader,
  LoadingSkeleton,
  StatCard,
} from '../../components/common/UI';
import { formatCategoryLabel, formatCurrency, formatDate } from '../../utils/formatters';

const COLORS = ['#14532d', '#15803d', '#10b981', '#0ea5e9', '#f59e0b'];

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

  if (loading) return <LoadingSkeleton rows={5} />;

  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Corporate Buyers" value={s.totalCustomers ?? 0} icon={Building2} />
        <StatCard
          label="Suppliers (Approved / Pending)"
          value={`${s.approvedSuppliers ?? 0} / ${s.pendingSuppliers ?? 0}`}
          hint={`Total: ${s.totalSuppliers ?? 0}`}
          icon={Factory}
        />
        <StatCard
          label="Products (Total / Pending)"
          value={`${s.totalProducts ?? 0} / ${s.pendingProducts ?? 0}`}
          icon={Package}
        />
        <StatCard
          label="Procurement Value"
          value={formatCurrency(s.procurementValue || 0)}
          hint={`Active: ${s.activeOrders ?? 0} | Completed: ${s.completedOrders ?? 0}`}
          icon={ShoppingCart}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Monthly Platform Order Value" subtitle="Aggregated from real MongoDB MasterOrders" />
          <CardBody className="h-64">
            {data?.monthlyOrderTrends?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.monthlyOrderTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Bar dataKey="value" fill="#15803d" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">No order trends yet.</div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Supplier Category Distribution" />
          <CardBody className="h-64">
            {data?.supplierCategoryStats?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.supplierCategoryStats.map((c) => ({ ...c, name: formatCategoryLabel(c.category) }))}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {data.supplierCategoryStats.map((_, idx) => (
                      <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-500">No suppliers registered yet.</div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Recent Platform Audit Activity" />
        <CardBody>
          {data?.recentActivities?.length > 0 ? (
            <div className="divide-y divide-slate-100 text-xs">
              {data.recentActivities.map((act) => (
                <div key={act._id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-semibold text-slate-900">{act.action}</span> — {act.summary}
                  </div>
                  <span className="text-slate-400 shrink-0">{formatDate(act.createdAt)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No activities recorded yet.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
};
