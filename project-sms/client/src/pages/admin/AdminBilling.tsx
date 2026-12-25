import PageTitle from '../../components/PageTitle';
import { SUPPORT } from '../../utils/support';
import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Alert, Box, Chip, CircularProgress, IconButton, LinearProgress, Paper, Snackbar, Stack, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import GroupIcon from '@mui/icons-material/Group';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import {
  downloadMyInvoicePdf, getBillingSummary, getMyInvoices,
  type BillingInvoice, type BillingSubscription,
} from '../../api/apiFunctions';

const money = (n: number, currency = 'INR') =>
  `${currency} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function StatBox({ label, value, icon, accent, hint }: { label: string; value: ReactNode; icon: ReactNode; accent: string; hint?: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, display: 'flex', alignItems: 'center', gap: 2, height: '100%' }}>
      <Box sx={{ width: 44, height: 44, borderRadius: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: `${accent}1a`, color: accent, flexShrink: 0 }}>
        {icon}
      </Box>
      <Stack spacing={0.25} minWidth={0}>
        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</Typography>
        <Typography variant="h6" fontWeight={800} noWrap>{value}</Typography>
        {hint && <Typography variant="caption" color="text.secondary" noWrap>{hint}</Typography>}
      </Stack>
    </Paper>
  );
}

const STATE_COLOR: Record<BillingSubscription['state'], string> = {
  active: '#2e7d32', expiring_soon: '#c77700', expired: '#c62828', replaced: '#9e9e9e', cancelled: '#9e9e9e',
};
const STATE_LABEL: Record<BillingSubscription['state'], string> = {
  active: 'Active', expiring_soon: 'Expiring soon', expired: 'Expired', replaced: 'Replaced', cancelled: 'Cancelled',
};

const INVOICE_STATUS_COLOR: Record<string, 'default' | 'warning' | 'success' | 'error'> = {
  draft: 'default', issued: 'warning', paid: 'success', void: 'error',
};
const INVOICE_STATUS_LABEL: Record<string, string> = { draft: 'Draft', issued: 'Unpaid', paid: 'Paid', void: 'Void' };

export default function AdminBilling() {
  const summaryQuery = useQuery({ queryKey: ['billing-summary'], queryFn: getBillingSummary });
  const invoicesQuery = useQuery({ queryKey: ['billing-invoices'], queryFn: getMyInvoices });
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState('');

  const summary = summaryQuery.data?.success ? summaryQuery.data.data : null;
  const invoices: BillingInvoice[] = invoicesQuery.data?.success ? invoicesQuery.data.data || [] : [];

  const summaryError = !summaryQuery.isLoading && (!summaryQuery.data?.success ? summaryQuery.data?.message : null);

  const handleDownload = async (inv: BillingInvoice) => {
    setDownloadingId(inv.id);
    const result = await downloadMyInvoicePdf(inv.id, inv.invoiceNumber);
    setDownloadingId(null);
    if (!result.success) setDownloadError(`Could not download ${inv.invoiceNumber}. Please try again.`);
  };

  if (summaryQuery.isLoading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>;
  }

  if (summaryError) {
    return (
      <Box>
        <Alert severity={summaryQuery.data?.status === 403 ? 'info' : 'error'}>
          {summaryQuery.data?.status === 403
            ? 'Billing details are only visible to the institute superadmin.'
            : summaryError}
        </Alert>
      </Box>
    );
  }

  if (!summary) return null;

  const current = summary.currentSubscription;
  const plan = summary.plan;
  const usage = plan?.maxStudents ? Math.min(100, Math.round((plan.activeStudents / plan.maxStudents) * 100)) : null;
  const usageColor = usage === null ? '#2f6fed' : usage >= 100 ? '#c62828' : usage >= 90 ? '#c77700' : '#2f6fed';
  const date = (value: string | null | undefined) =>
    value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  return (
    <Box>
      <Stack spacing={0.5} sx={{ mb: 3 }}>
        <PageTitle title="Billing & Plan" subtitle="Your subscription, invoices, and monthly usage" />
      </Stack>

      <Stack spacing={3}>
        {plan?.state === 'read_only' && (
          <Alert severity="error">
            Your {plan.isTrial ? 'free trial' : 'plan'} ended on {date(plan.endDate)}. The account is view only: nothing can be changed until you {plan.isTrial ? 'pick a plan' : 'renew'}, and nothing has been deleted.
            If {plan.isTrial ? 'no plan is picked' : "it isn't renewed"}, it closes for everyone on {date(plan.blockedFrom)}. To {plan.isTrial ? 'pick a plan' : 'renew'}, write to {SUPPORT.email} or call {SUPPORT.phone}.
          </Alert>
        )}
        {plan?.state === 'grace' && (
          <Alert severity="warning">
            Your plan ended on {date(plan.endDate)}. Everything still works until {date(plan.readOnlyFrom)}, then admins can only view data until you renew.
            To renew, write to {SUPPORT.email} or call {SUPPORT.phone}.
          </Alert>
        )}
        {plan?.isTrial && (plan.state === 'active' || plan.state === 'expiring_soon') && (
          <Alert severity="info">
            You are on the free trial until {date(plan.endDate)}, with every feature open for up to {plan.maxStudents} students.
            To pick a plan, write to {SUPPORT.email} or call {SUPPORT.phone}.
          </Alert>
        )}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 2 }}>
          <StatBox
            label="Active students"
            value={plan?.maxStudents ? `${plan.activeStudents} of ${plan.maxStudents}` : `${plan?.activeStudents ?? 0}`}
            icon={<GroupIcon />} accent={usageColor}
            hint={plan?.maxStudents ? `${Math.max(0, plan.maxStudents - plan.activeStudents)} places left` : 'No limit'}
          />
          <StatBox
            label="Days remaining"
            value={current ? current.daysRemaining : '—'}
            icon={<CalendarMonthIcon />}
            accent={current ? STATE_COLOR[current.state] : '#9e9e9e'}
            hint={current ? STATE_LABEL[current.state] : undefined}
          />
          <StatBox label="Invoiced (all time)" value={money(summary.invoiceSummary.totalInvoiced)} icon={<ReceiptLongIcon />} accent="#7b1fa2" />
          <StatBox
            label="Outstanding"
            value={money(summary.invoiceSummary.outstanding)}
            icon={<AccountBalanceWalletIcon />}
            accent={summary.invoiceSummary.outstanding > 0 ? '#c62828' : '#2e7d32'}
            hint={summary.invoiceSummary.overdueCount > 0 ? `${summary.invoiceSummary.overdueCount} overdue` : undefined}
          />
        </Box>

        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Typography variant="overline" color="text.secondary">Current plan</Typography>
          {current ? (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography variant="h6" fontWeight={800}>{current.planName}</Typography>
                {current.isTrial && <Chip size="small" color="info" label="Free trial" />}
              </Stack>
              {current.planDescription && (
                <Typography variant="body2" color="text.secondary">{current.planDescription}</Typography>
              )}
              {usage !== null && plan && (
                <Stack spacing={0.75}>
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                    <Typography variant="body2" fontWeight={700}>Students used</Typography>
                    <Typography variant="caption" color="text.secondary">{plan.activeStudents} of {plan.maxStudents} active students</Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={usage}
                    sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover', '& .MuiLinearProgress-bar': { bgcolor: usageColor, borderRadius: 4 } }}
                  />
                  {usage >= 90 && (
                    <Typography variant="caption" sx={{ color: usageColor }}>
                      {usage >= 100 ? 'Limit reached: new students cannot be added.' : 'Almost full.'} Deactivate students who have left, or write to {SUPPORT.email} to move up a plan.
                    </Typography>
                  )}
                </Stack>
              )}
              <Stack spacing={1}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="body2" fontWeight={700} sx={{ color: STATE_COLOR[current.state] }}>
                    {STATE_LABEL[current.state]}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {current.state === 'expired' ? 'Ended' : `${current.daysRemaining} of ${current.totalDays} days left`}
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={current.progressPercent}
                  sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover', '& .MuiLinearProgress-bar': { bgcolor: STATE_COLOR[current.state], borderRadius: 4 } }}
                />
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">{new Date(current.startDate).toLocaleDateString()}</Typography>
                  <Typography variant="caption" color="text.secondary">{new Date(current.endDate).toLocaleDateString()}</Typography>
                </Stack>
              </Stack>
              {!current.isTrial && (
                <Typography variant="body2" color="text.secondary">
                  Plan price: {money(current.pricing.total, current.pricing.currency)}
                </Typography>
              )}
            </Stack>
          ) : (
            <Typography color="text.secondary" sx={{ mt: 1 }}>No active plan. Contact Canopux at {SUPPORT.email} or {SUPPORT.phone} to get set up.</Typography>
          )}
        </Paper>

        <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ px: 3, pt: 2.5, pb: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>Invoices</Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { bgcolor: 'action.hover', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', color: 'text.secondary' } }}>
                  <TableCell>Number</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Issue date</TableCell>
                  <TableCell>Due date</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Download</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoicesQuery.isLoading ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><CircularProgress size={22} /></TableCell></TableRow>
                ) : invoices.length === 0 ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No invoices yet.</Typography></TableCell></TableRow>
                ) : (
                  invoices.map((inv) => (
                    <TableRow key={inv.id} hover>
                      <TableCell sx={{ fontFamily: 'monospace' }}>{inv.invoiceNumber}</TableCell>
                      <TableCell>
                        <Chip size="small" label={INVOICE_STATUS_LABEL[inv.status] || inv.status} color={INVOICE_STATUS_COLOR[inv.status] || 'default'} variant={inv.status === 'draft' ? 'outlined' : 'filled'} />
                      </TableCell>
                      <TableCell>{new Date(inv.issueDate).toLocaleDateString()}</TableCell>
                      <TableCell>{inv.dueDate ? new Date(inv.dueDate).toLocaleDateString() : '—'}</TableCell>
                      <TableCell align="right">{money(inv.total, inv.currency)}</TableCell>
                      <TableCell align="right">
                        {downloadingId === inv.id ? (
                          <CircularProgress size={18} />
                        ) : (
                          <Tooltip title="Download PDF">
                            <IconButton size="small" onClick={() => handleDownload(inv)}>
                              <DownloadIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
          <Box sx={{ px: 3, pt: 2.5, pb: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>Monthly summary</Typography>
            <Typography variant="body2" color="text.secondary">Plans active and amounts invoiced, most recent first</Typography>
          </Box>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ '& th': { bgcolor: 'action.hover', fontWeight: 700, fontSize: 12, textTransform: 'uppercase', color: 'text.secondary' } }}>
                  <TableCell>Month</TableCell>
                  <TableCell>Plan(s)</TableCell>
                  <TableCell align="right">Invoiced</TableCell>
                  <TableCell align="right">Paid</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {summary.monthly.map((row) => (
                  <TableRow key={row.month} hover selected={row.isCurrent}>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography fontWeight={row.isCurrent ? 700 : 400}>{row.label}</Typography>
                        {row.isCurrent && <Chip size="small" label="Current" color="primary" variant="outlined" />}
                      </Stack>
                    </TableCell>
                    <TableCell>{row.plans.length ? row.plans.join(', ') : '—'}</TableCell>
                    <TableCell align="right">{row.invoiced > 0 ? money(row.invoiced) : '—'}</TableCell>
                    <TableCell align="right">{row.paid > 0 ? money(row.paid) : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Stack>
      <Snackbar open={!!downloadError} autoHideDuration={5000} onClose={() => setDownloadError('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="error" variant="filled" onClose={() => setDownloadError('')}>{downloadError}</Alert>
      </Snackbar>
    </Box>
  );
}
