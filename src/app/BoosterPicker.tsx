import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CheckIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

interface Choice {
  value: string;
  label: ReactNode;
  hint?: string;
  preview?: ReactNode;
  disabled?: boolean;
}

interface Props {
  label: string;
  value: string;
  choices: Choice[];
  onChoose: (value: string) => void;
  children: ReactNode;
  disabled?: boolean;
}

export default function BoosterPicker({ label, value, choices, onChoose, children, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<string>();
  const preview = choices.find(choice => choice.value === (open ? highlighted ?? value : value))?.preview;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const list = menu.current;
    const current = list?.querySelector<HTMLButtonElement>('[aria-pressed=true]') ??
      list?.querySelector<HTMLButtonElement>('button:enabled');
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: 'nearest' });
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return (
    <div className="booster-picker" ref={root}

      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        if (!open && !event.key.startsWith('Arrow')) return;
        event.preventDefault();
        if (!open) return setOpen(true);
        const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button:enabled') ?? []);
        if (!items.length) return;
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
          : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
        items[next].focus();
      }}>
      <button type="button" ref={trigger} className="booster-choice" disabled={disabled}
        aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {children}<ChevronDownIcon className="booster-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div className="booster-menu" ref={menu} id={id} role="group" aria-label={label}>
          <strong>{label}</strong>
          {choices.map(choice => (
            <button key={choice.value} type="button" aria-pressed={choice.value === value} disabled={choice.disabled}
              onMouseEnter={choice.preview ? () => setHighlighted(choice.value) : undefined}
              onFocus={choice.preview ? () => setHighlighted(choice.value) : undefined}
              onClick={() => { close(); onChoose(choice.value); }}>
              <span>{choice.label}{choice.hint && <small>{choice.hint}</small>}</span>
              {choice.value === value && <CheckIcon aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
      {preview && <div className="booster-preview" aria-live="polite">{preview}</div>}
    </div>
  );
}
