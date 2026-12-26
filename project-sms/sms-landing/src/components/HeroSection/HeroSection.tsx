import { lazy, Suspense, useState } from 'react';
import { Play } from 'lucide-react';
import './HeroSection.css';
import { CONTACT, PRODUCT } from '../../data/site';
import Register from '../Register/Register';

const loadTour = () => import('../common/ProductTour/ProductTour');
const ProductTour = lazy(loadTour);

export default function HeroSection() {
  const [tourOpen, setTourOpen] = useState(false);

  return (
    <section className="hero on-board" id="top">
      <div className="wrap">
        <div className="hero-head">
          <h1><span className="hero-name">{PRODUCT.name}</span> Run your coaching institute from one register.</h1>
          <div className="hero-side">
            <p>
              {PRODUCT.name} is student management software for coaching institutes. Attendance, marks, fees, notices and
              study material stay in one place, and every student can see their own.
            </p>
            <div className="hero-cta">
              <a className="btn btn-yellow" href={CONTACT.demoUrl} target="_blank" rel="noopener noreferrer">
                Book a demo on WhatsApp
              </a>
              <button type="button" className="btn btn-chalk" onPointerEnter={loadTour} onClick={() => setTourOpen(true)}>
                <Play size={18} aria-hidden="true" />
                Watch the product tour
              </button>
            </div>
          </div>
        </div>
        <Register />
      </div>

      {tourOpen && (
        <Suspense fallback={null}>
          <ProductTour onClose={() => setTourOpen(false)} />
        </Suspense>
      )}
    </section>
  );
}
