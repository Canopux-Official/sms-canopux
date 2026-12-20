import { useState, type FormEvent } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Divider, TextField, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint } from '@capacitor/barcode-scanner';
import { useNavigate } from 'react-router-dom';
import { findInstitute } from '../../api/apiFunctions';
import { slugFromHost } from '../../seo/instituteSeo';
import { saveInstitute } from '../../utils/phoneApp';
import AppScreen from './AppScreen';

const codeFromQr = (text: string): string => {
  try {
    return slugFromHost(new URL(text).host);
  } catch {
    return '';
  }
};

const FindInstitutePage = () => {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const open = async (value: string, by: 'code' | 'address' = 'code') => {
    setError('');
    setLoading(true);
    const result = await findInstitute(value, by);
    setLoading(false);
    if (!result.success || !result.data) {
      setError(result.message || 'Could not check the code. Please try again.');
      return;
    }
    saveInstitute(result.data);
    navigate('/login');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code) open(code);
  };

  const scan = async () => {
    setError('');
    try {
      const { ScanResult } = await CapacitorBarcodeScanner.scanBarcode({
        hint: CapacitorBarcodeScannerTypeHint.QR_CODE,
        scanInstructions: "Point the camera at your institute's QR code",
      });
      if (!ScanResult) return;
      const scanned = codeFromQr(ScanResult);
      if (scanned) await open(scanned, 'address');
      else setError('This is not a Vidyorbit institute QR code.');
    } catch (scanError) {
      if (/permission|access/i.test(String((scanError as Error)?.message))) {
        setError('Please allow camera access in your phone settings, or type the code instead.');
      }
    }
  };

  return (
    <AppScreen title="Find your institute" subtitle="Your institute gives you this code. You only need it once.">
      <Box component="form" onSubmit={submit}>
        <TextField
          label="Institute code" value={code} fullWidth error={Boolean(error)}
          onChange={(e) => { setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32)); setError(''); }}
          slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, enterKeyHint: 'go' } }}
        />
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Button type="submit" variant="contained" fullWidth size="large" disabled={!code || loading} sx={{ mt: 2, py: 1.5, fontWeight: 700 }}>
          {loading ? 'Checking...' : 'Continue'}
        </Button>
      </Box>
      <Divider sx={{ my: 3 }}>or</Divider>
      <Button variant="outlined" fullWidth size="large" startIcon={<QrCodeScannerIcon />} onClick={scan} disabled={loading} sx={{ py: 1.5, fontWeight: 700 }}>
        Scan QR code
      </Button>
      <Accordion disableGutters elevation={0} sx={{ mt: 3, border: '1px solid', borderColor: 'divider', borderRadius: 2, '&:before': { display: 'none' } }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography fontWeight={700}>Where do I find my code?</Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ pt: 0 }}>
          <Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { py: 0.5 } }}>
            <Typography component="li">On your institute's web login page, below the login button.</Typography>
            <Typography component="li">In the web portal, open the menu and choose Phone App. The QR code is there too.</Typography>
            <Typography component="li">At the bottom of any login email from your institute.</Typography>
            <Typography component="li">Or ask your institute's office.</Typography>
          </Box>
        </AccordionDetails>
      </Accordion>
      <Button fullWidth onClick={() => navigate('/book-demo')} sx={{ mt: 1, fontWeight: 700 }}>
        Own an institute? Book a demo
      </Button>
    </AppScreen>
  );
};

export default FindInstitutePage;
