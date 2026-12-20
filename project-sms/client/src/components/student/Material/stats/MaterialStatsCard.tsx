
import React, { useState, useEffect } from 'react';
import { Box, Typography, Skeleton, Alert, Paper, Divider } from '@mui/material';
import { fetchMaterialStats } from '../services/DashboardRecentMaterial';

interface MaterialStats { today: number; thisWeek: number; total: number }

const STATS = (s: MaterialStats | null) => [
  { label: 'Added Today', value: s?.today, sub: 'New materials' },
  { label: 'This Week', value: s?.thisWeek, sub: 'Last 7 days' },
  { label: 'Total Materials', value: s?.total, sub: 'All time' },
];

const MaterialStatsCard: React.FC = () => {
  const [stats, setStats] = useState<MaterialStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try { setStats(await fetchMaterialStats()); }
      catch (e) { setError(e instanceof Error ? e.message : 'Failed to load statistics'); }
      finally { setLoading(false); }
    })();
  }, []);

  if (error) return <Alert severity="error" sx={{ borderRadius: 2 }}>{error}</Alert>;
  if (!stats && !loading) return null;

  return (
    <Paper
      elevation={0}
      aria-busy={loading}
      sx={{
        border: '1px solid', borderColor: 'grey.200',
        borderRadius: { xs: 1.5, md: 3 }, overflow: 'hidden',
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
      }}
    >
      {STATS(stats).map(({ label, value, sub }, i) => (
        <Box key={label} sx={{ display: 'flex', alignItems: 'stretch' }}>
          <Box sx={{ flex: 1, px: { xs: 1.75, md: 3.5 }, py: { xs: 2, md: 2.5 }, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography
              sx={{ fontSize: 32, fontWeight: 700, color: 'text.primary', letterSpacing: '-1px', lineHeight: 1 }}
            >
              {value ?? <Skeleton width={36} />}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
              {label}
            </Typography>
            <Typography variant="caption" color="text.disabled">
              {sub}
            </Typography>
          </Box>
          {i < 2 && <Divider orientation="vertical" flexItem />}
        </Box>
      ))}
    </Paper>
  );
};

export default MaterialStatsCard;