import { useTranslation } from 'react-i18next';
import Badge from './ui/Badge';

export default function PayoutStatus({ status, label, onToggle, disabled }) {
  const { t } = useTranslation();
  if (status !== 'paid' && status !== 'pending') return null;
  const paid = status === 'paid';
  const badge = (
    <Badge variant={paid ? 'active' : 'unpaid'} showDot>
      {label ? `${label} · ${t(paid ? 'sales.payoutPaid' : 'sales.payoutPending')}` : t(paid ? 'sales.payoutPaid' : 'sales.payoutPending')}
    </Badge>
  );
  if (!onToggle) return badge;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      title={t(paid ? 'sales.payoutMarkPending' : 'sales.payoutMarkPaid')}
      className="rounded-full disabled:opacity-50"
    >
      {badge}
    </button>
  );
}
