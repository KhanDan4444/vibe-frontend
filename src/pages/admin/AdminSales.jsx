import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit, Users } from 'lucide-react';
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

const EVEN_COLUMN = { width: `${100 / 6}%`, verticalAlign: 'top' };
import StatusBadge from '../../components/StatusBadge';
import { iconActionIdle } from '../../utils/surfaceClasses';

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
      showFlash(flashFromKey(t, 'salesAdded', {
        subtitleParams: {
          name: payload.name,
          signup: payload.commission_percent,
          renewal: payload.monthly_commission_percent,
        },
      }));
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
            <table className="admin-data-table min-w-[720px]">
              <colgroup>
                <col style={EVEN_COLUMN} />
                <col style={EVEN_COLUMN} />
                <col style={EVEN_COLUMN} />
                <col style={EVEN_COLUMN} />
                <col style={EVEN_COLUMN} />
                <col style={EVEN_COLUMN} />
              </colgroup>
              <thead>
                <tr>
                  <th style={EVEN_COLUMN}>{t('sales.name')}</th>
                  <th style={EVEN_COLUMN}>{t('sales.phone')}</th>
                  <th style={EVEN_COLUMN}>{t('sales.username')}</th>
                  <th style={EVEN_COLUMN}>{t('sales.gymCount')}</th>
                  <th style={EVEN_COLUMN}>{t('sales.signupPercent')}</th>
                  <th style={EVEN_COLUMN}>{t('sales.earned')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/admin/sales/${row.id}`)}
                  >
                    <td style={EVEN_COLUMN}>
                      <div className="flex items-center gap-1">
                        <Link
                          to={`/admin/sales/${row.id}`}
                          className="font-medium text-app-text-strong hover:underline"
                          onClick={(event) => event.stopPropagation()}
                        >
                          {row.name}
                        </Link>
                        <button
                          type="button"
                          className={`${iconActionIdle} h-7 w-7 shrink-0`}
                          title={t('sales.editAccount')}
                          aria-label={t('sales.editAccount')}
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/admin/sales/${row.id}`, { state: { editAccount: true } });
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      </div>
                      {row.is_active === false ? (
                        <div className="mt-1">
                          <StatusBadge status="suspended" />
                        </div>
                      ) : null}
                    </td>
                    <td style={EVEN_COLUMN}>{row.phone || '—'}</td>
                    <td style={EVEN_COLUMN}>{row.username}</td>
                    <td className="tabular-nums" style={EVEN_COLUMN}>{row.gym_count}</td>
                    <td className="tabular-nums" style={EVEN_COLUMN}>
                      <div>{row.commission_percent == null ? '—' : `${Number(row.commission_percent)}%`}</div>
                      <div className="text-xs text-app-muted">
                        {row.monthly_commission_percent == null
                          ? '—'
                          : `${Number(row.monthly_commission_percent)}% ${t('sales.renewalPercent')}`}
                      </div>
                    </td>
                    <td className="tabular-nums" style={EVEN_COLUMN}>{formatMoney(Number(row.commission || 0))}</td>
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
