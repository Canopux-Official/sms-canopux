import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Lock, Pause, Play } from 'lucide-react';
import {
  canAutoplay,
  posterSrc,
  posterSrcSet,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  videoSrc,
  type DemoVideo,
} from '../../../data/videoManifest';
import { PRODUCT } from '../../../data/site';
import { releasePlayback, requestPlayback } from './playbackCoordinator';
import './DemoPlayer.css';

interface DemoPlayerProps {
  video: DemoVideo;
  /** False keeps the current frame on screen without playing or downloading more. */
  active?: boolean;
  loop?: boolean;
  /** Clip to warm up in the browser cache once this one is well under way. */
  next?: DemoVideo;
  /** Called a few times a second with 0..1. Write to the DOM here, not to React state. */
  onProgress?: (ratio: number) => void;
  onEnded?: () => void;
  sizes?: string;
}

const neverChanges = () => () => {};

const preloaded = new Set<string>();
const preload = (video: DemoVideo) => {
  const src = videoSrc(video);
  if (preloaded.has(src)) return;
  preloaded.add(src);
  const el = document.createElement('video');
  el.muted = true;
  el.preload = 'auto';
  el.src = src;
};

/** Browser-framed product recording. Give it `key={video.key}` when the video can change. */
export function DemoPlayer({
  video,
  active = true,
  loop = false,
  next,
  onProgress,
  onEnded,
  sizes = '(max-width: 900px) 100vw, 900px',
}: DemoPlayerProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  // null = the visitor has not chosen, so the autoplay preference decides.
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null);
  const [src, setSrc] = useState<string>();
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const nearObserver = new IntersectionObserver(([e]) => setNear(e.isIntersecting), {
      rootMargin: '300px 0px',
    });
    const visibleObserver = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      threshold: 0.45,
    });
    nearObserver.observe(el);
    visibleObserver.observe(el);
    return () => {
      nearObserver.disconnect();
      visibleObserver.disconnect();
    };
  }, []);

  // Decided after the first render, because the page is pre-built without a browser.
  const autoplay = useSyncExternalStore(neverChanges, canAutoplay, () => false);
  const allowed = choice ? choice === 'play' : autoplay;

  // Nothing is downloaded until the player is close to the viewport and meant to play.
  if (!src && near && active && allowed) setSrc(videoSrc(video));

  const shouldPlay = Boolean(src) && visible && active && allowed;

  useEffect(() => {
    const el = videoRef.current;
    if (!shouldPlay || !el) return;
    const holder = {
      play: () => {
        el.playbackRate = video.rate;
        el.play().catch(() => setPlaying(false));
      },
      pause: () => el.pause(),
    };
    requestPlayback(holder);
    return () => releasePlayback(holder);
  }, [shouldPlay, video.rate]);

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (!el?.duration) return;
    const ratio = el.currentTime / el.duration;
    onProgress?.(ratio);
    if (next && ratio > 0.4) preload(next);
  };

  return (
    <div ref={frameRef} className="demo">
      <div className="demo-bar" aria-hidden="true">
        <span className="demo-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="demo-url">
          <Lock size={10} />
          <span>yourinstitute.{PRODUCT.host}/{video.path}</span>
        </span>
      </div>

      <div className="demo-screen" style={{ aspectRatio: `${VIDEO_WIDTH} / ${VIDEO_HEIGHT}` }}>
        <img
          src={posterSrc(video)}
          srcSet={posterSrcSet(video)}
          sizes={sizes}
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
          alt={`${video.title} screen in ${PRODUCT.name}`}
          loading="lazy"
          decoding="async"
        />
        {src && (
          <video
            ref={videoRef}
            src={src}
            className={started ? 'is-started' : ''}
            loop={loop}
            muted
            playsInline
            disablePictureInPicture
            preload="auto"
            aria-label={`${video.title} demo. ${video.desc}`}
            onPlaying={() => {
              setStarted(true);
              setPlaying(true);
              setBuffering(false);
            }}
            onPause={() => setPlaying(false)}
            onWaiting={() => setBuffering(true)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => {
              onProgress?.(1);
              onEnded?.();
            }}
          />
        )}
        {buffering && <span className="demo-buffer" aria-hidden="true" />}
        {active && (
          <button
            type="button"
            className={`demo-toggle ${playing ? 'is-playing' : ''} ${allowed ? '' : 'is-stopped'}`}
            aria-label={`${allowed ? 'Pause' : 'Play'} ${video.title} demo`}
            onClick={() => setChoice(allowed ? 'pause' : 'play')}
          >
            <span>{allowed ? <Pause size={18} /> : <Play size={22} />}</span>
          </button>
        )}
      </div>
    </div>
  );
}
