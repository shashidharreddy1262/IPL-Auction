import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowPathIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/solid';

interface DemoSequenceProps {
  className: string;
  title: string;
  completeLabel: string;
  actions: readonly string[];
  children: (state: { step: number; finished: boolean; button: ReactNode; selectStep: (index: number) => void }) => ReactNode;
}

export default function DemoSequence({ className, title, completeLabel, actions, children }: DemoSequenceProps) {
  const preview = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const finished = step === actions.length;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(preview.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || paused || finished) return;
    const timer = window.setTimeout(() => setStep(step + 1), 4000);
    return () => window.clearTimeout(timer);
  }, [visible, paused, finished, step]);

  function advance() {
    if (finished) {
      setPaused(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    setStep(finished ? 0 : step + 1);
  }

  return (
    <div className={className} ref={preview}>
      <div className="demo-title">
        <h3><i />{title}</h3>
        <span>{finished ? completeLabel : paused ? 'Manual' : 'Autoplay'}</span>
        {!finished && (
          <button type="button" aria-label={paused ? 'Play demo' : 'Pause demo'} onClick={() => setPaused(!paused)}>
            {paused ? <PlayIcon /> : <PauseIcon />}
          </button>
        )}
      </div>
      <div className="demo-content">
        {children({
          step,
          finished,
          selectStep: index => {
            setStep(index);
            setPaused(true);
          },
          button: (
            <button type="button" onClick={advance}>
              {finished ? <><ArrowPathIcon />Replay demo</> : actions[step]}
            </button>
          ),
        })}
      </div>
    </div>
  );
}
