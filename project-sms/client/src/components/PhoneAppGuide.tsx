import { useRef, useState } from 'react';
import { Box, Button, Link, Typography } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DownloadIcon from '@mui/icons-material/Download';
import ShareIcon from '@mui/icons-material/Share';
import { QRCodeCanvas } from 'qrcode.react';
import { instituteOrigin } from '../seo/instituteSeo';
import { isPhoneApp, ON_PLAY_STORE, PLAY_STORE_URL, saveFile, shareText } from '../utils/phoneApp';

interface PhoneAppGuideProps {
  name: string;
  slug: string;
  code: string;
  canShare?: boolean;
}

const PhoneAppGuide = ({ name, slug, code, canShare }: PhoneAppGuideProps) => {
  const qr = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState('');
  const loginUrl = `${instituteOrigin(slug)}/login`;

  const message = [
    `Login to ${name}`,
    '',
    `On the web: ${loginUrl}`,
    `On your phone: open the Vidyorbit app${ON_PLAY_STORE ? ` (${PLAY_STORE_URL})` : ' (coming soon on Play Store)'}, tap "Login to my institute" and enter the institute code: ${code}`,
  ].join('\n');

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      window.prompt('Copy this:', text);
    }
  };

  const download = () =>
    qr.current?.toBlob((blob) => {
      if (blob) saveFile(blob, `vidyorbit-${slug}-qr.png`);
    });

  const steps = [
    isPhoneApp
      ? <>Open the Vidyorbit app on the new phone.</>
      : ON_PLAY_STORE
      ? <>Install <Link href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">Vidyorbit from the Play Store</Link>.</>
      : <>Open the Vidyorbit app. It is coming soon on the Play Store. Until then, use the website.</>,
    <>Tap <b>Login to my institute</b>.</>,
    <>Type the institute code, or tap <b>Scan QR code</b> and point the camera at the QR.</>,
    <>Choose Student, Admin or Super Admin, and log in with the same details as on the website.</>,
  ];

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 3, alignItems: 'center', flexWrap: 'wrap' }}>
        <QRCodeCanvas ref={qr} value={loginUrl} size={640} marginSize={2} level="M" title="Phone app QR code" style={{ width: 144, height: 144 }} />
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary">Institute code</Typography>
          <Typography variant="h5" component="p" fontWeight={800} sx={{ wordBreak: 'break-all', mb: 1.5 }}>{code}</Typography>
          <Button variant="outlined" startIcon={copied === code ? <CheckIcon /> : <ContentCopyIcon />} onClick={() => copy(code)}>
            {copied === code ? 'Copied' : 'Copy code'}
          </Button>
        </Box>
      </Box>

      <Typography variant="h6" fontWeight={700} sx={{ mt: 3 }}>How to log in on a phone</Typography>
      <Box component="ol" sx={{ m: 0, mt: 1, pl: 2.5, '& li': { py: 0.5, pl: 0.5 } }}>
        {steps.map((step, index) => <Typography component="li" key={index}>{step}</Typography>)}
      </Box>

      <Typography variant="h6" fontWeight={700} sx={{ mt: 3 }}>On a computer</Typography>
      <Link href={loginUrl} target="_blank" rel="noopener noreferrer" sx={{ overflowWrap: 'anywhere' }}>{loginUrl.replace('https://', '')}</Link>

      {canShare && (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mt: 3 }}>Share with students and staff</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
            Send the ready message, or print the QR and put it at your office.
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button variant="contained" startIcon={<ShareIcon />} onClick={() => shareText(message)}>Share message</Button>
            <Button variant="outlined" startIcon={copied === message ? <CheckIcon /> : <ContentCopyIcon />} onClick={() => copy(message)}>
              {copied === message ? 'Copied' : 'Copy message'}
            </Button>
            <Button variant="outlined" startIcon={<DownloadIcon />} onClick={download}>Download QR</Button>
          </Box>
        </>
      )}
    </Box>
  );
};

export default PhoneAppGuide;
