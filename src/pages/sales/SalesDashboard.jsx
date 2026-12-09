import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, DollarSign } from 'lucide-react';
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
      if (!res.ok) throw new Error(data.error || t('sales.loadFailed'));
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
        subtitle={t('sales.dashboardSubtitle')}
        actions={
          <Button onClick={() => navigate('/sales/register')}>
            {t('sales.registerGym')}
          </Button>
        }
      />
      <ErrorRetryBanner message={error} onRetry={load} />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4">
        <MetricCard
          variant="emphasis"
          label={t('sales.gymCount')}
          value={loading ? '—' : summary?.gymCount ?? 0}
          icon={Building2}
          color="emerald"
        />
        <MetricCard
          variant="emphasis"
          label={t('sales.revenue')}
          value={loading ? '—' : formatMoney(Number(summary?.revenue || 0))}
          hint={t('sales.revenueHint')}
          icon={DollarSign}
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
          <SalesGymTable gyms={gyms} />
        )}
      </Card>
    </div>
  );
}
