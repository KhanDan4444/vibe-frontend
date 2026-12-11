export const getSalesSummary = (apiFetch, params) => {
  const search = new URLSearchParams();
  if (params?.preset) search.set('preset', params.preset);
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  const query = search.toString();
  return apiFetch(query ? `/sales/summary?${query}` : '/sales/summary');
};

export const getSalesPlans = (apiFetch) => apiFetch('/sales/saas-plans');

export const enrollSalesGym = (apiFetch, payload) =>
  apiFetch('/sales/gyms/enroll', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const getAdminSales = (apiFetch) => apiFetch('/admin/sales');

export const createAdminSales = (apiFetch, payload) =>
  apiFetch('/admin/sales', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const getAdminSalesDetail = (apiFetch, id) => apiFetch(`/admin/sales/${id}`);

export const getSalesGymPayments = (apiFetch, gymId) =>
  apiFetch(`/sales/gyms/${gymId}/payments`);

export const getAdminSalesGymPayments = (apiFetch, salesId, gymId) =>
  apiFetch(`/admin/sales/${salesId}/gyms/${gymId}/payments`);

export const updateAdminSalesPaymentStatus = (apiFetch, salesId, gymId, paymentId, status) =>
  apiFetch(`/admin/sales/${salesId}/gyms/${gymId}/payments/${paymentId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const updateAdminSalesAccount = (apiFetch, id, payload) =>
  apiFetch(`/admin/sales/${id}/account`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const updateAdminSalesPayout = (apiFetch, id, payload) =>
  apiFetch(`/admin/sales/${id}/payout`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const updateAdminSalesCommission = (apiFetch, id, commissionPercent, monthlyPercent) =>
  apiFetch(`/admin/sales/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      commission_percent: commissionPercent,
      monthly_commission_percent: monthlyPercent,
    }),
  });
