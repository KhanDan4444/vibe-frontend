export const getSalesSummary = (apiFetch) => apiFetch('/sales/summary');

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

export const updateAdminSalesCommission = (apiFetch, id, commissionPercent, monthlyPercent) =>
  apiFetch(`/admin/sales/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      commission_percent: commissionPercent,
      monthly_commission_percent: monthlyPercent,
    }),
  });
