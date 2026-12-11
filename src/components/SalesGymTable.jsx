import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatMoney } from '../utils/formatMoney';
import { formatDisplayDate } from '../utils/date';
import SearchField from './SearchField';
import { FilterChip, FilterChipBar } from './FilterChip';
import PayoutStatus from './PayoutStatus';

function statusLabel(gym, t) {
  if (gym.license_bucket === 'trial') return t('filters.onTrial');
  if (gym.license_bucket === 'due_soon') return t('filters.dueSoon');
  if (gym.license_bucket === 'active') return t('filters.active');
  if (gym.subscription_status === 'suspended') return t('status.suspended');
  return t('status.expired');
}

export default function SalesGymTable({ gyms, onPayout, savingPayout, onOpen }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [bucket, setBucket] = useState('all');
  const [pickedBucket, setPickedBucket] = useState(false);

  const counts = useMemo(() => {
    const next = { trial: 0, active: 0, dueSoon: 0, expired: 0 };
    for (const gym of gyms) {
      if (gym.license_bucket === 'trial') next.trial += 1;
      else if (gym.license_bucket === 'due_soon') next.dueSoon += 1;
      else if (gym.license_bucket === 'active') next.active += 1;
      else next.expired += 1;
    }
    return next;
  }, [gyms]);

  useEffect(() => {
    if (pickedBucket || counts.dueSoon === 0) return;
    setBucket('due_soon');
    setPickedBucket(true);
  }, [counts.dueSoon, pickedBucket]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return gyms.filter((gym) => {
      if (bucket === 'trial' && gym.license_bucket !== 'trial') return false;
      if (bucket === 'active' && gym.license_bucket !== 'active') return false;
      if (bucket === 'due_soon' && gym.license_bucket !== 'due_soon') return false;
      if (bucket === 'expired' && gym.license_bucket !== 'expired') return false;
      if (!needle) return true;
      const haystack = `${gym.name || ''} ${gym.city || ''} ${gym.owner_name || ''}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [gyms, query, bucket]);

  return (
    <div>
      <div className="space-y-3 border-b border-app-border-subtle p-4">
        <FilterChipBar className="mb-0">
          <FilterChip
            variant="all"
            label={t('filters.all')}
            count={gyms.length}
            active={bucket === 'all'}
            onClick={() => setBucket('all')}
          />
          <FilterChip
            variant="on_trial"
            label={t('filters.onTrial')}
            count={counts.trial}
            active={bucket === 'trial'}
            onClick={() => setBucket('trial')}
          />
          <FilterChip
            variant="active"
            label={t('filters.active')}
            count={counts.active}
            active={bucket === 'active'}
            onClick={() => setBucket('active')}
          />
          <FilterChip
            variant="due_soon"
            label={t('sales.dueSoonDays')}
            count={counts.dueSoon}
            active={bucket === 'due_soon'}
            onClick={() => setBucket('due_soon')}
          />
          <FilterChip
            variant="expired"
            label={t('filters.expired')}
            count={counts.expired}
            active={bucket === 'expired'}
            onClick={() => setBucket('expired')}
          />
        </FilterChipBar>
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t('sales.searchPlaceholder')}
        />
      </div>
      {visible.length === 0 ? (
        <p className="p-6 text-sm text-app-muted">
          {query.trim() ? t('sales.noMatch') : t('sales.noGroup')}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-data-table min-w-[1180px]">
            <thead>
              <tr>
                <th>{t('table.gym')}</th>
                <th>{t('sales.phone')}</th>
                <th>{t('sales.city')}</th>
                <th>{t('table.saasPlan')}</th>
                <th>{t('table.status')}</th>
                <th>{t('sales.licenseEnds')}</th>
                <th>{t('sales.registered')}</th>
                <th className="text-right">{t('sales.paidToNiku')}</th>
                <th className="text-right">{t('sales.firstPayment')}</th>
                <th className="text-right">{t('sales.monthly')}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((gym) => (
                <tr
                  key={gym.id}
                  className={onOpen ? 'cursor-pointer' : undefined}
                  onClick={onOpen ? () => onOpen(gym) : undefined}
                >
                  <td>
                    <div className="font-medium text-app-text-strong">{gym.name}</div>
                    {gym.owner_name ? (
                      <div className="text-xs text-app-muted">{gym.owner_name}</div>
                    ) : null}
                  </td>
                  <td onClick={(event) => event.stopPropagation()}>
                    {gym.phone ? (
                      <a href={`tel:${gym.phone}`} className="text-app-text hover:underline">
                        {gym.phone}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>{gym.city || '—'}</td>
                  <td>{gym.plan_name || '—'}</td>
                  <td>{statusLabel(gym, t)}</td>
                  <td>{formatDisplayDate(gym.end_date)}</td>
                  <td>{formatDisplayDate(gym.created_at)}</td>
                  <td className="text-right tabular-nums">{formatMoney(Number(gym.first_payment || 0))}</td>
                  <td className="text-right">
                    <div className="tabular-nums">{formatMoney(Number(gym.first_commission || 0))}</div>
                    {gym.first_payout_status ? (
                      <div className="mt-1 flex justify-end" onClick={(event) => event.stopPropagation()}>
                        <PayoutStatus
                          status={gym.first_payout_status}
                          disabled={savingPayout === `${gym.id}:signup`}
                          onToggle={onPayout ? () => onPayout(gym, 'signup') : undefined}
                        />
                      </div>
                    ) : null}
                  </td>
                  <td className="text-right">
                    <div className="tabular-nums">{formatMoney(Number(gym.monthly_commission || 0))}</div>
                    {gym.later_payout_status ? (
                      <div className="mt-1 flex justify-end" onClick={(event) => event.stopPropagation()}>
                        <PayoutStatus
                          status={gym.later_payout_status}
                          disabled={savingPayout === `${gym.id}:renewal`}
                          onToggle={onPayout ? () => onPayout(gym, 'renewal') : undefined}
                        />
                      </div>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
