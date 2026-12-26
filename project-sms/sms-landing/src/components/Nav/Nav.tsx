import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import './Nav.css';
import { CONTACT, PRODUCT, SECTIONS } from '../../data/site';
import { MODULE_PAGES } from '../../data/pages';
import { ProductLogo } from '../common/Brand/Brand';

export default function Nav({ base = '' }: { base?: string }) {
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onPointer = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onFocus = (e: FocusEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const wide = window.matchMedia('(min-width: 1081px)');
    const onWide = () => wide.matches && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('focusin', onFocus);
    wide.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('focusin', onFocus);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  return (
    <header className="nav on-board" ref={headerRef}>
      <div className="wrap nav-row">
        <a href={base || '#top'} className="nav-home" onClick={close} aria-label={`${PRODUCT.name} by Canopux, ${base ? 'home' : 'back to top'}`}>
          <ProductLogo />
        </a>
        <nav className="nav-links" aria-label="Page sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`${base}#${s.id}`}>{s.label}</a>
          ))}
        </nav>
        <a className="btn btn-yellow" href={CONTACT.demoUrl} target="_blank" rel="noopener noreferrer" aria-label="Book a demo">
          <span className="nav-cta-long">Book a demo</span>
          <span className="nav-cta-short">Demo</span>
        </a>
        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="nav-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={26} aria-hidden="true" /> : <Menu size={26} aria-hidden="true" />}
        </button>
      </div>

      <div id="nav-menu" className={`nav-menu ${open ? 'is-open' : ''}`}>
        <nav className="wrap" aria-label="Menu">
          <ul>
            {SECTIONS.map((s) => (
              <li key={s.id}><a href={`${base}#${s.id}`} onClick={close}>{s.label}</a></li>
            ))}
          </ul>
          <p>Read more</p>
          <ul className="nav-menu-pages">
            {MODULE_PAGES.map((page) => (
              <li key={page.path}><a href={page.path} onClick={close}>{page.label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
