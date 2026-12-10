import { useEffect, useState } from 'react';
import RegisterGym from '../admin/RegisterGym';
import { useAuth } from '../../context/AuthContext';
import { enrollSalesGym, getSalesPlans, getSalesSummary } from '../../services/salesService';
import { parseApiResponse } from '../../utils/api';

const SALES_REGISTER_DRAFT_KEY = 'vibe.draft.sales-register-gym';

export default function SalesRegisterGym() {
  const { apiFetch } = useAuth();
  const [signupPercent, setSignupPercent] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getSalesSummary(apiFetch);
        const data = await parseApiResponse(res);
        if (!cancelled && res.ok) setSignupPercent(data.commissionPercent ?? null);
      } catch {
        // The success line falls back when the percent is still unset.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiFetch]);

  return (
    <RegisterGym
      enrollRequest={enrollSalesGym}
      loadPlansRequest={getSalesPlans}
      backTo="/sales"
      backLabelKey="sales.backToSales"
      forSales
      signupPercent={signupPercent}
      draftKey={SALES_REGISTER_DRAFT_KEY}
    />
  );
}
