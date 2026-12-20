import { useRef, useState } from 'react';
import { DemoPlayer } from '../common/DemoPlayer/DemoPlayer';
import type { DemoVideo } from '../../data/videoManifest';

export interface DemoStep {
  video: DemoVideo;
  who: string;
  text: string;
}

interface ConnectedDemoProps {
  title: string;
  desc: string;
  steps: DemoStep[];
  reverse?: boolean;
}

/** One workflow told by one or two recordings: when the first ends, the second comes forward. */
export function ConnectedDemo({ title, desc, steps, reverse }: ConnectedDemoProps) {
  const [front, setFront] = useState(0);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const isPair = steps.length > 1;

  const show = (index: number) => {
    bars.current.forEach((bar) => bar && (bar.style.transform = 'scaleX(0)'));
    setFront(index);
  };

  return (
    <div className={`showcase-item ${reverse ? 'rev' : ''}`}>
      <div className="showcase-info">
        <h3>{title}</h3>
        <p>{desc}</p>
        {isPair && (
          <ol className="sc-steps">
            {steps.map((step, i) => (
              <li key={step.video.key}>
                <button type="button" className={i === front ? 'active' : ''} aria-pressed={i === front} onClick={() => show(i)}>
                  <strong>{step.who}</strong>
                  <span>{step.text}</span>
                  <i aria-hidden="true">
                    <span ref={(el) => { bars.current[i] = el; }} />
                  </i>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className={`sc-stage ${isPair ? 'is-pair' : ''}`}>
        {steps.map((step, i) => (
          <div
            key={step.video.key}
            className={`sc-window ${i === front ? 'is-front' : 'is-back'}`}
            onClick={i === front ? undefined : () => show(i)}
          >
            <DemoPlayer
              video={step.video}
              active={i === front}
              loop={!isPair}
              next={isPair ? steps[(i + 1) % steps.length].video : undefined}
              sizes="(max-width: 960px) 100vw, 720px"
              onProgress={(ratio) => {
                const bar = bars.current[i];
                if (bar) bar.style.transform = `scaleX(${ratio})`;
              }}
              onEnded={() => show((i + 1) % steps.length)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
