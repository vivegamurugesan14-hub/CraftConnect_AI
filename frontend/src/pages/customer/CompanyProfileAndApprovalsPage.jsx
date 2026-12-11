import React, { useEffect, useState } from 'react';
import { companyApi } from '../../services/domainServices';
import {
  AlertBanner,
  Button,
  Card,
  CardBody,
  CardHeader,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
} from '../../components/common/UI';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const CompanyProfilePage = () => {
  const [company, setCompany] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [memberForm, setMemberForm] = useState({
    fullName: '',
    email: '',
    password: '',
    companyRole: 'authorized_approver',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [prof, mems] = await Promise.all([companyApi.getProfile(), companyApi.getMembers()]);
      setCompany(prof);
      setMembers(mems);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const updated = await companyApi.updateProfile(company);
      setCompany(updated);
      setMsg('Company profile and approval threshold updated.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await companyApi.addMember(memberForm);
      setMemberForm({ fullName: '', email: '', password: '', companyRole: 'authorized_approver' });
      setMsg('Authorized company user added.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}
      {msg && <AlertBanner type="success" message={msg} onClose={() => setMsg('')} />}

      {company && (
        <Card>
          <CardHeader title="Corporate Profile & Governance Thresholds" />
          <CardBody>
            <form onSubmit={handleSaveCompany} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Company Name"
                value={company.name || ''}
                onChange={(e) => setCompany({ ...company, name: e.target.value })}
              />
              <Input
                label="GSTIN"
                value={company.gstNumber || ''}
                onChange={(e) => setCompany({ ...company, gstNumber: e.target.value })}
              />
              <Input
                label="Phone"
                value={company.phone || ''}
                onChange={(e) => setCompany({ ...company, phone: e.target.value })}
              />
              <Input
                label="Industry"
                value={company.industry || ''}
                onChange={(e) => setCompany({ ...company, industry: e.target.value })}
              />
              <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
                  <input
                    type="checkbox"
                    checked={Boolean(company.approvalSettings?.requireApprovalAboveThreshold)}
                    onChange={(e) =>
                      setCompany({
                        ...company,
                        approvalSettings: {
                          ...company.approvalSettings,
                          requireApprovalAboveThreshold: e.target.checked,
                        },
                      })
                    }
                  />
                  Require Authorized Approver sign-off above configured corporate order threshold
                </label>
                <Input
                  label="Approval Threshold Amount (₹)"
                  type="number"
                  value={company.approvalSettings?.approvalThresholdAmount ?? 100000}
                  onChange={(e) =>
                    setCompany({
                      ...company,
                      approvalSettings: {
                        ...company.approvalSettings,
                        approvalThresholdAmount: Number(e.target.value),
                      },
                    })
                  }
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">Save Company Settings</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader title="Authorized Company Users" subtitle="Multi-user corporate procurement access" />
        <CardBody className="space-y-4">
          <div className="divide-y divide-slate-100">
            {members.map((m) => (
              <div key={m._id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{m.fullName}</p>
                  <p className="text-slate-500">{m.email}</p>
                </div>
                <StatusBadge status={m.companyRole} />
              </div>
            ))}
          </div>

          <form onSubmit={handleAddMember} className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <Input
              label="Full Name"
              required
              value={memberForm.fullName}
              onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              required
              value={memberForm.email}
              onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
            />
            <Input
              label="Temp Password"
              type="password"
              required
              value={memberForm.password}
              onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
            />
            <Select
              label="Company Role"
              value={memberForm.companyRole}
              onChange={(e) => setMemberForm({ ...memberForm, companyRole: e.target.value })}
            >
              <option value="authorized_approver">Authorized Approver</option>
              <option value="procurement_manager">Procurement Manager</option>
              <option value="company_admin">Company Admin</option>
            </Select>
            <div className="sm:col-span-4">
              <Button type="submit" size="sm" variant="secondary">Add Company Member</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export const CompanyApprovalsPage = () => {
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reasonMap, setReasonMap] = useState({});

  const loadApprovals = async () => {
    setLoading(true);
    try {
      const list = await companyApi.listApprovals();
      setApprovals(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApprovals();
  }, []);

  const decide = async (id, status) => {
    setError('');
    try {
      await companyApi.decideApproval(id, { status, rejectionReason: reasonMap[id] || '' });
      await loadApprovals();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Corporate Threshold Approvals</h2>
      {error && <AlertBanner type="error" message={error} />}
      {approvals.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">No threshold approval requests pending.</Card>
      ) : (
        approvals.map((a) => (
          <Card key={a._id} className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{a.masterOrderId?.orderNumber || 'Order'}</span>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Order Amount: <strong>{formatCurrency(a.orderAmount)}</strong> (Threshold:{' '}
                {formatCurrency(a.configuredThreshold)}) • Requested by {a.requestedByUserId?.fullName} •{' '}
                {formatDate(a.createdAt)}
              </p>
            </div>
            {a.status === 'pending' && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  placeholder="Rejection reason (if rejecting)"
                  value={reasonMap[a._id] || ''}
                  onChange={(e) => setReasonMap((m) => ({ ...m, [a._id]: e.target.value }))}
                  className="py-1 text-xs"
                />
                <Button size="sm" onClick={() => decide(a._id, 'approved')}>Approve Order</Button>
                <Button size="sm" variant="danger" onClick={() => decide(a._id, 'rejected')}>Reject</Button>
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );
};
