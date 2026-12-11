import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useFlash } from '../../context/FlashContext';
import {
  getAdminSalesGymPayments,
  getSalesGymPayments,
  updateAdminSalesPaymentStatus,
} from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import { formatDisplayDate } from '../../utils/date';
import { flashFromKey } from '../../i18n/flashToast';
import PageHeader from '../../components/PageHeader';
import Card from '../../components/ui/Card';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import PayoutStatus from '../../components/PayoutStatus';

const COLUMN = { width: '25%', verticalAlign: 'top' };

export default function GymPaymentHistory() {
  const { t } = useTranslation();
  const { gymId, id: salesId } = useParams();
  const location = useLocation();
  const { apiFetch } = useAuth();
  const { showFlash } = useFlash();
  const admin = Boolean(salesId);
  const back = location.state?.back || (admin ? `/admin/sales/${salesId}` : '/sales');
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingId, setSavingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = admin
        ? await getAdminSalesGymPayments(apiFetch, salesId, gymId)
        : await getSalesGymPayments(apiFetch, gymId);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.loadFailed'));
      setHistory(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [admin, apiFetch, gymId, salesId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const markPayment = async (payment) => {
    if (!admin || (payment.payout_status !== 'paid' && payment.payout_status !== 'pending')) return;
    const status = payment.payout_status === 'paid' ? 'pending' : 'paid';
    setSavingId(payment.id);
    setError('');
    try {
      const res = await updateAdminSalesPaymentStatus(apiFetch, salesId, gymId, payment.id, status);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      showFlash(flashFromKey(t, 'salesPayout', {
        subtitleParams: {
          gym: history?.gym?.name || '',
          status: t(status === 'paid' ? 'sales.payoutPaid' : 'sales.payoutPending'),
        },
      }));
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const gym = history?.gym;
  const payments = history?.payments || [];
  const subtitle = [gym?.owner_name, gym?.city].filter(Boolean).join(' · ');

  return (
    <div>
      <PageHeader
        title={gym?.name || t('sales.paymentHistory')}
        subtitle={subtitle || t('sales.paymentHistoryHelp')}
        actions={
          <Link to={back} className="text-sm font-medium text-app-muted hover:text-app-text">
            {t('sales.backToGyms')}
          </Link>
        }
      />
      <ErrorRetryBanner message={error} onRetry={load} />
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-app-muted">{t('common.loading')}</div>
        ) : payments.length === 0 ? (
          <p className="p-6 text-sm text-app-muted">{t('sales.noPayments')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-data-table min-w-[720px]">
              <colgroup>
                <col style={COLUMN} />
                <col style={COLUMN} />
                <col style={COLUMN} />
                <col style={COLUMN} />
              </colgroup>
              <thead>
                <tr>
                  <th style={COLUMN}>{t('table.date')}</th>
                  <th style={COLUMN}>{t('sales.paidToNiku')}</th>
                  <th style={COLUMN}>{t('sales.cut')}</th>
                  <th style={COLUMN}>{t('table.status')}</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id}>
                    <td style={COLUMN}>{formatDisplayDate(payment.date)}</td>
                    <td className="tabular-nums" style={COLUMN}>{formatMoney(payment.amount)}</td>
                    <td style={COLUMN}>
                      <div className="tabular-nums">{formatMoney(payment.cut)}</div>
                      <div className="text-xs text-app-muted">
                        {t(payment.kind === 'signup' ? 'sales.firstPayment' : 'sales.monthly')}
                        {payment.percent == null ? '' : ` · ${Number(payment.percent)}%`}
                      </div>
                    </td>
                    <td style={COLUMN}>
                      {payment.payout_status ? (
                        <PayoutStatus
                          status={payment.payout_status}
                          disabled={savingId === payment.id}
                          onToggle={admin ? () => markPayment(payment) : undefined}
                        />
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
