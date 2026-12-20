import { useState } from 'react';
import { Lock } from 'lucide-react';
import './IdentitySection.css';
import { PRODUCT } from '../../data/site';

const MENU = ['Dashboard', 'My Profile', 'Study Materials', 'Notice Board', 'Attendance', 'My Marks', 'My Fees'];
const SAMPLE = 'Bright Path Classes';

export default function IdentitySection() {
  const [typed, setTyped] = useState(SAMPLE);
  const name = typed.trim() || SAMPLE;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30).replace(/^-|-$/g, '') || 'your-institute';
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  return (
    <section className="ident band" id="brand">
      <div className="wrap ident-grid">
        <div>
          <h2>Your students see your institute’s name, not ours</h2>
          <p className="lede">
            You get your own web address, public website, logo and browser icon. You edit the website yourself, next to a live
            preview.
          </p>
          <label htmlFor="institute">Type your institute’s name</label>
          <input id="institute" type="text" maxLength={36} autoComplete="organization" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>

        <div className="portal" role="img" aria-label={`Sketch of the student portal for ${name}`}>
          <p className="portal-url"><Lock size={14} /> <span>{slug}.{PRODUCT.host}</span></p>
          <div className="portal-body">
            <div className="portal-side">
              <p className="portal-logo">{initials}</p>
              <p className="portal-name">{name}</p>
              <p>Student Portal</p>
              <ul>{MENU.map((item) => <li key={item}>{item}</li>)}</ul>
            </div>
            <div className="portal-main">
              <p className="portal-hello">{name}</p>
              <p>Your name sits on the portal, the website and the browser tab.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
