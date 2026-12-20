import './Nav.css';
import { CONTACT, PRODUCT, SECTIONS } from '../../data/site';
import { ProductLogo } from '../common/Brand/Brand';

export default function Nav() {
  return (
    <header className="nav on-board">
      <div className="wrap nav-row">
        <a href="#top" className="nav-home" aria-label={`${PRODUCT.name} by Canopux, back to top`}>
          <ProductLogo />
        </a>
        <nav aria-label="Page sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`}>{s.label}</a>
          ))}
        </nav>
        <a className="btn btn-yellow" href={CONTACT.demoUrl} target="_blank" rel="noopener noreferrer">
          Book a demo
        </a>
      </div>
    </header>
  );
}
