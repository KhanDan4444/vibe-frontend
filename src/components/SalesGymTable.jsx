import { useTranslation } from 'react-i18next';
import { formatMoney } from '../utils/formatMoney';
import { formatDisplayDate } from '../utils/date';

export default function SalesGymTable({ gyms }) {
  const { t } = useTranslation();

  return (
    <div className="overflow-x-auto">
      <table className="admin-data-table min-w-[720px]">
        <thead>
          <tr>
            <th>{t('table.gym')}</th>
            <th>{t('sales.city')}</th>
            <th>{t('table.saasPlan')}</th>
            <th>{t('table.status')}</th>
            <th>{t('sales.registered')}</th>
            <th className="text-right">{t('sales.revenue')}</th>
          </tr>
        </thead>
        <tbody>
          {gyms.map((gym) => (
            <tr key={gym.id}>
              <td className="font-medium text-app-text-strong">{gym.name}</td>
              <td>{gym.city || '—'}</td>
              <td>{gym.plan_name || '—'}</td>
              <td className="capitalize">{gym.subscription_status || '—'}</td>
              <td>{formatDisplayDate(gym.created_at)}</td>
              <td className="text-right tabular-nums">{formatMoney(Number(gym.revenue || 0))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
