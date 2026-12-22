import { useNavigate } from 'react-router-dom';
import { Box, Chip, Paper, Stack, Typography } from '@mui/material';
import type { AttentionItem } from '../api/platformApiFunctions';

const date = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const COLOR: Record<AttentionItem['state'], 'error' | 'warning' | 'info' | 'default'> = {
  blocked: 'error',
  read_only: 'error',
  grace: 'warning',
  expiring_soon: 'warning',
  active: 'info',
  none: 'default',
};

const timing = (item: AttentionItem) => {
  switch (item.state) {
    case 'blocked': return `Closed since ${date(item.blockedFrom)}`;
    case 'read_only': return `View only, closes on ${date(item.blockedFrom)}`;
    case 'grace': return `Ended ${date(item.endDate)}, view only from ${date(item.readOnlyFrom)}`;
    case 'expiring_soon':
    case 'active': return `Ends ${date(item.endDate)} (${item.daysLeft} day${item.daysLeft === 1 ? '' : 's'} left)`;
    default: return 'No plan';
  }
};

export default function AttentionList({ items }: { items: AttentionItem[] }) {
  const navigate = useNavigate();
  if (!items.length) return null;

  return (
    <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
      <Box sx={{ px: 2.5, pt: 2, pb: 1 }}>
        <Typography variant="subtitle1" fontWeight={700}>Needs attention</Typography>
        <Typography variant="caption" color="text.secondary">Trials, plans ending or ended, and institutes near their student limit</Typography>
      </Box>
      <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
        {items.map((item) => (
          <Box
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => navigate(`/organizations/${item.id}`)}
            onKeyDown={(e) => { if (e.key === 'Enter') navigate(`/organizations/${item.id}`); }}
            sx={{ px: 2.5, py: 1.5, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' }, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}
          >
            <Box sx={{ minWidth: 0, flex: '1 1 220px' }}>
              <Typography fontWeight={700} noWrap>{item.name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {item.planName || 'No plan'} · {timing(item)}
              </Typography>
            </Box>
            {item.maxStudents ? (
              <Typography variant="body2" color={item.usagePercent && item.usagePercent >= 90 ? 'error' : 'text.secondary'} sx={{ flexShrink: 0 }}>
                {item.activeStudents} / {item.maxStudents} students
              </Typography>
            ) : null}
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              {item.suspended && <Chip size="small" label="Suspended" />}
              {item.reasons.map((r) => (
                <Chip key={r} size="small" color={r.includes('student') ? 'warning' : COLOR[item.state]} label={r} variant={item.state === 'active' && !r.includes('student') ? 'outlined' : 'filled'} />
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    </Paper>
  );
}
