import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ResponsiveModal from './ResponsiveModal';
import Button from './ui/Button';
import RequiredMark from './ui/RequiredMark';
import EthiopianPhoneField from './EthiopianPhoneField';
import FieldError from './FieldError';
import { modalBody, modalHeader, modalFooter } from '../utils/modalLayout';
import { modalTitle } from '../utils/surfaceClasses';
import {
  FORM_INPUT_CLASS,
  MIN_PASSWORD_LENGTH,
  fieldErrorMessage,
  inputClass,
  isValidEthiopianPhone,
} from '../utils/validation';

export default function SalesEditAccountModal({ open, sales, onClose, onSubmit, saving = false, error = '' }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open || !sales) return;
    setName(sales.name || '');
    setPhone(sales.phone || '');
    setUsername(sales.username || '');
    setPassword('');
    setConfirmPassword('');
    setFieldErrors({});
  }, [open, sales]);

  const submit = (event) => {
    event.preventDefault();
    const next = {};
    if (!name.trim()) next.name = t('sales.fieldRequired');
    if (!isValidEthiopianPhone(phone)) next.phone = t('validation.phoneInvalid');
    if (username.trim().length < 3) next.username = t('sales.usernameMin');
    if (password && password.length < MIN_PASSWORD_LENGTH) next.password = t('account.passwordMin8');
    if (password && password !== confirmPassword) next.confirmPassword = t('account.passwordMismatch');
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
    <ResponsiveModal open={open} onClose={onClose} size="md" zIndexClass="z-[110]">
      <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
        <div className={modalHeader}>
          <h2 className={modalTitle}>{t('sales.editAccount')}</h2>
          <p className="mt-1 text-sm text-app-muted">{t('sales.accountHelp')}</p>
        </div>
        <div className={`${modalBody} space-y-3`}>
          <div>
            <label htmlFor="sales-edit-name" className="form-label">
              {t('sales.name')}
              <RequiredMark />
            </label>
            <input
              id="sales-edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'name')}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'name')} />
          </div>
          <div>
            <label htmlFor="sales-edit-phone" className="form-label">
              {t('sales.phone')}
              <RequiredMark />
            </label>
            <EthiopianPhoneField
              id="sales-edit-phone"
              value={phone}
              onChange={setPhone}
              error={Boolean(fieldErrors.phone)}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'phone')} />
          </div>
          <div>
            <label htmlFor="sales-edit-username" className="form-label">
              {t('sales.username')}
              <RequiredMark />
            </label>
            <input
              id="sales-edit-username"
              value={username}
              autoComplete="off"
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'username')}
            />
            <FieldError message={fieldErrorMessage(fieldErrors, 'username')} />
          </div>
          <div>
            <label htmlFor="sales-edit-password" className="form-label">
              {t('sales.newPassword')}
            </label>
            <input
              id="sales-edit-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass(FORM_INPUT_CLASS, fieldErrors, 'password')}
            />
            <p className="mt-1 text-xs text-app-muted">{t('sales.passwordOptional')}</p>
            <FieldError message={fieldErrorMessage(fieldErrors, 'password')} />
          </div>
          <div>
            <label htmlFor="sales-edit-confirm" className="form-label">
              {t('sales.confirmPassword')}
            </label>
            <input
              id="sales-edit-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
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
            {saving ? t('sales.saving') : t('common.save')}
          </Button>
        </div>
      </form>
    </ResponsiveModal>
  );
}
