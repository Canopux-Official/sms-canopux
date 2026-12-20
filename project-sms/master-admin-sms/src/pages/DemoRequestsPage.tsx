import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert, Box, CircularProgress, IconButton, Link, MenuItem, Paper, Select, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Tooltip, Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import AppShell from '../components/AppShell';
import { usePlatformAuth } from '../context/PlatformAuthContext';
import { deleteDemoRequest, getDemoRequests, updateDemoRequest, type DemoRequest, type DemoStatus } from '../api/platformApiFunctions';

const STATUS_LABELS: Record<DemoStatus, string> = { new: 'New', contacted: 'Contacted', closed: 'Closed' };

export default function DemoRequestsPage() {
  const navigate = useNavigate();
  const { logout } = usePlatformAuth();
  const [requests, setRequests] = useState<DemoRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDemoRequests().then((result) => {
      if (result.success && result.data) {
        setRequests(result.data.requests);
      } else if (result.status === 401) {
        logout();
        navigate('/login', { replace: true });
      } else {
        setError(result.message || 'Could not load demo requests');
        setRequests([]);
      }
    });
  }, [logout, navigate]);

  const changeStatus = async (id: string, status: DemoStatus) => {
    const result = await updateDemoRequest(id, status);
    if (result.success) setRequests((all) => all?.map((r) => (r.id === id ? { ...r, status } : r)) ?? null);
    else setError(result.message ?? null);
  };

  const remove = async (request: DemoRequest) => {
    if (!window.confirm(`Delete the request from ${request.institute}?`)) return;
    const result = await deleteDemoRequest(request.id);
    if (result.success) setRequests((all) => all?.filter((r) => r.id !== request.id) ?? null);
    else setError(result.message ?? null);
  };

  const newCount = requests?.filter((r) => r.status === 'new').length ?? 0;

  return (
    <AppShell title="Demo requests" subtitle={newCount ? `${newCount} waiting for a call` : 'People who asked for a demo in the phone app'}>
      {error && <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>{error}</Alert>}
      {!requests ? (
        <Box sx={{ display: 'grid', placeItems: 'center', py: 10 }}><CircularProgress /></Box>
      ) : (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 3 }}>
          <Table>
            <TableHead>
              <TableRow>
                {['Institute', 'Name', 'Phone', 'City', 'Asked on', 'Status', ''].map((h) => <TableCell key={h}>{h}</TableCell>)}
              </TableRow>
            </TableHead>
            <TableBody>
              {requests.length === 0 && (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><Typography color="text.secondary">No demo requests yet</Typography></TableCell></TableRow>
              )}
              {requests.map((r) => (
                <TableRow key={r.id} hover>
                  <TableCell sx={{ fontWeight: 600 }}>{r.institute}</TableCell>
                  <TableCell>{r.name}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Link href={`tel:+91${r.phone}`}>{r.phone}</Link>
                    <Tooltip title="Open WhatsApp">
                      <IconButton size="small" component="a" href={`https://wa.me/91${r.phone}`} target="_blank" rel="noopener noreferrer" aria-label="Open WhatsApp" sx={{ ml: 0.5 }}>
                        <WhatsAppIcon fontSize="small" color="success" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                  <TableCell>{r.city}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</TableCell>
                  <TableCell>
                    <Select size="small" value={r.status} onChange={(e) => changeStatus(r.id, e.target.value as DemoStatus)} inputProps={{ 'aria-label': 'Status' }}>
                      {Object.entries(STATUS_LABELS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
                    </Select>
                  </TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => remove(r)} aria-label="Delete request"><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </AppShell>
  );
}
