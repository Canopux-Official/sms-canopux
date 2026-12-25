import { useEffect, useState, type FormEvent } from 'react';
import {
  Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  FormControlLabel, MenuItem, Stack, Switch, TextField, Typography, Box,
} from '@mui/material';
import { assignPlanToOrganization, getPlans, type AssignPlanResult, type PlanSummary } from '../api/platformApiFunctions';

interface AssignPlanDialogProps {
  open: boolean;
  organizationId: string;
  organizationName: string;
  hasActiveSubscription: boolean;
  currentPlanName?: string;
  activeStudents?: number;
  onClose: () => void;
  onAssigned: (result: AssignPlanResult) => void;
}

export default function AssignPlanDialog({ open, organizationId, organizationName, hasActiveSubscription, currentPlanName, activeStudents = 0, onClose, onAssigned }: AssignPlanDialogProps) {
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [planId, setPlanId] = useState('');

  const [taxPercent, setTaxPercent] = useState(0);
  const [notes, setNotes] = useState('');
  const [carryOver, setCarryOver] = useState(false);
  const [createInvoice, setCreateInvoice] = useState(true);
  const [custom, setCustom] = useState(false);
  const [customStudents, setCustomStudents] = useState('');
  const [customPrice, setCustomPrice] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resetting form state on dialog open
    setError(null);
    setSaving(false);
    setTaxPercent(0);
    setNotes('');
    setCarryOver(false);
    setCreateInvoice(true);
    setCustom(false);
    setCustomStudents('');
    setCustomPrice('');

    (async () => {
      setPlansLoading(true);
      const result = await getPlans();
      if (result.success && result.data) {
        setPlans(result.data);
        if (result.data.length > 0) setPlanId(result.data[0].id);
      }
      setPlansLoading(false);
    })();
  }, [open]);

  const selectedPlan = plans.find((p) => p.id === planId);
  const monthlyBilled = (selectedPlan?.monthlyMaintenance ?? 0) > 0;
  const listPrice = monthlyBilled ? selectedPlan?.monthlyMaintenance ?? 0 : selectedPlan?.oneTimePrice ?? 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!planId) return setError('Select a plan');
    const students = Number(customStudents);
    const price = Number(customPrice);
    if (custom) {
      if (!Number.isInteger(students) || students < 1) return setError('Enter the student limit for this deal');
      if (!(price >= listPrice)) return setError(`The price can't be lower than ${selectedPlan?.currency} ${listPrice}`);
    }

    setSaving(true);
    const result = await assignPlanToOrganization(organizationId, {
      planId,
      ...(custom ? { maxStudents: students, ...(monthlyBilled ? { monthlyMaintenance: price } : { oneTimePrice: price }) } : {}),
      taxPercent: taxPercent || undefined,
      notes: notes.trim() || undefined,
      carryOverRemainingDays: carryOver,
      createInvoice,
    });
    setSaving(false);

    if (result.success && result.data) {
      onAssigned(result.data);
    } else {
      setError(result.message || 'Failed to assign plan');
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Assign a plan to {organizationName}</DialogTitle>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogContent>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}
            {hasActiveSubscription && (
              <Alert severity="warning" variant="outlined">
                This institute is currently on <b>{currentPlanName || 'a plan'}</b>. Assigning a new plan replaces it from today
                (or the start date you choose below):
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  <li>Charges the old plan already billed stay as they are — paid, or still owed.</li>
                  <li>The old plan's later, unpaid months are cancelled.</li>
                  <li>Anything already paid in advance for those months moves onto the new plan.</li>
                  <li>The new plan bills its own one-time fee and months from the start date, exactly as defined in the plan.</li>
                </ul>
              </Alert>
            )}

            <TextField
              select label="Plan" value={planId} fullWidth required disabled={plansLoading}
              onChange={(e) => setPlanId(e.target.value)}
            >
              {plans.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  {p.name} — {p.maxStudents === null ? 'unlimited' : `up to ${p.maxStudents}`} students, {p.durationDays}d, {p.currency} {p.oneTimePrice} one-time + {p.monthlyMaintenance}/mo
                </MenuItem>
              ))}
            </TextField>

            {selectedPlan?.maxStudents != null && activeStudents > selectedPlan.maxStudents && (
              <Alert severity="warning">
                {organizationName} has {activeStudents} active students, more than the {selectedPlan.maxStudents} this plan allows.
                Nobody is removed, but they cannot add students until they deactivate {activeStudents - selectedPlan.maxStudents} or move up a plan.
              </Alert>
            )}

            {hasActiveSubscription && (
              <FormControlLabel
                control={<Switch checked={carryOver} onChange={(e) => setCarryOver(e.target.checked)} />}
                label="Add remaining days from the current plan on top of this one"
              />
            )}

            <FormControlLabel
              control={<Switch checked={custom} onChange={(e) => setCustom(e.target.checked)} />}
              label="Custom deal (more students than the plan allows)"
            />
            {custom && (
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Student limit" type="number" fullWidth value={customStudents}
                  onChange={(e) => setCustomStudents(e.target.value)} slotProps={{ htmlInput: { min: 1 } }}
                />
                <TextField
                  label={monthlyBilled ? 'Price per month' : 'Price for the plan'} type="number" fullWidth value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)} slotProps={{ htmlInput: { min: listPrice } }}
                  helperText={`At least ${selectedPlan?.currency ?? ''} ${listPrice}, including GST`}
                />
              </Stack>
            )}

            {(selectedPlan?.setupFee ?? 0) > 0 && (
              <Alert severity="info" variant="outlined">
                If this is {organizationName}'s first paid plan, a one-time setup fee of {selectedPlan?.currency} {selectedPlan?.setupFee} is added as its own invoice.
              </Alert>
            )}

            <TextField
              label="GST %" type="number" fullWidth value={taxPercent}
              onChange={(e) => setTaxPercent(Number(e.target.value))} slotProps={{ htmlInput: { min: 0, max: 100 } }}
              helperText="Prices already include GST, so this only shows the GST part on the invoice. Set 18 once Canopux is GST registered."
            />

            <TextField label="Internal notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} fullWidth multiline minRows={2} />

            <FormControlLabel
              control={<Switch checked={createInvoice} onChange={(e) => setCreateInvoice(e.target.checked)} />}
              label="Create the billing schedule (invoices) for this purchase"
            />
            <Typography variant="caption" color="text.secondary">
              One invoice for the one-time fee (due on the start date) plus one per month, billed in advance. They appear in the ledger, where you record each payment; any invoice can still be edited.</Typography>
          </Stack>
        </DialogContent>
        <DialogActions
          sx={{
            px: 3, pb: 2.5, pt: 2,
            position: 'sticky', bottom: 0, bgcolor: 'background.paper',
            borderTop: '1px solid', borderColor: 'divider', zIndex: 1,
          }}
        >
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving || plansLoading}>
            {saving ? <CircularProgress size={20} color="inherit" /> : 'Assign plan'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
