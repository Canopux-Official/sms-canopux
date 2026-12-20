import { useLayoutEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import './FeaturesSection.css';
import { FEATURES } from '../../data/constants';
import { demosFor, posterSrc, posterSrcSet, type DemoRole, type DemoVideo } from '../../data/videoManifest';
import { DemoPlayer } from '../common/DemoPlayer/DemoPlayer';

const DEMO_LISTS: Record<DemoRole, DemoVideo[]> = {
  admin: demosFor('admin'),
  student: demosFor('student'),
};
const ROLE_LABELS: [DemoRole, string][] = [
  ['admin', 'Admin panel'],
  ['student', 'Student portal'],
];

/** Modules without a recording. They are listed as text rather than shown with an unrelated video. */
const TEXT_ONLY = ['Analytics Dashboard', 'Fee & Finance', 'Faculty'];
const TEXT_FEATURES = FEATURES.filter((f) => TEXT_ONLY.includes(f.title));

const STAGE_SIZES = '(max-width: 960px) 100vw, 900px';
const warmPoster = (video: DemoVideo) => {
  const img = new Image();
  img.sizes = STAGE_SIZES;
  img.srcset = posterSrcSet(video);
  img.src = posterSrc(video);
};

export default function FeaturesSection() {
  const [current, setCurrent] = useState<DemoVideo>(DEMO_LISTS.admin[0]);
  const [leaving, setLeaving] = useState<DemoVideo | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const list = DEMO_LISTS[current.role];
  const next = list[(list.indexOf(current) + 1) % list.length];

  /** Opens a demo by zooming it out of the element that was pressed, as the recordings do. */
  const open = (video: DemoVideo, from?: Element | null) => {
    if (video === current) return;
    const stage = stageRef.current?.getBoundingClientRect();
    const source = from?.getBoundingClientRect();
    originRef.current =
      stage && source
        ? {
            x: source.left + source.width / 2 - (stage.left + stage.width / 2),
            y: source.top + source.height / 2 - (stage.top + stage.height / 2),
          }
        : null;
    setLeaving(current);
    setCurrent(video);
  };

  const railButton = (video: DemoVideo) => railRef.current?.querySelector(`[data-demo="${video.key}"]`);

  useLayoutEffect(() => {
    // On phones the rail scrolls sideways; keep the active item in view without moving the page.
    const rail = railRef.current;
    const button = rail?.querySelector<HTMLElement>(`[data-demo="${current.key}"]`);
    if (rail && button && rail.scrollWidth > rail.clientWidth) {
      rail.scrollTo({ left: button.offsetLeft - 16, behavior: 'smooth' });
    }

    const origin = originRef.current;
    originRef.current = null;
    const layer = stageRef.current?.querySelector('[data-layer="current"]');
    if (!origin || !layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLeaving(null);
      return;
    }
    const zoom = layer.animate(
      [
        { transform: `translate(${origin.x}px, ${origin.y}px) scale(0.14)`, opacity: 0.3 },
        { opacity: 1, offset: 0.35 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 560, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    zoom.onfinish = () => setLeaving(null);
    return () => zoom.cancel();
  }, [current]);

  return (
    <section className="lp-features" id="features">
      <div className="lp-container">
        <div className="features-header">
          <div className="section-tag glow-tag">Core Modules</div>
          <h2 className="section-headline">Everything your institution needs.</h2>
          <p className="section-sub center">
            Pick any module to watch it being used. These are recordings of the real product.
          </p>
          <div className="fx-roles" role="group" aria-label="Choose whose screens to see">
            {ROLE_LABELS.map(([role, label]) => (
              <button
                key={role}
                type="button"
                aria-pressed={current.role === role}
                onClick={(e) => current.role !== role && open(DEMO_LISTS[role][0], e.currentTarget)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="fx">
          <div className={`fx-rail is-${current.role}`} ref={railRef}>
            {list.map((video, i) => {
              const Icon = video.icon;
              const isActive = video === current;
              return (
                <div key={video.key} className="fx-entry">
                  {video.group !== list[i - 1]?.group && <p className="fx-group">{video.group}</p>}
                  <button
                    type="button"
                    data-demo={video.key}
                    className={`fx-item ${isActive ? 'active' : ''}`}
                    aria-current={isActive || undefined}
                    onPointerEnter={() => warmPoster(video)}
                    onFocus={() => warmPoster(video)}
                    onClick={(e) => open(video, e.currentTarget)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{video.label}</span>
                    {isActive && <span className="fx-progress" ref={progressRef} />}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="fx-main">
            <div className="fx-stage" ref={stageRef}>
              {[leaving, current].map(
                (video, i) =>
                  video &&
                  (i === 1 || video !== current) && (
                    <div
                      key={video.key}
                      className={`fx-layer ${video === current ? '' : 'is-leaving'}`}
                      data-layer={video === current ? 'current' : 'leaving'}
                      aria-hidden={video === current ? undefined : true}
                    >
                      <DemoPlayer
                        video={video}
                        active={video === current}
                        next={next}
                        sizes={STAGE_SIZES}
                        onProgress={(ratio) => {
                          if (progressRef.current) progressRef.current.style.transform = `scaleX(${ratio})`;
                        }}
                        onEnded={() => open(next, railButton(next))}
                      />
                    </div>
                  ),
              )}
            </div>
            <div className="fx-caption" key={current.key}>
              <div>
                <h3>{current.title}</h3>
                <p>{current.desc}</p>
              </div>
              <ul>
                {current.points.map((point) => (
                  <li key={point}>
                    <Check size={16} strokeWidth={3} aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="fx-more">
          {TEXT_FEATURES.map((f) => (
            <div key={f.title}>
              <h4>{f.title}</h4>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
