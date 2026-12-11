import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, Building2, DollarSign, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getSalesSummary } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import PageHeader from '../../components/PageHeader';
import MetricCard from '../../components/MetricCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SalesGymTable from '../../components/SalesGymTable';

function ratesMissing(summary) {
  return summary?.commissionPercent == null || summary?.monthlyCommissionPercent == null;
}

function rateHint(summary, t, kind) {
  if (kind === 'month') {
    if (ratesMissing(summary)) return t('sales.monthHintUnset');
    return t('sales.monthHint', {
      first: formatMoney(Number(summary.firstCommissionThisMonth || 0)),
      monthly: formatMoney(Number(summary.monthlyCommissionThisMonth || 0)),
    });
  }
  const monthly = kind === 'monthly';
  if (ratesMissing(summary)) return t(monthly ? 'sales.monthlyHintUnset' : 'sales.firstHintUnset');
  return t(monthly ? 'sales.monthlyHint' : 'sales.firstHint', {
    percent: Number(monthly ? summary.monthlyCommissionPercent : summary.commissionPercent),
    amount: formatMoney(Number(monthly ? summary.laterPayment : summary.firstPayment) || 0),
  });
}

export default function SalesDashboard() {
  const { t } = useTranslation();
  const { apiFetch } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getSalesSummary(apiFetch);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.loadHomeFailed'));
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const gyms = summary?.gyms || [];

  return (
    <div>
      <PageHeader
        title={t('sales.dashboardTitle')}
        subtitle={
          !summary || ratesMissing(summary)
            ? t('sales.dashboardSubtitleUnset')
            : t('sales.dashboardSubtitle', {
                signup: Number(summary.commissionPercent),
                renewal: Number(summary.monthlyCommissionPercent),
              })
        }
        actions={
          <Button onClick={() => navigate('/sales/register')}>
            {t('sales.registerGym')}
          </Button>
        }
      />
      <ErrorRetryBanner message={error} onRetry={load} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <MetricCard
          variant="emphasis"
          label={t('sales.gymCount')}
          value={loading ? '—' : summary?.gymCount ?? 0}
          icon={Building2}
          color="emerald"
        />
        <MetricCard
          variant="emphasis"
          label={t('sales.firstPayment')}
          value={loading ? '—' : formatMoney(Number(summary?.firstCommission || 0))}
          hint={rateHint(summary, t, 'first')}
          icon={DollarSign}
          color="brand"
        />
        <MetricCard
          variant="emphasis"
          label={t('sales.monthly')}
          value={loading ? '—' : formatMoney(Number(summary?.monthlyCommission || 0))}
          hint={rateHint(summary, t, 'monthly')}
          icon={Banknote}
          color="brand"
        />
        <MetricCard
          variant="emphasis"
          label={t('sales.thisMonth')}
          value={loading ? '—' : formatMoney(Number(summary?.commissionThisMonth || 0))}
          hint={rateHint(summary, t, 'month')}
          icon={Wallet}
          color="brand"
        />
      </div>
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-app-muted">{t('common.loading')}</div>
        ) : gyms.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={t('sales.emptyTitle')}
            body={t('sales.emptyBody')}
            action={
              <Button onClick={() => navigate('/sales/register')}>
                {t('sales.registerGym')}
              </Button>
            }
          />
        ) : (
          <SalesGymTable
            gyms={gyms}
            onOpen={(gym) => navigate(`/sales/gyms/${gym.id}`, { state: { back: '/sales' } })}
          />
        )}
      </Card>
    </div>
  );
}
