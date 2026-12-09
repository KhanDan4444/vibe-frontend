import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useFlash } from '../../context/FlashContext';
import { createAdminSales, getAdminSales } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import { flashFromKey } from '../../i18n/flashToast';
import PageHeader from '../../components/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SalesAccountModal from '../../components/SalesAccountModal';

export default function AdminSales() {
  const { t } = useTranslation();
  const { apiFetch } = useAuth();
  const { showFlash } = useFlash();
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminSales(apiFetch);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.loadFailed'));
      setRows(data.sales || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (payload) => {
    setSaving(true);
    setFormError('');
    try {
      const res = await createAdminSales(apiFetch, payload);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      setOpen(false);
      showFlash(flashFromKey(t, 'salesAdded', { subtitleParams: { name: payload.name } }));
      await load();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={t('nav.sales')}
        subtitle={t('sales.adminSubtitle')}
        actions={<Button onClick={() => { setFormError(''); setOpen(true); }}>{t('sales.addTitle')}</Button>}
      />
      <ErrorRetryBanner message={error} onRetry={load} />
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-app-muted">{t('common.loading')}</div>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={t('sales.adminEmptyTitle')}
            body={t('sales.adminEmptyBody')}
            action={<Button onClick={() => setOpen(true)}>{t('sales.addTitle')}</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table min-w-[860px]">
              <thead>
                <tr>
                  <th>{t('sales.name')}</th>
                  <th>{t('sales.phone')}</th>
                  <th>{t('sales.username')}</th>
                  <th className="text-right">{t('sales.gymCount')}</th>
                  <th className="text-right">{t('sales.rate')}</th>
                  <th className="text-right">{t('sales.commission')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/admin/sales/${row.id}`)}
                  >
                    <td className="font-medium text-app-text-strong">{row.name}</td>
                    <td>{row.phone || '—'}</td>
                    <td>{row.username}</td>
                    <td className="text-right tabular-nums">{row.gym_count}</td>
                    <td className="text-right tabular-nums">
                      <div>{row.commission_percent == null ? '—' : `${Number(row.commission_percent)}%`}</div>
                      <div className="text-xs text-app-muted">
                        {row.monthly_commission_percent == null
                          ? '—'
                          : `${Number(row.monthly_commission_percent)}% ${t('sales.monthly')}`}
                      </div>
                    </td>
                    <td className="text-right tabular-nums">{formatMoney(Number(row.commission || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <SalesAccountModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onSubmit={handleCreate}
        saving={saving}
        error={formError}
      />
    </div>
  );
}
