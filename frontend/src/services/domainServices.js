import api from './api';

export const publicApi = {
  getOverview: () => api.get('/public/overview').then((r) => r.data.data),
};

export const authApi = {
  registerCustomer: (data) => api.post('/auth/register/customer', data).then((r) => r.data.data),
  registerSupplier: (data) => api.post('/auth/register/supplier', data).then((r) => r.data.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data.data),
  updatePreferences: (data) => api.put('/auth/preferences', data).then((r) => r.data.data),
};

export const companyApi = {
  getProfile: () => api.get('/companies/profile').then((r) => r.data.data),
  updateProfile: (data) => api.put('/companies/profile', data).then((r) => r.data.data),
  getMembers: () => api.get('/companies/members').then((r) => r.data.data),
  addMember: (data) => api.post('/companies/members', data).then((r) => r.data.data),
  listApprovals: () => api.get('/company-approvals').then((r) => r.data.data),
  decideApproval: (id, data) => api.patch(`/company-approvals/${id}`, data).then((r) => r.data.data),
};

export const productApi = {
  list: (params) => api.get('/products', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/products/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/products', data).then((r) => r.data.data),
  update: (id, data) => api.put(`/products/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/products/${id}`).then((r) => r.data),
  submitEvidence: (data) => api.post('/products/sustainability-evidence', data).then((r) => r.data.data),
  uploadMedia: (formData) =>
    api
      .post('/products/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((r) => r.data.data),
};

export const supplierApi = {
  list: (params) => api.get('/suppliers', { params }).then((r) => r.data.data),
  getById: (id) => api.get(`/suppliers/${id}`).then((r) => r.data.data),
  getDashboard: () => api.get('/suppliers/dashboard').then((r) => r.data.data),
  getProfile: () => api.get('/suppliers/profile').then((r) => r.data.data),
  updateProfile: (data) => api.put('/suppliers/profile', data).then((r) => r.data.data),
  getPerformance: () => api.get('/suppliers/performance').then((r) => r.data.data),
  getCapacity: (params) => api.get('/capacity', { params }).then((r) => r.data.data),
  updateCapacity: (data) => api.put('/capacity', data).then((r) => r.data.data),
};

export const requirementApi = {
  getCustomerDashboard: () => api.get('/requirements/dashboard').then((r) => r.data.data),
  list: () => api.get('/requirements').then((r) => r.data.data),
  getById: (id) => api.get(`/requirements/${id}`).then((r) => r.data.data),
  createStructured: (data) => api.post('/requirements', data).then((r) => r.data.data),
};

export const aiApi = {
  analyzeRequirement: (data) => api.post('/ai/analyze-requirement', data).then((r) => r.data.data),
  generateHampers: (data) => api.post('/ai/generate-hamper', data).then((r) => r.data.data),
  semanticSearch: (data) => api.post('/ai/search-products', data).then((r) => r.data.data),
  explainRecommendation: (data) => api.post('/ai/explain-recommendation', data).then((r) => r.data.data),
};

export const hamperApi = {
  create: (data) => api.post('/hampers', data).then((r) => r.data.data),
  getById: (id) => api.get(`/hampers/${id}`).then((r) => r.data.data),
  update: (id, data) => api.put(`/hampers/${id}`, data).then((r) => r.data.data),
};

export const quotationApi = {
  createRfq: (data) => api.post('/quotations/request', data).then((r) => r.data.data),
  listRfqs: () => api.get('/quotations/requests').then((r) => r.data.data),
  getRfqById: (id) => api.get(`/quotations/requests/${id}`).then((r) => r.data.data),
  respondToRfq: (id, data) => api.patch(`/quotations/requests/${id}/respond`, data).then((r) => r.data.data),
  submitQuotation: (data) => api.post('/quotations/submit', data).then((r) => r.data.data),
  reviseQuotation: (id, data) => api.put(`/quotations/${id}/revise`, data).then((r) => r.data.data),
  withdrawQuotation: (id) => api.post(`/quotations/${id}/withdraw`).then((r) => r.data.data),
  compare: (requestId) => api.get(`/quotations/compare/${requestId}`).then((r) => r.data.data),
  selectAndOrder: (data) => api.post('/quotations/select', data).then((r) => r.data.data),
};

export const orderApi = {
  list: () => api.get('/orders').then((r) => r.data.data),
  getById: (id) => api.get(`/orders/${id}`).then((r) => r.data.data),
  listPurchaseOrders: (params) => api.get('/orders/purchase-orders', { params }).then((r) => r.data.data),
  updatePoStatus: (id, data) => api.patch(`/orders/purchase-orders/${id}/status`, data).then((r) => r.data.data),
  updateAssembly: (id, data) => api.patch(`/orders/${id}/assembly`, data).then((r) => r.data.data),
  addException: (id, data) => api.post(`/orders/${id}/exceptions`, data).then((r) => r.data.data),
  cancelOrder: (id, data) => api.post(`/orders/${id}/cancel`, data).then((r) => r.data.data),
  getAlternatives: (poId) => api.get(`/orders/purchase-orders/${poId}/alternatives`).then((r) => r.data.data),
  replaceSupplier: (poId, data) => api.post(`/orders/purchase-orders/${poId}/replace`, data).then((r) => r.data.data),
  downloadPdfUrl: (id) => `${import.meta.env.VITE_API_BASE_URL || '/api'}/orders/${id}/pdf`,
  submitSample: (data) => api.post('/sample-approvals', data).then((r) => r.data.data),
  listSamples: (params) => api.get('/sample-approvals', { params }).then((r) => r.data.data),
  reviewSample: (id, data) => api.patch(`/sample-approvals/${id}/status`, data).then((r) => r.data.data),
  createInspection: (data) => api.post('/inspections', data).then((r) => r.data.data),
  simulatePayment: (data) => api.post('/payments', data).then((r) => r.data.data),
  createReview: (data) => api.post('/reviews', data).then((r) => r.data.data),
};

export const notificationApi = {
  list: () => api.get('/notifications').then((r) => r.data.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data.data),
  listSuppliers: (params) => api.get('/admin/suppliers', { params }).then((r) => r.data.data),
  verifySupplier: (id, data) => api.patch(`/admin/suppliers/${id}/verification`, data).then((r) => r.data.data),
  listProducts: (params) => api.get('/admin/products', { params }).then((r) => r.data.data),
  approveProduct: (id, data) => api.patch(`/admin/products/${id}/approval`, data).then((r) => r.data.data),
  listSustainability: () => api.get('/admin/sustainability').then((r) => r.data.data),
  reviewSustainability: (id, data) => api.patch(`/admin/sustainability/${id}/review`, data).then((r) => r.data.data),
  listOrders: () => api.get('/admin/orders').then((r) => r.data.data),
  getAnalytics: () => api.get('/admin/analytics').then((r) => r.data.data),
  reviewAnomaly: (id, data) => api.patch(`/admin/quotations/${id}/review-anomaly`, data).then((r) => r.data.data),
  getAuditLogs: () => api.get('/admin/audit-logs').then((r) => r.data.data),
  getRankingWeights: () => api.get('/admin/ranking-weights').then((r) => r.data.data),
  updateRankingWeights: (data) => api.put('/admin/ranking-weights', data).then((r) => r.data.data),
};
