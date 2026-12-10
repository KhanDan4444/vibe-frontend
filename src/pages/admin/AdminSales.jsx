import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useFlash } from '../../context/FlashContext';
import { createAdminSales, getAdminSales, updateAdminSalesAccount } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import { flashFromKey } from '../../i18n/flashToast';
import PageHeader from '../../components/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SalesAccountModal from '../../components/SalesAccountModal';
import SalesEditAccountModal from '../../components/SalesEditAccountModal';

const DATA_COLUMN = { width: '15.5%', verticalAlign: 'top' };
const ACTION_COLUMN = { width: '7%', verticalAlign: 'middle' };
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
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [formError, setFormError] = useState('');
  const [editError, setEditError] = useState('');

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

  const handleEdit = async (payload) => {
    if (!editing) return;
    setSavingEdit(true);
    setEditError('');
    try {
      const res = await updateAdminSalesAccount(apiFetch, editing.id, {
        ...payload,
        is_active: editing.is_active !== false,
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      setEditing(null);
      showFlash(flashFromKey(t, 'salesAccount', { subtitleParams: { name: payload.name } }));
      await load();
    } catch (err) {
      setEditError(err.message);
    } finally {
      setSavingEdit(false);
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
                <col style={DATA_COLUMN} />
                <col style={DATA_COLUMN} />
                <col style={DATA_COLUMN} />
                <col style={DATA_COLUMN} />
                <col style={DATA_COLUMN} />
                <col style={DATA_COLUMN} />
                <col style={ACTION_COLUMN} />
              </colgroup>
              <thead>
                <tr>
                  <th style={DATA_COLUMN}>{t('sales.name')}</th>
                  <th style={DATA_COLUMN}>{t('sales.phone')}</th>
                  <th style={DATA_COLUMN}>{t('sales.username')}</th>
                  <th style={DATA_COLUMN}>{t('sales.gymCount')}</th>
                  <th style={DATA_COLUMN}>{t('sales.signupPercent')}</th>
                  <th style={DATA_COLUMN}>{t('sales.earned')}</th>
                  <th style={ACTION_COLUMN}>
                    <span className="sr-only">{t('sales.editAccount')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/admin/sales/${row.id}`)}
                  >
                    <td style={DATA_COLUMN}>
                      <Link
                        to={`/admin/sales/${row.id}`}
                        className="font-medium text-app-text-strong hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {row.name}
                      </Link>
                      {row.is_active === false ? (
                        <div className="mt-1">
                          <StatusBadge status="suspended" />
                        </div>
                      ) : null}
                    </td>
                    <td style={DATA_COLUMN}>{row.phone || '—'}</td>
                    <td style={DATA_COLUMN}>{row.username}</td>
                    <td className="tabular-nums" style={DATA_COLUMN}>{row.gym_count}</td>
                    <td className="tabular-nums" style={DATA_COLUMN}>
                      <div>{row.commission_percent == null ? '—' : `${Number(row.commission_percent)}%`}</div>
                      <div className="text-xs text-app-muted">
                        {row.monthly_commission_percent == null
                          ? '—'
                          : `${Number(row.monthly_commission_percent)}% ${t('sales.renewalPercent')}`}
                      </div>
                    </td>
                    <td className="tabular-nums" style={DATA_COLUMN}>{formatMoney(Number(row.commission || 0))}</td>
                    <td style={ACTION_COLUMN}>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          className={`${iconActionIdle} row-icon-action`}
                          title={t('sales.editAccount')}
                          aria-label={t('sales.editAccount')}
                          onClick={(event) => {
                            event.stopPropagation();
                            setEditError('');
                            setEditing(row);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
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
      <SalesEditAccountModal
        open={Boolean(editing)}
        sales={editing}
        onClose={() => setEditing(null)}
        onSubmit={handleEdit}
        saving={savingEdit}
        error={editError}
      />
    </div>
  );
}
