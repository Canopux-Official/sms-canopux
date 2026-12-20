import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, CircularProgress, Link } from '@mui/material';
import {
  getInstituteAddress, setUpInstituteAddress, INSTITUTE_DOMAIN, type InstituteAddressStatus,
} from '../api/platformApiFunctions';

const CHECK_EVERY_MS = 5_000;
const GIVE_UP_AFTER_MS = 120_000;

/** Shows whether the institute's web address opens yet, and finishes setting it up if it does not. */
export default function InstituteAddress({ organizationId, slug }: { organizationId: string; slug: string }) {
  const [status, setStatus] = useState<InstituteAddressStatus | 'checking' | 'failed'>('checking');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const host = `${slug}.${INSTITUTE_DOMAIN}`;

  useEffect(() => {
    let stopped = false;
    let timer: number | undefined;
    const started = Date.now();

    const show = (next: InstituteAddressStatus | 'failed', text = '') => {
      if (stopped) return;
      setStatus(next);
      setMessage(text);
    };

    const check = async () => {
      const result = await getInstituteAddress(organizationId);
      if (stopped) return;
      if (result.success && result.data && result.data.status !== 'pending') return show(result.data.status);
      if (Date.now() - started > GIVE_UP_AFTER_MS) return show('failed', result.success ? 'It is taking longer than usual.' : result.message);
      timer = window.setTimeout(check, CHECK_EVERY_MS);
    };

    const run = async () => {
      const first = await getInstituteAddress(organizationId);
      if (stopped) return;
      if (!first.success || !first.data) return show('failed', first.message);
      show(first.data.status);
      if (first.data.status !== 'pending') return;

      const setup = await setUpInstituteAddress(organizationId);
      if (stopped) return;
      if (!setup.success) return show('failed', setup.message);
      check();
    };

    run();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [organizationId, attempt]);

  const retry = useCallback(() => {
    setStatus('checking');
    setAttempt((n) => n + 1);
  }, []);

  if (status === 'checking' || status === 'not_configured') return null;

  if (status === 'live') {
    return (
      <Alert severity="success">
        Website is live: <Link href={`https://${host}`} target="_blank" rel="noopener">{host}</Link>
      </Alert>
    );
  }
  if (status === 'pending') {
    return (
      <Alert severity="info" icon={<CircularProgress size={20} />}>
        Setting up {host}. This usually takes under a minute.
      </Alert>
    );
  }
  return (
    <Alert severity="warning" action={<Button color="inherit" size="small" onClick={retry}>Try again</Button>}>
      {host} is not open yet. {message}
    </Alert>
  );
}
