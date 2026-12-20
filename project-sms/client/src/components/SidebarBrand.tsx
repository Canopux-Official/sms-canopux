import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import vidyorbitIcon from '../assets/brand/vidyorbit-icon.png';

/** The institute's logo and name at the top of the sidebar. The name stays empty until it has loaded. */
export default function SidebarBrand({ name = '', logoUrl, caption }: { name?: string; logoUrl?: string; caption: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.25, minHeight: 72, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
      <Box sx={{ width: 42, height: 42, flexShrink: 0, borderRadius: '50%', bgcolor: '#fff', display: 'grid', placeItems: 'center' }}>
        <img
          src={logoUrl && !failed ? logoUrl : vidyorbitIcon}
          alt=""
          onError={() => setFailed(true)}
          style={{ width: 28, height: 28, objectFit: 'contain' }}
        />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          title={name}
          sx={{
            fontWeight: 700, lineHeight: 1.2, color: '#fff', wordBreak: 'break-word',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}
        >
          {name}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>{caption}</Typography>
      </Box>
    </Box>
  );
}
