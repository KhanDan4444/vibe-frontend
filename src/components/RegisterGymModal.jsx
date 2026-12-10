import { useState, useCallback, useMemo } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useModalFormDraft } from '../utils/useModalFormDraft';
import { clearLocalStorageDraft, useLocalStorageDraft } from '../utils/useLocalStorageDraft';
import { todayString, formatDisplayDate } from '../utils/date';
import { boundsForLicensePayment } from '../utils/datePickerBounds';
import { calculateEndDate } from '../utils/memberDates';
import { addDays } from '../utils/saasRenew';
import {
  validateAdminGymRegister,
  showValidationError,
  inputClass,
  fieldErrorMessage,
  clearFieldError,
  clearAllFieldErrors,
  FORM_INPUT_CLASS,
  firstFailure,
  validateRequiredName,
  validateRequiredCity,
  validateOptionalGymAddress,
  validateUsername,
  validateOptionalEmail,
  validatePassword,
  validatePasswordMatch,
  validateRequiredEthiopianPhone,
  MIN_PASSWORD_LENGTH,
  ok,
  fail,
} from '../utils/validation';
import FieldError from './FieldError';
import { DateField } from './DateField';
import { PAYMENT_METHOD_OPTIONS, translatePaymentMethod } from '../i18n/helpers.js';
import ResponsiveModal from './ResponsiveModal';
import Button from './ui/Button';
import RequiredMark from './ui/RequiredMark';
import EthiopianPhoneField from './EthiopianPhoneField';
import MoneyAmountInput from './ui/MoneyAmountInput';
import Card from './ui/Card';
import PageHeader from './PageHeader';
import EnrollStepProgress from './EnrollStepProgress';
import PasswordRule from './auth/PasswordRule';
import { formatMoney } from '../utils/formatMoney';
import { modalBody, modalHeader, modalFooter, modalStepFooter } from '../utils/modalLayout';
import { modalTitle } from '../utils/surfaceClasses';

/** Sentinel value for Free Trial in the plan select (not a SaaS plan id). */
export const FREE_TRIAL_PLAN_VALUE = 'trial';

/** Admin enroll only — distinct from public signup `vibe.draft.register-gym`. */
const ADMIN_REGISTER_GYM_DRAFT_KEY = 'vibe.draft.admin-register-gym';

function isAdminRegisterGymDraft(raw) {
  return (
    raw &&
    typeof raw === 'object' &&
    typeof raw.gymName === 'string' &&
    typeof raw.phone === 'string' &&
    Number(raw.registerStep) >= 1
  );
}

function adminRegisterGymDraftIsDirty(draft) {
  return Boolean(
    draft.gymName?.trim() ||
      draft.city?.trim() ||
      draft.address?.trim() ||
      draft.ownerName?.trim() ||
      draft.username?.trim() ||
      draft.email?.trim() ||
      draft.phone?.trim() ||
      draft.saasPlanId ||
      draft.trialDays?.toString?.().trim?.() ||
      draft.skipPayment ||
      Number(draft.registerStep) > 1 ||
      (draft.method && draft.method !== 'Bank Transfer') ||
      draft.amount?.toString?.().trim?.()
  );
}

function validateRegisterStep1({
  gymName,
  city,
  address,
  ownerName,
  username,
  email,
  password,
  confirm,
  phone,
}) {
  return firstFailure(
    validateRequiredName(gymName, { field: 'gymName' }),
    validateRequiredCity(city),
    validateOptionalGymAddress(address),
    validateRequiredName(ownerName, { field: 'ownerName' }),
    validateUsername(username),
    validateOptionalEmail(email),
    validatePassword(password),
    validatePasswordMatch(password, confirm),
    validateRequiredEthiopianPhone(phone)
  );
}

/**
 * Register a gym tenant. Use variant="page" for stepped full-page flow (admin).
 * Modal variant keeps a single-scroll form for compact use.
 */
export default function RegisterGymModal({
  isOpen = true,
  onClose,
  onSubmit,
  saasPlans = [],
  saving = false,
  error: externalError,
  variant = 'modal',
  backLabelKey = 'modals.registerGym.backToGyms',
  forSales = false,
  signupPercent = null,
  draftKey = ADMIN_REGISTER_GYM_DRAFT_KEY,
}) {
  const { t } = useTranslation();
  const isPage = variant === 'page';

  const [gymName, setGymName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [phone, setPhone] = useState('');
  const [showLengthRule, setShowLengthRule] = useState(false);
  const [showMatchRule, setShowMatchRule] = useState(false);
  const [saasPlanId, setSaasPlanId] = useState('');
  const [trialDays, setTrialDays] = useState('');
  const [skipPayment, setSkipPayment] = useState(false);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Bank Transfer');
  const [paymentDate, setPaymentDate] = useState('');
  const [error, setError] = useState('');
  const [localFieldErrors, setLocalFieldErrors] = useState({});
  const [registerStep, setRegisterStep] = useState(1);
  const [registerMaxStep, setRegisterMaxStep] = useState(1);
  const [registerDone, setRegisterDone] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fieldErrors = localFieldErrors;
  const fc = (field) => inputClass(FORM_INPUT_CLASS, fieldErrors, field);
  const isBusy = saving || submitting;
  const lengthOk = password.length >= MIN_PASSWORD_LENGTH;
  const matchOk = confirm.length > 0 && password === confirm;

  const initDefaults = useCallback(() => {
    setGymName('');
    setCity('');
    setAddress('');
    setOwnerName('');
    setEmail('');
    setUsername('');
    setPassword('');
    setConfirm('');
    setPhone('');
    setShowLengthRule(false);
    setShowMatchRule(false);
    setSaasPlanId('');
    setTrialDays('');
    setSkipPayment(false);
    setAmount('');
    setMethod('Bank Transfer');
    setPaymentDate(todayString());
    setError('');
    clearAllFieldErrors(setLocalFieldErrors);
    setRegisterStep(1);
    setRegisterMaxStep(1);
    setRegisterDone(null);
  }, []);

  const { markTouched, resetDraft } = useModalFormDraft({
    isOpen,
    scopeKey: 'register',
    initialize: initDefaults,
    saving: isBusy,
  });

  const adminRegisterDraftValue = useMemo(
    () => ({
      gymName,
      city,
      address,
      ownerName,
      email,
      username,
      phone,
      saasPlanId,
      trialDays,
      skipPayment,
      amount,
      method,
      paymentDate,
      registerStep,
      registerMaxStep,
    }),
    [
      gymName,
      city,
      address,
      ownerName,
      email,
      username,
      phone,
      saasPlanId,
      trialDays,
      skipPayment,
      amount,
      method,
      paymentDate,
      registerStep,
      registerMaxStep,
    ]
  );

  const applyAdminRegisterDraft = useCallback(
    (next) => {
      setGymName(next.gymName || '');
      setCity(next.city || '');
      setAddress(next.address || '');
      setOwnerName(next.ownerName || '');
      setEmail(next.email || '');
      setUsername(next.username || '');
      setPhone(next.phone || '');
      setSaasPlanId(next.saasPlanId || '');
      setTrialDays(next.trialDays != null ? String(next.trialDays) : '');
      setSkipPayment(Boolean(next.skipPayment));
      setAmount(next.amount != null ? String(next.amount) : '');
      setMethod(next.method || 'Bank Transfer');
      setPaymentDate(next.paymentDate || todayString());
      setRegisterStep(Number(next.registerStep) > 0 ? Number(next.registerStep) : 1);
      setRegisterMaxStep(Number(next.registerMaxStep) > 0 ? Number(next.registerMaxStep) : 1);
      // Passwords never drafted — user re-enters on step 1 before submit.
      setPassword('');
      setConfirm('');
      markTouched();
    },
    [markTouched]
  );

  const { clearDraft: clearAdminRegisterStorageDraft } = useLocalStorageDraft({
    key: draftKey,
    enabled: Boolean(isOpen && !registerDone),
    value: adminRegisterDraftValue,
    isDirty: adminRegisterGymDraftIsDirty,
    isValid: isAdminRegisterGymDraft,
    apply: applyAdminRegisterDraft,
  });

  if (!isOpen) return null;

  const isFreeTrial = saasPlanId === FREE_TRIAL_PLAN_VALUE;
  const trialDaysNum = parseInt(trialDays, 10);
  const selectedPlan = isFreeTrial
    ? null
    : saasPlans.find((p) => String(p.id) === String(saasPlanId));
  const registerSteps = [
    { id: 'gym', label: t('modals.registerGym.stepGym') },
    { id: 'plan', label: t('modals.registerGym.stepPlan') },
    { id: 'payment', label: t('modals.registerGym.stepPayment') },
  ];

  const displayError = error || externalError;
  const bannerError = displayError && !Object.keys(fieldErrors).length ? displayError : '';

  const validateStep = (step) => {
    if (step === 1) {
      return showValidationError(
        validateRegisterStep1({
          gymName,
          city,
          address,
          ownerName,
          username,
          email,
          password,
          confirm,
          phone,
        }),
        setError,
        t,
        { setFieldErrors: setLocalFieldErrors }
      );
    }
    if (step === 2) {
      if (!saasPlanId) {
        return showValidationError(
          fail('validation.selectSaasPlan', 'saasPlanId'),
          setError,
          t,
          { setFieldErrors: setLocalFieldErrors }
        );
      }
      if (isFreeTrial) {
        if (!Number.isFinite(trialDaysNum) || trialDaysNum < 1) {
          return showValidationError(
            fail('validation.trialDaysRequired', 'trialDays'),
            setError,
            t,
            { setFieldErrors: setLocalFieldErrors }
          );
        }
        return true;
      }
      if (saasPlans.length === 0) {
        setError(t('modals.registerGym.needSaasPlanFirst'));
        return false;
      }
      return true;
    }
    return true;
  };

  const goNext = () => {
    setError('');
    if (registerStep === 1) {
      if (!validateStep(1)) return;
      window.setTimeout(() => {
        setRegisterStep(2);
        setRegisterMaxStep((m) => Math.max(m, 2));
      }, 0);
      return;
    }
    if (registerStep === 2) {
      if (!validateStep(2)) return;
      window.setTimeout(() => {
        setRegisterStep(3);
        setRegisterMaxStep((m) => Math.max(m, 3));
      }, 0);
    }
  };

  const selectStep = (n) => {
    if (n < 1 || n > registerMaxStep || n === registerStep) return;
    if (n > registerStep) {
      for (let s = registerStep; s < n; s += 1) {
        if (!validateStep(s)) return;
      }
    }
    setError('');
    clearAllFieldErrors(setLocalFieldErrors);
    setRegisterStep(n);
  };

  const buildPayload = () => {
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedAddress = address.trim();
    const base = {
      gymName: gymName.trim(),
      city: city.trim(),
      ownerName: ownerName.trim(),
      username: username.trim().toLowerCase(),
      password,
      phone: trimmedPhone,
    };
    if (trimmedEmail) base.email = trimmedEmail;
    if (trimmedAddress) base.address = trimmedAddress;
    if (isFreeTrial) {
      return {
        ...base,
        trialDays: trialDaysNum,
        skipPayment: true,
        start_date: todayString(),
      };
    }
    const withPlan = { ...base, saasPlanId: parseInt(saasPlanId, 10) };
    if (skipPayment) {
      return { ...withPlan, skipPayment: true, start_date: todayString() };
    }
    return {
      ...withPlan,
      skipPayment: false,
      amount: parseFloat(amount),
      date: paymentDate,
      start_date: paymentDate,
      method,
    };
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    if (isPage && registerStep < 3) return;
    if (isBusy) return;
    setError('');
    clearAllFieldErrors(setLocalFieldErrors);

    const registerResult = validateAdminGymRegister({
      gymName,
      city,
      address,
      ownerName,
      username,
      email,
      password,
      confirm,
      phone,
      saasPlanId: isFreeTrial ? '' : saasPlanId,
      trialDays: isFreeTrial ? trialDaysNum : undefined,
      skipPayment: isFreeTrial ? true : skipPayment,
      amount,
      paymentDate,
    });
    if (!showValidationError(registerResult, setError, t, { setFieldErrors: setLocalFieldErrors })) {
      // After draft restore, password is empty — send user back to re-enter it.
      if (
        registerResult?.field === 'password' ||
        registerResult?.field === 'confirm' ||
        !password
      ) {
        setRegisterStep(1);
        setRegisterMaxStep((m) => Math.max(m, 1));
      }
      return;
    }

    const payload = buildPayload();
    const start = payload.start_date || todayString();
    const endIso = isFreeTrial
      ? addDays(start, trialDaysNum - 1)
      : selectedPlan
        ? calculateEndDate(start, selectedPlan.duration)
        : '';

    setSubmitting(true);
    try {
      await onSubmit(payload);
      clearLocalStorageDraft(draftKey);
      clearAdminRegisterStorageDraft();
      if (isPage) {
        setRegisterDone({
          gymName: payload.gymName,
          ownerName: payload.ownerName,
          username: payload.username,
          planName: isFreeTrial ? t('modals.registerGym.freeTrial') : selectedPlan?.name || '',
          skipPayment: payload.skipPayment,
          amount: payload.skipPayment ? null : payload.amount,
          method: payload.skipPayment ? null : payload.method,
          startDate: payload.start_date,
          endDate: endIso && endIso !== '—' ? endIso : '',
        });
      } else {
        resetDraft();
      }
    } catch {
      // Parent sets externalError / throws; keep form open.
    } finally {
      setSubmitting(false);
    }
  };

  const startAnother = () => {
    clearLocalStorageDraft(draftKey);
    clearAdminRegisterStorageDraft();
    resetDraft();
    setRegisterDone(null);
    setRegisterStep(1);
    setRegisterMaxStep(1);
  };

  const step1Fields = (
    <section className="space-y-4">
      <p className="text-sm font-semibold text-app-text-strong">{t('auth.signupSectionGym')}</p>
      <div>
        <label className="form-label">
          {t('modals.registerGym.gymName')}
          <RequiredMark />
        </label>
        <input
          type="text"
          required={!isPage}
          placeholder={t('modals.registerGym.gymNamePlaceholder')}
          className={fc('gymName')}
          value={gymName}
          onChange={(e) => {
            setGymName(e.target.value);
            clearFieldError(setLocalFieldErrors, 'gymName');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'gymName')} />
      </div>
      <div>
        <label className="form-label">
          {t('modals.registerGym.gymCity')}
          <RequiredMark />
        </label>
        <input
          type="text"
          required={!isPage}
          autoComplete="address-level2"
          placeholder={t('modals.registerGym.gymCityPlaceholder')}
          className={fc('city')}
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            clearFieldError(setLocalFieldErrors, 'city');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'city')} />
      </div>
      <div>
        <label className="form-label">
          {t('modals.registerGym.gymAddress')}
          <span className="ml-1 text-xs font-normal text-app-muted">({t('account.optional')})</span>
        </label>
        <input
          type="text"
          autoComplete="street-address"
          placeholder={t('modals.registerGym.gymAddressPlaceholder')}
          className={fc('address')}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            clearFieldError(setLocalFieldErrors, 'address');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'address')} />
      </div>

      <p className="pt-2 text-sm font-semibold text-app-text-strong">{t('auth.signupSectionAccount')}</p>
      <div>
        <label className="form-label">
          {t('modals.registerGym.ownerName')}
          <RequiredMark />
        </label>
        <input
          type="text"
          required={!isPage}
          autoComplete="name"
          placeholder={t('modals.registerGym.ownerNamePlaceholder')}
          className={fc('ownerName')}
          value={ownerName}
          onChange={(e) => {
            setOwnerName(e.target.value);
            clearFieldError(setLocalFieldErrors, 'ownerName');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'ownerName')} />
      </div>
      <div>
        <label className="form-label">
          {t('modals.registerGym.username')}
          <RequiredMark />
        </label>
        <input
          type="text"
          required={!isPage}
          autoComplete="username"
          pattern="[a-z0-9._]{3,30}"
          title={t('account.usernamePattern')}
          placeholder={t('modals.registerGym.usernamePlaceholder')}
          className={fc('username')}
          value={username}
          onChange={(e) => {
            setUsername(e.target.value.toLowerCase());
            clearFieldError(setLocalFieldErrors, 'username');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'username')} />
        <p className="mt-1.5 text-xs text-app-muted">{t('modals.registerGym.usernameHint')}</p>
      </div>
      <div>
        <label className="form-label">
          {t('modals.registerGym.ownerEmail')}
          <span className="ml-1 text-xs font-normal text-app-muted">({t('account.optional')})</span>
        </label>
        <input
          type="email"
          autoComplete="email"
          placeholder={t('modals.registerGym.emailPlaceholder')}
          className={fc('email')}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearFieldError(setLocalFieldErrors, 'email');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'email')} />
      </div>
      <div>
        <label className="form-label">
          {t('auth.password')}
          <RequiredMark />
        </label>
        <input
          type="password"
          required={!isPage}
          autoComplete="new-password"
          placeholder={t('modals.registerGym.passwordPlaceholder')}
          className={fc('password')}
          value={password}
          onFocus={() => setShowLengthRule(true)}
          onChange={(e) => {
            setPassword(e.target.value);
            setShowLengthRule(true);
            clearFieldError(setLocalFieldErrors, 'password');
          }}
        />
        <PasswordRule
          show={showLengthRule || password.length > 0}
          ok={lengthOk}
          label={t('account.passwordMin8')}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'password')} />
      </div>
      <div>
        <label className="form-label">
          {t('auth.confirmPassword')}
          <RequiredMark />
        </label>
        <input
          type="password"
          required={!isPage}
          autoComplete="new-password"
          placeholder={t('modals.registerGym.confirmPasswordPlaceholder')}
          className={fc('confirmPassword')}
          value={confirm}
          onFocus={() => setShowMatchRule(true)}
          onChange={(e) => {
            setConfirm(e.target.value);
            setShowMatchRule(true);
            clearFieldError(setLocalFieldErrors, 'confirmPassword');
          }}
        />
        <PasswordRule
          show={showMatchRule || confirm.length > 0}
          ok={matchOk}
          label={t('account.passwordsMatch')}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'confirmPassword')} />
      </div>
      <div>
        <label className="form-label">
          {t('modals.registerGym.phone')}
          <RequiredMark />
        </label>
        <EthiopianPhoneField
          required={!isPage}
          value={phone}
          error={Boolean(fieldErrors.phone)}
          onChange={(next) => {
            setPhone(next);
            clearFieldError(setLocalFieldErrors, 'phone');
          }}
        />
        <FieldError message={fieldErrorMessage(fieldErrors, 'phone')} />
      </div>
    </section>
  );

  const step2Fields = (
    <section className="space-y-4">
      {saasPlans.length === 0 ? (
        <div className="ui-alert-amber">
          {t(forSales ? 'sales.planOrTrial' : 'modals.registerGym.needSaasPlanOrTrial')}
        </div>
      ) : null}
      <div>
        <label className="form-label">
          {t('modals.registerGym.saasPlan')}
          <RequiredMark />
        </label>
        <select
          required={!isPage}
          className={`ui-select ${fc('saasPlanId')} cursor-pointer`}
          value={saasPlanId}
          onChange={(e) => {
            const nextId = e.target.value;
            setSaasPlanId(nextId);
            clearFieldError(setLocalFieldErrors, 'saasPlanId');
            if (nextId === FREE_TRIAL_PLAN_VALUE) {
              setSkipPayment(true);
              return;
            }
            if (!skipPayment) {
              const plan = saasPlans.find((p) => String(p.id) === String(nextId));
              if (plan) setAmount(String(plan.price));
            }
          }}
        >
          <option value="">{t('modals.registerGym.selectPlan')}</option>
          <option value={FREE_TRIAL_PLAN_VALUE}>{t('modals.registerGym.freeTrialOption')}</option>
          {saasPlans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {formatMoney(p.price)} / {p.duration}mo
            </option>
          ))}
        </select>
        <FieldError message={fieldErrorMessage(fieldErrors, 'saasPlanId')} />
        {isFreeTrial ? (
          <div className="mt-4">
            <label className="form-label">
              {t('modals.registerGym.trialDays')}
              <RequiredMark />
            </label>
            <input
              type="number"
              min={1}
              max={366}
              inputMode="numeric"
              required={!isPage}
              className={fc('trialDays')}
              value={trialDays}
              placeholder={t('modals.registerGym.trialDaysPlaceholder')}
              onChange={(e) => {
                setTrialDays(e.target.value);
                clearFieldError(setLocalFieldErrors, 'trialDays');
              }}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'trialDays')} />
            <p className="mt-2 text-xs text-app-muted">{t('modals.registerGym.freeTrialHint')}</p>
          </div>
        ) : null}
      </div>
    </section>
  );

  const step3Fields = isFreeTrial ? (
    <section className="space-y-4">
      <div className="ui-alert-emerald">
        {t(forSales ? 'sales.trialStays' : 'modals.registerGym.freeTrialBanner', {
          days: trialDaysNum > 0 ? trialDaysNum : '—',
        })}
      </div>
    </section>
  ) : (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-sm font-semibold text-app-text-strong">{t('modals.registerGym.initialPayment')}</h3>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-app-text">
          <input
            type="checkbox"
            checked={skipPayment}
            onChange={(e) => {
              const next = e.target.checked;
              setSkipPayment(next);
              if (!next && saasPlanId && saasPlanId !== FREE_TRIAL_PLAN_VALUE) {
                const plan = saasPlans.find((p) => String(p.id) === String(saasPlanId));
                if (plan) setAmount(String(plan.price));
              }
            }}
            className="rounded border-app-border-subtle"
          />
          {t('modals.registerGym.skipPayment')}
        </label>
      </div>

      {!skipPayment ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="form-label">
                {t('modals.member.amount')}
                <RequiredMark />
              </label>
              <MoneyAmountInput
                required={!isPage}
                min="0.01"
                fieldErrors={fieldErrors}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  clearFieldError(setLocalFieldErrors, 'amount');
                }}
              />
              <FieldError message={fieldErrorMessage(fieldErrors, 'amount')} />
            </div>
            <div>
              <label className="form-label">
                {t('modals.member.method')}
                <RequiredMark />
              </label>
              <select
                className="ui-select mt-1 w-full app-field cursor-pointer"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                {PAYMENT_METHOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="form-label">
              {t('modals.member.paymentDate')}
              <RequiredMark />
            </label>
            <DateField
              required={!isPage}
              min={boundsForLicensePayment().min}
              max={boundsForLicensePayment().max}
              className={fc('paymentDate')}
              value={paymentDate}
              onChange={(v) => {
                setPaymentDate(v);
                clearFieldError(setLocalFieldErrors, 'paymentDate');
              }}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'paymentDate')} />
            <p className="mt-1.5 text-xs text-app-muted">{t('modals.registerGym.licenseStartHint')}</p>
          </div>
        </div>
      ) : (
        <div className="ui-alert-amber">
          {forSales ? (
            <span>{t('sales.unpaidStays')}</span>
          ) : (
            <span dangerouslySetInnerHTML={{ __html: t('modals.registerGym.unpaidBanner') }} />
          )}
        </div>
      )}
    </section>
  );

  const formFields = isPage ? (
    <>
      {registerStep === 1 ? step1Fields : null}
      {registerStep === 2 ? step2Fields : null}
      {registerStep === 3 ? step3Fields : null}
    </>
  ) : (
    <div className="space-y-6">
      {step1Fields}
      {step2Fields}
      {step3Fields}
    </div>
  );

  const formInner = isPage ? (
    <>
      {bannerError ? (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-500/10 dark:text-rose-300">
          {bannerError}
        </div>
      ) : null}
      <form onSubmit={handleSubmit} onChangeCapture={markTouched} className="space-y-6">
        {formFields}
        <div className={modalStepFooter}>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-center text-xs text-app-muted sm:text-left">
              {t('modals.registerGym.stepOf', { current: registerStep, total: 3 })}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              {registerStep > 1 ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setError('');
                    setRegisterStep((s) => s - 1);
                  }}
                  className="w-full sm:w-auto"
                >
                  {t('common.back')}
                </Button>
              ) : null}
              {registerStep < 3 ? (
                <Button
                  type="button"
                  disabled={isBusy || (registerStep === 2 && saasPlans.length === 0 && !isFreeTrial)}
                  onClick={goNext}
                  className="w-full sm:w-auto"
                >
                  {t('common.continue')}
                </Button>
              ) : (
                <Button
                  type="button"
                  loading={isBusy} disabled={saasPlans.length === 0}
                  onClick={(e) => void handleSubmit(e)}
                  className="w-full sm:w-auto"
                >
                  {isBusy ? t('common.processing') : t('modals.registerGym.save')}
                </Button>
              )}
            </div>
          </div>
        </div>
      </form>
    </>
  ) : (
    <form onSubmit={handleSubmit} onChangeCapture={markTouched} className="flex min-h-0 flex-1 flex-col">
      <div className={`${modalBody} space-y-4`}>
        {saasPlans.length === 0 ? (
          <div className="ui-alert-amber">{t('modals.registerGym.needSaasPlanFirst')}</div>
        ) : null}
        {bannerError ? <div className="ui-alert-rose">{bannerError}</div> : null}
        {formFields}
      </div>
      <div className={modalFooter}>
        <Button type="button" variant="secondary" onClick={onClose} className="w-full sm:w-auto">
          {t('common.cancel')}
        </Button>
        <Button
          type="submit"
          loading={isBusy}
          disabled={saasPlans.length === 0 && saasPlanId !== FREE_TRIAL_PLAN_VALUE}
          className="w-full sm:w-auto"
        >
          {isBusy ? t('common.processing') : t('modals.registerGym.save')}
        </Button>
      </div>
    </form>
  );

  if (isPage) {
    if (registerDone) {
      const termLabel =
        registerDone.startDate && registerDone.endDate
          ? `${formatDisplayDate(registerDone.startDate)} → ${formatDisplayDate(registerDone.endDate)}`
          : registerDone.startDate
            ? formatDisplayDate(registerDone.startDate)
            : '';
      const paymentLabel = registerDone.skipPayment
        ? t('status.unpaid')
        : [
            registerDone.amount != null ? formatMoney(registerDone.amount) : null,
            registerDone.method ? translatePaymentMethod(registerDone.method) : null,
          ]
            .filter(Boolean)
            .join(' · ');
      const signupCut =
        forSales && signupPercent != null && registerDone.amount != null
          ? Math.round((Number(registerDone.amount) * Number(signupPercent)) / 100 * 100) / 100
          : null;
      const successBody = registerDone.skipPayment
        ? t(forSales ? 'sales.successUnpaid' : 'modals.registerGym.successUnpaid')
        : forSales
          ? signupCut == null
            ? t('sales.successPaidNoRate')
            : t('sales.successPaidCut', { cut: formatMoney(signupCut) })
          : t('modals.registerGym.successPaid');

      return (
        <div className="mx-auto w-full max-w-xl enroll-success-in">
          <Card className="overflow-hidden p-6 sm:p-8">
            <div className="mx-auto flex max-w-sm flex-col items-center text-center">
              <div className="enroll-success-check mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-emerald-600/25 bg-emerald-500/10 dark:border-emerald-400/25">
                <Check className="h-12 w-12 text-emerald-600 dark:text-emerald-400" strokeWidth={2.5} />
              </div>
              <h2 className={`${modalTitle} text-xl sm:text-xl`}>{t('modals.registerGym.successTitle')}</h2>
              <p className="mt-2 text-base font-semibold text-app-text-strong">{registerDone.gymName}</p>
              <p className="mt-1 text-sm text-app-muted">{successBody}</p>
              <dl className="mt-5 w-full space-y-2 text-left text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-app-muted">{t('modals.registerGym.ownerName')}</dt>
                  <dd className="truncate font-medium text-app-text-strong">{registerDone.ownerName}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-app-muted">{t('modals.registerGym.username')}</dt>
                  <dd className="truncate font-medium text-app-text-strong">@{registerDone.username}</dd>
                </div>
                {registerDone.planName ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-app-muted">{t('modals.registerGym.saasPlan')}</dt>
                    <dd className="truncate font-medium text-app-text-strong">{registerDone.planName}</dd>
                  </div>
                ) : null}
                {termLabel ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-app-muted">{t('modals.gymEdit.licenseLabel')}</dt>
                    <dd className="font-medium text-app-text-strong">{termLabel}</dd>
                  </div>
                ) : null}
                {paymentLabel ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-app-muted">{t('modals.registerGym.initialPayment')}</dt>
                    <dd className="font-medium text-app-text-strong">{paymentLabel}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="mt-8 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
                <Button type="button" variant="secondary" onClick={onClose} className="w-full sm:w-auto">
                  {t(backLabelKey)}
                </Button>
                <Button type="button" onClick={startAnother} className="w-full sm:w-auto">
                  {t('modals.registerGym.registerAnother')}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      );
    }

    return (
      <div className="mx-auto w-full max-w-xl space-y-4 sm:space-y-5">
        <PageHeader
          title={t('modals.registerGym.title')}
          subtitle={t('modals.registerGym.subtitle')}
          actions={
            <Button type="button" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
              {t(backLabelKey)}
            </Button>
          }
        />
        <Card className="overflow-visible p-4 sm:p-6">
          <div className="mb-5">
            <EnrollStepProgress
              steps={registerSteps}
              current={registerStep}
              maxReached={registerMaxStep}
              onSelect={selectStep}
              label={t('modals.registerGym.enrollProgress')}
            />
          </div>
          {formInner}
        </Card>
      </div>
    );
  }

  return (
    <ResponsiveModal open={isOpen} onClose={onClose} size="3xl" zIndexClass="z-[60]">
      <div className={`${modalHeader} flex items-start justify-between gap-3`}>
        <div className="min-w-0 pr-2">
          <h2 className={modalTitle}>{t('modals.registerGym.title')}</h2>
          <p className="mt-1 text-xs text-app-muted">{t('modals.registerGym.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-lg p-2 text-app-muted hover:bg-app-surface hover:text-app-text"
          aria-label={t('aria.close')}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {formInner}
    </ResponsiveModal>
  );
}
