import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ResponsiveModal from './ResponsiveModal';
import Button from './ui/Button';
import RequiredMark from './ui/RequiredMark';
import EthiopianPhoneField from './EthiopianPhoneField';
import FieldError from './FieldError';
import PasswordRule from './auth/PasswordRule';
import { modalBody, modalHeader, modalFooter } from '../utils/modalLayout';
import { modalTitle } from '../utils/surfaceClasses';
import {
  FORM_INPUT_CLASS,
  MIN_PASSWORD_LENGTH,
  fieldErrorMessage,
  inputClass,
  isValidEthiopianPhone,
} from '../utils/validation';

export default function SalesAccountModal({ isOpen, onClose, onSubmit, saving = false, error = '' }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const lengthOk = password.length >= MIN_PASSWORD_LENGTH;
  const matchOk = Boolean(password) && password === confirmPassword;

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!name.trim()) next.name = t('sales.fieldRequired');
    if (!isValidEthiopianPhone(phone)) next.phone = t('validation.phoneInvalid');
    if (username.trim().length < 3) next.username = t('sales.usernameMin');
    if (!lengthOk) next.password = t('account.passwordMin8');
    if (!matchOk) next.confirmPassword = t('account.passwordMismatch');
    setFieldErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      name: name.trim(),
      phone,
      username: username.trim().toLowerCase(),
      password,
    });
  };

  return (
    <ResponsiveModal open={isOpen} onClose={onClose} size="md" zIndexClass="z-[110]">
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className={modalHeader}>
          <h2 className={modalTitle}>{t('sales.addTitle')}</h2>
        </div>
        <div className={`${modalBody} space-y-3`}>
          <div>
            <label htmlFor="sales-name" className="form-label">
              {t('sales.name')}
              <RequiredMark />
            </label>
            <input
              id="sales-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'name')}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'name')} />
          </div>
          <div>
            <label htmlFor="sales-phone" className="form-label">
              {t('sales.phone')}
              <RequiredMark />
            </label>
            <EthiopianPhoneField
              id="sales-phone"
              value={phone}
              onChange={setPhone}
              required
              error={Boolean(fieldErrors.phone)}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'phone')} />
          </div>
          <div>
            <label htmlFor="sales-username" className="form-label">
              {t('sales.username')}
              <RequiredMark />
            </label>
            <input
              id="sales-username"
              value={username}
              autoComplete="off"
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'username')}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'username')} />
          </div>
          <div>
            <label htmlFor="sales-password" className="form-label">
              {t('auth.password')}
              <RequiredMark />
            </label>
            <input
              id="sales-password"
              type="password"
              value={password}
              autoComplete="new-password"
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'password')}
            />
            <PasswordRule ok={lengthOk} label={t('account.passwordMin8')} />
            <FieldError message={fieldErrorMessage(fieldErrors, 'password')} />
          </div>
          <div>
            <label htmlFor="sales-confirm" className="form-label">
              {t('sales.confirmPassword')}
              <RequiredMark />
            </label>
            <input
              id="sales-confirm"
              type="password"
              value={confirmPassword}
              autoComplete="new-password"
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'confirmPassword')}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'confirmPassword')} />
          </div>
          {error ? <p className="text-sm text-[color:var(--color-status-expired)]">{error}</p> : null}
        </div>
        <div className={modalFooter}>
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? t('sales.saving') : t('sales.addTitle')}
          </Button>
        </div>
      </form>
    </ResponsiveModal>
  );
}
