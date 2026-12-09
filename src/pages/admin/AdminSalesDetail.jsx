import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getAdminSalesDetail } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import PageHeader from '../../components/PageHeader';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SalesGymTable from '../../components/SalesGymTable';

export default function AdminSalesDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { apiFetch } = useAuth();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminSalesDetail(apiFetch, id);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.loadFailed'));
      setDetail(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, id, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const gyms = detail?.gyms || [];
  const sales = detail?.sales;

  return (
    <div>
      <PageHeader
        title={sales?.name || t('nav.sales')}
        subtitle={
          sales
            ? t('sales.detailSubtitle', {
                count: detail.gymCount ?? 0,
                revenue: formatMoney(Number(detail.revenue || 0)),
              })
            : t('sales.adminSubtitle')
        }
        actions={
          <Link to="/admin/sales" className="text-sm font-medium text-app-muted hover:text-app-text">
            {t('sales.backToSales')}
          </Link>
        }
      />
      <ErrorRetryBanner message={error} onRetry={load} />
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-app-muted">{t('common.loading')}</div>
        ) : gyms.length === 0 ? (
          <EmptyState icon={Building2} title={t('sales.emptyTitle')} body={t('sales.adminDetailEmpty')} />
        ) : (
          <SalesGymTable gyms={gyms} />
        )}
      </Card>
    </div>
  );
}
