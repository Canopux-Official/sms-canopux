import { useState, type FormEvent } from 'react';
import { Alert, Box, Button, Stack, TextField, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { useNavigate } from 'react-router-dom';
import { bookDemo } from '../../api/apiFunctions';
import AppScreen from './AppScreen';

const WHATSAPP = `https://wa.me/918260783152?text=${encodeURIComponent('Hi, I want to see a demo of Vidyorbit for my institute.')}`;

const FIELDS = [
  { key: 'name', label: 'Your name', autoComplete: 'name' },
  { key: 'institute', label: 'Institute name', autoComplete: 'organization' },
  { key: 'phone', label: 'Mobile number', autoComplete: 'tel-national' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
] as const;

const BookDemoPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', institute: '', phone: '', city: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const change = (key: keyof typeof form, value: string) => {
    setForm((old) => ({ ...old, [key]: key === 'phone' ? value.replace(/[^\d+ ]/g, '').slice(0, 16) : value.slice(0, 100) }));
    setError('');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    const result = await bookDemo(form);
    setLoading(false);
    if (result.success) setDone(true);
    else setError(result.message || 'Could not send your request. Please try again.');
  };

  const whatsapp = (
    <Button variant="outlined" size="large" fullWidth startIcon={<WhatsAppIcon />} onClick={() => window.open(WHATSAPP, '_blank')} sx={{ py: 1.5, fontWeight: 700 }}>
      Chat on WhatsApp
    </Button>
  );

  return (
    <AppScreen title="Book a demo" subtitle="See how Vidyorbit works for your institute. We will call you to fix a time.">
      {done ? (
        <Stack spacing={2} alignItems="center" sx={{ textAlign: 'center', pt: 3 }}>
          <CheckCircleIcon color="success" sx={{ fontSize: 64 }} />
          <Typography variant="h5" component="h2" fontWeight={700}>Request sent</Typography>
          <Typography color="text.secondary">Thank you, {form.name.trim()}. We will call you on {form.phone} soon.</Typography>
          {whatsapp}
          <Button onClick={() => navigate('/')}>Back to start</Button>
        </Stack>
      ) : (
        <Box component="form" onSubmit={submit}>
          <Stack spacing={2}>
            {FIELDS.map(({ key, label, autoComplete }) => (
              <TextField
                key={key} label={label} value={form[key]} required fullWidth autoComplete={autoComplete}
                type={key === 'phone' ? 'tel' : 'text'} onChange={(e) => change(key, e.target.value)}
              />
            ))}
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" variant="contained" size="large" disabled={loading} sx={{ py: 1.5, fontWeight: 700 }}>
              {loading ? 'Sending...' : 'Book my demo'}
            </Button>
            {whatsapp}
          </Stack>
        </Box>
      )}
    </AppScreen>
  );
};

export default BookDemoPage;
