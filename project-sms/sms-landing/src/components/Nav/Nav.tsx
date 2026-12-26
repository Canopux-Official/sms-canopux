import './Nav.css';
import { CONTACT, PRODUCT, SECTIONS } from '../../data/site';
import { ProductLogo } from '../common/Brand/Brand';

export default function Nav({ base = '' }: { base?: string }) {
  return (
    <header className="nav on-board">
      <div className="wrap nav-row">
        <a href={base || '#top'} className="nav-home" aria-label={`${PRODUCT.name} by Canopux, ${base ? 'home' : 'back to top'}`}>
          <ProductLogo />
        </a>
        <nav aria-label="Page sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`${base}#${s.id}`}>{s.label}</a>
          ))}
        </nav>
        <a className="btn btn-yellow" href={CONTACT.demoUrl} target="_blank" rel="noopener noreferrer">
          Book a demo
        </a>
      </div>
    </header>
  );
}
