import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Alert, AlertTitle, Button } from '@mui/material';
import { getPlanStatus, type PlanStatus } from '../../api/apiFunctions';

const date = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`;

type Banner = { key: string; severity: 'info' | 'warning' | 'error'; title: string; text: string; canHide: boolean };

const bannerFor = (plan: PlanStatus): Banner | null => {
  const what = plan.isTrial ? 'free trial' : 'plan';
  const contact = `To ${plan.isTrial ? 'pick a plan' : 'renew'}, write to ${plan.support.email} or call ${plan.support.phone}.`;
  const until = plan.isTrial ? 'you pick a plan' : 'you renew';
  switch (plan.state) {
    case 'read_only':
      return {
        key: 'read_only', severity: 'error', canHide: false,
        title: `View only: your ${what} has ended`,
        text: `Your ${what} ended on ${date(plan.endDate)}. You can still view everything, but nothing can be changed until ${until}. Nothing has been deleted. If ${plan.isTrial ? 'no plan is picked' : "it isn't renewed"}, the account closes for everyone, students included, on ${date(plan.blockedFrom)}. ${contact}`,
      };
    case 'grace':
      return {
        key: 'grace', severity: 'warning', canHide: false,
        title: `Your ${what} has ended`,
        text: `Your ${what} ended on ${date(plan.endDate)}. Everything still works for ${days(plan.daysLeft)}. From ${date(plan.readOnlyFrom)} admins can only view data until you renew. ${contact}`,
      };
    case 'expiring_soon':
      return {
        key: `ending-${plan.endDate}`, severity: 'warning', canHide: true,
        title: `Your ${what} ends in ${days(plan.daysLeft)}`,
        text: `It ends on ${date(plan.endDate)}.${plan.isTrial ? ' After that, admins can only view data until you pick a plan.' : ''} ${contact}`,
      };
    default:
      break;
  }
  if (plan.maxStudents && plan.activeStudents >= plan.maxStudents * 0.9) {
    const full = plan.activeStudents >= plan.maxStudents;
    return {
      key: `students-${plan.maxStudents}-${full}`, severity: full ? 'error' : 'warning', canHide: !full,
      title: full ? 'Student limit reached' : 'Close to your student limit',
      text: `${plan.activeStudents} of ${plan.maxStudents} students are active on your ${plan.planName || 'plan'}. ${full ? 'New students cannot be added. ' : ''}Deactivate students who have left, or move up a plan: write to ${plan.support.email} or call ${plan.support.phone}.`,
    };
  }
  if (plan.isTrial && plan.state === 'active') {
    return {
      key: `trial-${plan.endDate}`, severity: 'info', canHide: true,
      title: `Free trial: ${days(plan.daysLeft)} left`,
      text: `Every feature is open until ${date(plan.endDate)}, for up to ${plan.maxStudents} students.`,
    };
  }
  return null;
};

const HIDDEN_KEY = 'hiddenPlanBanner';

export default function PlanBanner() {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(() => window.sessionStorage.getItem(HIDDEN_KEY) || '');
  const { data: plan } = useQuery({
    queryKey: ['plan-status'],
    queryFn: getPlanStatus,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const banner = plan ? bannerFor(plan) : null;
  if (!plan || !banner || (banner.canHide && hidden === banner.key)) return null;

  const hide = () => {
    window.sessionStorage.setItem(HIDDEN_KEY, banner.key);
    setHidden(banner.key);
  };

  return (
    <Alert
      severity={banner.severity}
      onClose={banner.canHide ? hide : undefined}
      action={plan.canSeeBilling && !banner.canHide ? (
        <Button color="inherit" size="small" onClick={() => navigate('/admin/billing')}>See plan</Button>
      ) : undefined}
      sx={{ mb: 2, borderRadius: 2, alignItems: 'flex-start' }}
    >
      <AlertTitle sx={{ fontWeight: 700 }}>{banner.title}</AlertTitle>
      {banner.text}
    </Alert>
  );
}
