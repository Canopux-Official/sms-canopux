import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import './ProductTour.css';
import { ALL_DEMOS } from '../../../data/videoManifest';
import { PRODUCT } from '../../../data/site';
import { DemoPlayer } from '../DemoPlayer/DemoPlayer';

/** Full-screen playlist of every recording, with one progress segment per chapter. */
export default function ProductTour({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const video = ALL_DEMOS[index];
  const last = ALL_DEMOS.length - 1;
  const go = (to: number) => setIndex(Math.min(last, Math.max(0, to)));

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal(); // Native modal: traps focus, closes on Escape, hides the page behind it.
    dialog?.focus(); // Otherwise focus lands on the first chapter button.
    document.documentElement.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.documentElement.style.overflow = '';
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="tour"
      tabIndex={-1}
      aria-label={`${PRODUCT.name} product tour`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      <div className="tour-body">
        <div className="tour-segments">
          {ALL_DEMOS.map((d, i) => (
            <button key={d.key} type="button" aria-label={`${d.title}, chapter ${i + 1}`} aria-current={i === index || undefined} onClick={() => go(i)}>
              <i>
                <span key={i === index ? 'on' : 'off'} ref={i === index ? barRef : undefined} style={{ transform: `scaleX(${i < index ? 1 : 0})` }} />
              </i>
            </button>
          ))}
        </div>

        <div className="tour-video" key={video.key}>
          <DemoPlayer
            video={video}
            next={ALL_DEMOS[index + 1]}
            sizes="(max-width: 1100px) 100vw, 1100px"
            onProgress={(ratio) => {
              if (barRef.current) barRef.current.style.transform = `scaleX(${ratio})`;
            }}
            onEnded={() => go(index + 1)}
          />
        </div>

        <div className="tour-footer">
          <div aria-live="polite">
            <p className="tour-who">{video.role === 'admin' ? 'Admin panel' : 'Student portal'}</p>
            <h2>{video.title}</h2>
            <p>{video.desc}</p>
          </div>
          <div className="tour-nav">
            <button type="button" aria-label="Previous chapter" disabled={index === 0} onClick={() => go(index - 1)}>
              <ChevronLeft size={22} />
            </button>
            <button type="button" aria-label="Next chapter" disabled={index === last} onClick={() => go(index + 1)}>
              <ChevronRight size={22} />
            </button>
          </div>
        </div>

        <button type="button" className="tour-close" aria-label="Close tour" onClick={onClose}>
          <X size={20} />
        </button>
      </div>
    </dialog>
  );
}
