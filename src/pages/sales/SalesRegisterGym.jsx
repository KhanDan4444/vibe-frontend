import RegisterGym from '../admin/RegisterGym';
import { enrollSalesGym, getSalesPlans } from '../../services/salesService';

export default function SalesRegisterGym() {
  return (
    <RegisterGym
      enrollRequest={enrollSalesGym}
      loadPlansRequest={getSalesPlans}
      backTo="/sales"
      backLabelKey="sales.backToSales"
    />
  );
}
