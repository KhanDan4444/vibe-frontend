import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Banknote, Building2, DollarSign, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useFlash } from '../../context/FlashContext';
import { getAdminSalesDetail, updateAdminSalesAccount, updateAdminSalesCommission, updateAdminSalesPayout } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';
import { formatMoney } from '../../utils/formatMoney';
import { FORM_INPUT_CLASS, MIN_PASSWORD_LENGTH, fieldErrorMessage, inputClass, isValidEthiopianPhone, parseCommissionPercent } from '../../utils/validation';
import { flashFromKey } from '../../i18n/flashToast';
import PageHeader from '../../components/PageHeader';
import MetricCard from '../../components/MetricCard';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import FieldError from '../../components/FieldError';
import EmptyState from '../../components/EmptyState';
import ErrorRetryBanner from '../../components/ErrorRetryBanner';
import SalesGymTable from '../../components/SalesGymTable';
import EthiopianPhoneField from '../../components/EthiopianPhoneField';
import RequiredMark from '../../components/ui/RequiredMark';
import StatusBadge from '../../components/StatusBadge';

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
  const location = useLocation();
  const navigate = useNavigate();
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
  const [editingRates, setEditingRates] = useState(false);
  const [editingAccount, setEditingAccount] = useState(false);
  const [savingPayout, setSavingPayout] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountPhone, setAccountPhone] = useState('');
  const [accountUsername, setAccountUsername] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountConfirm, setAccountConfirm] = useState('');
  const [accountErrors, setAccountErrors] = useState({});
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingActive, setSavingActive] = useState(false);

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
    if (!location.state?.editAccount) return;
    setEditingAccount(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  useEffect(() => {
    const current = detail?.sales?.commission_percent;
    const currentMonthly = detail?.sales?.monthly_commission_percent;
    setRate(current == null ? '' : String(Number(current)));
    setMonthly(currentMonthly == null ? '' : String(Number(currentMonthly)));
    setRateError('');
    setMonthlyError('');
  }, [detail?.sales?.id, detail?.sales?.commission_percent, detail?.sales?.monthly_commission_percent]);

  useEffect(() => {
    const current = detail?.sales;
    setAccountName(current?.name || '');
    setAccountPhone(current?.phone || '');
    setAccountUsername(current?.username || '');
    setAccountPassword('');
    setAccountConfirm('');
    setAccountErrors({});
  }, [detail?.sales?.id, detail?.sales?.name, detail?.sales?.phone, detail?.sales?.username]);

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
      setEditingRates(false);
      await load();
    } catch (err) {
      setRateError(err.message);
    } finally {
      setSavingRate(false);
    }
  };

  const saveAccount = async (event) => {
    event.preventDefault();
    const next = {};
    if (!accountName.trim()) next.name = t('sales.fieldRequired');
    if (!isValidEthiopianPhone(accountPhone)) next.phone = t('validation.phoneInvalid');
    if (accountUsername.trim().length < 3) next.username = t('sales.usernameMin');
    if (accountPassword && accountPassword.length < MIN_PASSWORD_LENGTH) next.password = t('account.passwordMin8');
    if (accountPassword && accountPassword !== accountConfirm) next.confirmPassword = t('account.passwordMismatch');
    setAccountErrors(next);
    if (Object.keys(next).length) return;
    setSavingAccount(true);
    setError('');
    try {
      const res = await updateAdminSalesAccount(apiFetch, id, {
        name: accountName.trim(),
        phone: accountPhone,
        username: accountUsername.trim().toLowerCase(),
        password: accountPassword,
        is_active: detail?.sales?.is_active !== false,
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      showFlash(flashFromKey(t, 'salesAccount', { subtitleParams: { name: accountName.trim() } }));
      setEditingAccount(false);
      await load();
    } catch (err) {
      setAccountErrors({ form: err.message });
    } finally {
      setSavingAccount(false);
    }
  };

  const setActive = async (isActive) => {
    const current = detail?.sales;
    if (!current) return;
    setSavingActive(true);
    setError('');
    try {
      const res = await updateAdminSalesAccount(apiFetch, id, {
        name: current.name,
        phone: current.phone,
        username: current.username,
        password: '',
        is_active: isActive,
      });
      const data = await parseApiResponse(res);
      if (!res.ok) throw new Error(data.error || t('sales.saveFailed'));
      showFlash(flashFromKey(t, isActive ? 'salesRestored' : 'salesSuspended', {
        subtitleParams: { name: current.name },
      }));
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingActive(false);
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
          <div className="flex items-center gap-3">
            {sales ? (
              <Button
                type="button"
                variant={sales.is_active === false ? 'secondary' : 'dangerGhost'}
                onClick={() => setActive(sales.is_active === false)}
                disabled={savingActive}
              >
                {savingActive
                  ? t('sales.saving')
                  : t(sales.is_active === false ? 'sales.restore' : 'sales.suspend')}
              </Button>
            ) : null}
            <Link to="/admin/sales" className="text-sm font-medium text-app-muted hover:text-app-text">
              {t('sales.backToSales')}
            </Link>
          </div>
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
      {sales && editingAccount ? (
        <Card className="mb-6 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-app-text-strong">{t('sales.accountTitle')}</h2>
            {sales.is_active === false ? <StatusBadge status="suspended" /> : null}
          </div>
          <p className="mb-4 max-w-xl text-sm text-app-muted">
            {sales.is_active === false ? t('sales.suspendedHint') : t('sales.accountHelp')}
          </p>
          <form onSubmit={saveAccount} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sales-account-name" className="form-label">
                {t('sales.name')}
                <RequiredMark />
              </label>
              <input
                id="sales-account-name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className={inputClass(FORM_INPUT_CLASS, accountErrors, 'name')}
              />
              <FieldError message={fieldErrorMessage(accountErrors, 'name')} />
            </div>
            <div>
              <label htmlFor="sales-account-phone" className="form-label">
                {t('sales.phone')}
                <RequiredMark />
              </label>
              <EthiopianPhoneField
                id="sales-account-phone"
                value={accountPhone}
                onChange={setAccountPhone}
                error={Boolean(accountErrors.phone)}
              />
              <FieldError message={fieldErrorMessage(accountErrors, 'phone')} />
            </div>
            <div>
              <label htmlFor="sales-account-username" className="form-label">
                {t('sales.username')}
                <RequiredMark />
              </label>
              <input
                id="sales-account-username"
                value={accountUsername}
                autoComplete="off"
                onChange={(e) => setAccountUsername(e.target.value)}
                className={inputClass(FORM_INPUT_CLASS, accountErrors, 'username')}
              />
              <FieldError message={fieldErrorMessage(accountErrors, 'username')} />
            </div>
            <div>
              <label htmlFor="sales-account-password" className="form-label">
                {t('sales.newPassword')}
              </label>
              <input
                id="sales-account-password"
                type="password"
                autoComplete="new-password"
                value={accountPassword}
                onChange={(e) => setAccountPassword(e.target.value)}
                className={inputClass(FORM_INPUT_CLASS, accountErrors, 'password')}
              />
              <p className="mt-1 text-xs text-app-muted">{t('sales.passwordOptional')}</p>
              <FieldError message={fieldErrorMessage(accountErrors, 'password')} />
            </div>
            <div>
              <label htmlFor="sales-account-confirm" className="form-label">
                {t('sales.confirmPassword')}
              </label>
              <input
                id="sales-account-confirm"
                type="password"
                autoComplete="new-password"
                value={accountConfirm}
                onChange={(e) => setAccountConfirm(e.target.value)}
                className={inputClass(FORM_INPUT_CLASS, accountErrors, 'confirmPassword')}
              />
              <FieldError message={fieldErrorMessage(accountErrors, 'confirmPassword')} />
            </div>
            <div className="flex items-end">
              <Button type="submit" disabled={savingAccount}>
                {savingAccount ? t('sales.saving') : t('common.save')}
              </Button>
            </div>
            <FieldError message={accountErrors.form} />
          </form>
        </Card>
      ) : null}
      {sales && (ratesMissing(detail) || editingRates) ? (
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
      {sales && (!editingAccount || !(ratesMissing(detail) || editingRates)) ? (
        <div className="mb-6 flex flex-wrap items-center gap-4">
          {editingAccount ? null : (
            <button
              type="button"
              className="text-sm font-medium text-app-muted hover:text-app-text"
              onClick={() => setEditingAccount(true)}
            >
              {t('sales.editAccount')}
            </button>
          )}
          {sales.is_active === false ? <StatusBadge status="suspended" /> : null}
          {ratesMissing(detail) || editingRates ? null : (
            <button
              type="button"
              className="text-sm font-medium text-app-muted hover:text-app-text"
              onClick={() => setEditingRates(true)}
            >
              {t('sales.changePercents')}
            </button>
          )}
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
