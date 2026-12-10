import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Banknote, Building2, DollarSign, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useFlash } from '../../context/FlashContext';
import { getAdminSalesDetail, updateAdminSalesCommission, updateAdminSalesPayout } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import { FORM_INPUT_CLASS, fieldErrorMessage, inputClass, parseCommissionPercent } from '../../utils/validation';
import { flashFromKey } from '../../i18n/flashToast';
import PageHeader from '../../components/PageHeader';
import MetricCard from '../../components/MetricCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FieldError from '../../components/FieldError';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SalesGymTable from '../../components/SalesGymTable';

function ratesMissing(detail) {
  return detail?.commissionPercent == null || detail?.monthlyCommissionPercent == null;
}

function rateHint(detail, t, kind) {
  if (kind === 'month') {
    if (ratesMissing(detail)) return t('sales.monthHintUnset');
    return t('sales.monthHint', {
      first: formatMoney(Number(detail.firstCommissionThisMonth || 0)),
      monthly: formatMoney(Number(detail.monthlyCommissionThisMonth || 0)),
    });
  }
  const monthly = kind === 'monthly';
  if (ratesMissing(detail)) return t(monthly ? 'sales.monthlyHintUnset' : 'sales.firstHintUnset');
  return t(monthly ? 'sales.monthlyHint' : 'sales.firstHint', {
    percent: Number(monthly ? detail.monthlyCommissionPercent : detail.commissionPercent),
    amount: formatMoney(Number(monthly ? detail.laterPayment : detail.firstPayment) || 0),
  });
}

export default function AdminSalesDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { apiFetch } = useAuth();
  const { showFlash } = useFlash();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rate, setRate] = useState('');
  const [monthly, setMonthly] = useState('');
  const [rateError, setRateError] = useState('');
  const [monthlyError, setMonthlyError] = useState('');
  const [savingRate, setSavingRate] = useState(false);
  const [savingPayout, setSavingPayout] = useState('');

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

  useEffect(() => {
    const current = detail?.sales?.commission_percent;
    const currentMonthly = detail?.sales?.monthly_commission_percent;
    setRate(current == null ? '' : String(Number(current)));
    setMonthly(currentMonthly == null ? '' : String(Number(currentMonthly)));
    setRateError('');
    setMonthlyError('');
  }, [detail?.sales?.id, detail?.sales?.commission_percent, detail?.sales?.monthly_commission_percent]);

  const saveRate = async () => {
    const commissionPercent = parseCommissionPercent(rate);
    const monthlyPercent = parseCommissionPercent(monthly);
    setRateError(Number.isNaN(commissionPercent) ? t('sales.commissionInvalid') : '');
    setMonthlyError(Number.isNaN(monthlyPercent) ? t('sales.commissionInvalid') : '');
    if (Number.isNaN(commissionPercent) || Number.isNaN(monthlyPercent)) return;
    setSavingRate(true);
    try {
      const res = await updateAdminSalesCommission(apiFetch, id, commissionPercent, monthlyPercent);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      showFlash(flashFromKey(t, 'salesRates', {
        subtitleParams: { signup: commissionPercent, renewal: monthlyPercent },
      }));
      await load();
    } catch (err) {
      setRateError(err.message);
    } finally {
      setSavingRate(false);
    }
  };

  const markPayout = async (gym, part) => {
    const current = part === 'signup' ? gym.first_payout_status : gym.later_payout_status;
    if (current !== 'paid' && current !== 'pending') return;
    const status = current === 'paid' ? 'pending' : 'paid';
    setSavingPayout(`${gym.id}:${part}`);
    setError('');
    try {
      const res = await updateAdminSalesPayout(apiFetch, id, {
        gym_id: gym.id,
        part,
        status,
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      const next = await getAdminSalesDetail(apiFetch, id);
      const fresh = await parseApiResponse(next);
      if (!next.ok) throw new Error(fresh.error || t('sales.loadFailed'));
      setDetail(fresh);
      showFlash(flashFromKey(t, 'salesPayout', {
        subtitleParams: {
          gym: gym.name,
          status: t(status === 'paid' ? 'sales.payoutPaid' : 'sales.payoutPending'),
        },
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPayout('');
    }
  };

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
                commission: formatMoney(Number(detail.commission || 0)),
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
      {sales ? (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
          <MetricCard
            variant="emphasis"
            label={t('sales.gymCount')}
            value={loading ? '—' : detail?.gymCount ?? 0}
            icon={Building2}
            color="emerald"
          />
          <MetricCard
            variant="emphasis"
            label={t('sales.firstPayment')}
            value={loading ? '—' : formatMoney(Number(detail?.firstCommission || 0))}
            hint={rateHint(detail, t, 'first')}
            icon={DollarSign}
            color="brand"
          />
          <MetricCard
            variant="emphasis"
            label={t('sales.monthly')}
            value={loading ? '—' : formatMoney(Number(detail?.monthlyCommission || 0))}
            hint={rateHint(detail, t, 'monthly')}
            icon={Banknote}
            color="brand"
          />
          <MetricCard
            variant="emphasis"
            label={t('sales.thisMonth')}
            value={loading ? '—' : formatMoney(Number(detail?.commissionThisMonth || 0))}
            hint={rateHint(detail, t, 'month')}
            icon={Wallet}
            color="brand"
          />
        </div>
      ) : null}
      {sales ? (
        <div className="mb-6 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="sales-rate" className="form-label">
              {t('sales.signupPercent')}
            </label>
            <div className="relative w-28">
              <input
                id="sales-rate"
                inputMode="decimal"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className={`${inputClass(FORM_INPUT_CLASS, rateError ? { rate: rateError } : {}, 'rate')} pr-8`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-app-muted">%</span>
            </div>
            <FieldError message={fieldErrorMessage(rateError ? { rate: rateError } : {}, 'rate')} />
            <p className="mt-1 max-w-xs text-xs text-app-muted">{t('sales.firstHelp')}</p>
          </div>
          <div>
            <label htmlFor="sales-monthly-rate" className="form-label">
              {t('sales.renewalPercent')}
            </label>
            <div className="relative w-28">
              <input
                id="sales-monthly-rate"
                inputMode="decimal"
                value={monthly}
                onChange={(e) => setMonthly(e.target.value)}
                className={`${inputClass(FORM_INPUT_CLASS, monthlyError ? { monthly: monthlyError } : {}, 'monthly')} pr-8`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-app-muted">%</span>
            </div>
            <FieldError message={fieldErrorMessage(monthlyError ? { monthly: monthlyError } : {}, 'monthly')} />
            <p className="mt-1 max-w-xs text-xs text-app-muted">{t('sales.monthlyHelp')}</p>
            {!Number.isNaN(parseCommissionPercent(rate)) &&
            !Number.isNaN(parseCommissionPercent(monthly)) &&
            parseCommissionPercent(monthly) > parseCommissionPercent(rate) ? (
              <p className="mt-1 max-w-xs text-xs text-app-muted">{t('sales.renewalHigher')}</p>
            ) : null}
          </div>
          <Button type="button" onClick={saveRate} disabled={savingRate}>
            {savingRate ? t('sales.saving') : t('common.save')}
          </Button>
        </div>
      ) : null}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-app-muted">{t('common.loading')}</div>
        ) : gyms.length === 0 ? (
          <EmptyState icon={Building2} title={t('sales.emptyTitle')} body={t('sales.adminDetailEmpty')} />
        ) : (
          <SalesGymTable gyms={gyms} onPayout={markPayout} savingPayout={savingPayout} />
        )}
      </Card>
    </div>
  );
}
