import './Footer.css';
import { CONTACT, PRODUCT, SECTIONS } from '../../data/site';
import { MODULE_PAGES } from '../../data/pages';
import { CanopuxWordmark } from '../common/Brand/Brand';

export default function Footer({ base = '' }: { base?: string }) {
  return (
    <footer className="foot on-board" id="contact">
      <div className="wrap">
        <div className="foot-top">
          <div>
            <h2>See it before you decide</h2>
            <p>We will walk you through it and answer your questions. You talk to the team that builds it.</p>
            <a className="btn btn-yellow" href={CONTACT.demoUrl} target="_blank" rel="noopener noreferrer">
              Book a demo on WhatsApp
            </a>
          </div>
          <ul className="foot-contact">
            <li><a href={CONTACT.phoneUrl}>{CONTACT.phone}</a></li>
            <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
            <li>{CONTACT.city}</li>
          </ul>
          <nav aria-label="Footer">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`${base}#${s.id}`}>{s.label}</a>
            ))}
            {MODULE_PAGES.map((page) => (
              <a key={page.path} href={page.path}>{page.label}</a>
            ))}
          </nav>
        </div>
        <a className="foot-mark" href={CONTACT.site} aria-label="Visit canopux.org">
          <CanopuxWordmark />
        </a>
        <div className="foot-end">
          <p>{PRODUCT.name} is made by Canopux. Vidya means learning, and the orbit comes from our planet.</p>
          <p>© 2026 Canopux</p>
        </div>
      </div>
    </footer>
  );
}
