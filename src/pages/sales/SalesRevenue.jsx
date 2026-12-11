import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banknote, DollarSign, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getSalesSummary } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import { formatDisplayDate } from '../../utils/date';
import { PERIOD_PRESETS } from '../../utils/paymentReport';
import { boundsForCustomRangeFrom, boundsForCustomRangeTo } from '../../utils/datePickerBounds';
import { useRevenuePeriodParams } from '../../hooks/useRevenuePeriodParams';
import PageHeader from '../../components/PageHeader';
import MetricCard from '../../components/MetricCard';
import Card from '../../components/ui/Card';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SearchField from '../../components/SearchField';
import PayoutStatus from '../../components/PayoutStatus';
import ToolbarPicker from '../../components/ToolbarPicker';
import { DateField } from '../../components/DateField';

const SALES_PERIODS = [{ id: 'all_time', labelKey: 'period.allTime' }, ...PERIOD_PRESETS];
const EVEN_COLUMN = { width: '20%', verticalAlign: 'top' };

function ratesMissing(summary) {
  return summary?.commissionPercent == null || summary?.monthlyCommissionPercent == null;
}

function rateHint(summary, t, kind) {
  const monthly = kind === 'monthly';
  if (ratesMissing(summary)) return t(monthly ? 'sales.monthlyHintUnset' : 'sales.firstHintUnset');
  return t(monthly ? 'sales.monthlyHint' : 'sales.firstHint', {
    percent: Number(monthly ? summary.monthlyCommissionPercent : summary.commissionPercent),
    amount: formatMoney(Number(monthly ? summary.periodLaterPayment : summary.periodFirstPayment) || 0),
  });
}

export default function SalesRevenue() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { apiFetch } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [periodPreset, setPeriodPreset] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const buildParams = useRevenuePeriodParams(periodPreset, customStart, customEnd);
  const customReady = periodPreset !== 'custom' || Boolean(customStart && customEnd);

  const load = useCallback(async () => {
    if (periodPreset === 'custom' && (!customStart || !customEnd)) return;
    setLoading(true);
    setError('');
    try {
      const params = periodPreset === 'all_time' ? { preset: 'all_time' } : buildParams();
      const res = await getSalesSummary(apiFetch, params);
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.loadRevenueFailed'));
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [apiFetch, buildParams, customEnd, customStart, periodPreset, t]);

  useEffect(() => {
    if (!customReady) return;
    void load();
  }, [customReady, load]);

  const periodMode = Boolean(summary?.period);
  const gyms = summary?.gyms || [];
  const periodLabel = useMemo(() => {
    if (periodPreset === 'custom' && customStart && customEnd) {
      return t('sales.periodRange', {
        start: formatDisplayDate(customStart),
        end: formatDisplayDate(customEnd),
      });
    }
    const match = SALES_PERIODS.find((item) => item.id === periodPreset);
    return t(match?.labelKey || 'period.allTime');
  }, [customEnd, customStart, periodPreset, t]);

  const listed = useMemo(() => {
    if (!periodMode) return gyms;
    return gyms.filter((gym) => Number(gym.first_in_period) > 0 || Number(gym.later_in_period) > 0);
  }, [gyms, periodMode]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return listed;
    return listed.filter((gym) => {
      const haystack = `${gym.name || ''} ${gym.city || ''} ${gym.owner_name || ''}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [listed, query]);

  const signupValue = periodMode ? summary?.periodFirstCommission : summary?.firstCommission;
  const earnedValue = periodMode ? summary?.periodCommission : summary?.commission;

  return (
    <div>
      <PageHeader
        title={t('nav.revenue')}
        subtitle={
          periodPreset === 'all_time'
            ? t('sales.revenueSubtitle')
            : t('sales.revenuePeriodSubtitle', { period: periodLabel })
        }
        actions={
          <div className="flex items-center">
            <div className="w-[10.75rem] shrink-0 [&_button]:w-full [&_button]:justify-between">
              <ToolbarPicker
                value={periodPreset}
                onChange={setPeriodPreset}
                options={SALES_PERIODS}
                label={t('period.reportPeriod')}
              />
            </div>
            <div
              className={`grid transition-[grid-template-columns,opacity] duration-300 ease-out motion-reduce:transition-none ${
                periodPreset === 'custom'
                  ? 'grid-cols-[1fr] opacity-100'
                  : 'pointer-events-none grid-cols-[0fr] opacity-0'
              }`}
              inert={periodPreset === 'custom' ? undefined : true}
              aria-hidden={periodPreset !== 'custom'}
            >
              <div className="min-w-0 overflow-hidden">
                <div className="flex items-center gap-2 pl-2">
                  <DateField
                    compact
                    value={customStart}
                    onChange={setCustomStart}
                    max={boundsForCustomRangeFrom(customEnd).max}
                  />
                  <span className="shrink-0 text-sm text-app-muted">{t('common.to')}</span>
                  <DateField
                    compact
                    value={customEnd}
                    onChange={setCustomEnd}
                    min={boundsForCustomRangeTo(customStart).min}
                    max={boundsForCustomRangeTo(customStart).max}
                  />
                </div>
              </div>
            </div>
          </div>
        }
      />
      <ErrorRetryBanner message={error} onRetry={load} />
      {!customReady ? (
        <p className="mb-4 text-sm text-app-muted">{t('sales.chooseDates')}</p>
      ) : null}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3 sm:gap-4">
        <MetricCard
          variant="emphasis"
          label={t('sales.firstPayment')}
          value={loading || !customReady ? '—' : formatMoney(Number(signupValue || 0))}
          hint={
            periodMode
              ? rateHint(summary, t, 'first')
              : ratesMissing(summary)
                ? t('sales.firstHintUnset')
                : t('sales.firstHint', {
                    percent: Number(summary?.commissionPercent),
                    amount: formatMoney(Number(summary?.firstPayment) || 0),
                  })
          }
          icon={DollarSign}
          color="brand"
        />
        {periodMode ? (
          <MetricCard
            variant="emphasis"
            label={t('sales.monthly')}
            value={loading ? '—' : formatMoney(Number(summary?.periodMonthlyCommission || 0))}
            hint={
              ratesMissing(summary)
                ? t('sales.monthlyHintUnset')
                : t('sales.periodRenewalHint')
            }
            icon={Banknote}
            color="brand"
          />
        ) : (
          <MetricCard
            variant="emphasis"
            label={t('sales.nextRenewal')}
            value={loading || !customReady ? '—' : formatMoney(Number(summary?.nextRenewal || 0))}
            hint={
              ratesMissing(summary)
                ? t('sales.nextRenewalNotEarned')
                : t('sales.nextRenewalHint', { percent: Number(summary?.monthlyCommissionPercent) })
            }
            icon={Banknote}
            color="slate"
          />
        )}
        <MetricCard
          variant="emphasis"
          label={t('sales.earned')}
          value={loading || !customReady ? '—' : formatMoney(Number(earnedValue || 0))}
          hint={t('sales.earnedHint')}
          icon={Wallet}
          color="brand"
          className="col-span-2 lg:col-span-1"
        />
      </div>
      <Card className="overflow-hidden">
        {loading || !customReady ? (
          <div className="p-6 text-sm text-app-muted">{customReady ? t('common.loading') : t('sales.chooseDates')}</div>
        ) : gyms.length === 0 ? (
          <EmptyState icon={DollarSign} title={t('sales.revenueEmptyTitle')} body={t('sales.revenueEmptyBody')} />
        ) : listed.length === 0 ? (
          <p className="p-6 text-sm text-app-muted">{t('sales.revenuePeriodEmpty')}</p>
        ) : (
          <div>
            <div className="border-b border-app-border-subtle p-4">
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder={t('sales.searchPlaceholder')}
              />
            </div>
            {visible.length === 0 ? (
              <p className="p-6 text-sm text-app-muted">{t('sales.noMatch')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="admin-data-table min-w-[720px]">
                  <colgroup>
                    <col style={EVEN_COLUMN} />
                    <col style={EVEN_COLUMN} />
                    <col style={EVEN_COLUMN} />
                    <col style={EVEN_COLUMN} />
                    <col style={EVEN_COLUMN} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th style={EVEN_COLUMN}>{t('table.gym')}</th>
                      <th style={EVEN_COLUMN}>{t('sales.city')}</th>
                      <th style={EVEN_COLUMN}>
                        <div>{t('sales.paidToNiku')}</div>
                        {periodMode ? null : (
                          <div className="text-xs font-normal text-app-muted">{t('sales.firstLicensePayment')}</div>
                        )}
                      </th>
                      <th style={EVEN_COLUMN}>{t('sales.firstPayment')}</th>
                      <th style={EVEN_COLUMN}>
                        {periodMode ? t('sales.monthly') : t('sales.nextRenewal')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((gym) => {
                      const paid = periodMode
                        ? Number(gym.first_in_period || 0) + Number(gym.later_in_period || 0)
                        : Number(gym.first_payment || 0);
                      const signup = periodMode ? gym.first_commission_in_period : gym.first_commission;
                      const third = periodMode ? gym.monthly_commission_in_period : gym.next_renewal;
                      const signupPayout = periodMode ? gym.first_payout_in_period : gym.first_payout_status;
                      const renewalPayout = periodMode ? gym.later_payout_in_period : gym.later_payout_status;
                      return (
                        <tr
                          key={gym.id}
                          className="cursor-pointer"
                          onClick={() => navigate(`/sales/gyms/${gym.id}`, { state: { back: '/sales/revenue' } })}
                        >
                          <td style={EVEN_COLUMN}>
                            <div className="font-medium text-app-text-strong">{gym.name}</div>
                            {gym.owner_name ? (
                              <div className="text-xs text-app-muted">{gym.owner_name}</div>
                            ) : null}
                          </td>
                          <td style={EVEN_COLUMN}>{gym.city || '—'}</td>
                          <td className="tabular-nums" style={EVEN_COLUMN}>{formatMoney(paid)}</td>
                          <td style={EVEN_COLUMN}>
                            <div className="tabular-nums">{formatMoney(Number(signup || 0))}</div>
                            {signupPayout ? (
                              <div className="mt-1 flex">
                                <PayoutStatus status={signupPayout} />
                              </div>
                            ) : null}
                          </td>
                          <td style={EVEN_COLUMN}>
                            <div className="tabular-nums">
                              {!periodMode && third == null ? '—' : formatMoney(Number(third || 0))}
                            </div>
                            {periodMode && renewalPayout ? (
                              <div className="mt-1 flex">
                                <PayoutStatus status={renewalPayout} />
                              </div>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
