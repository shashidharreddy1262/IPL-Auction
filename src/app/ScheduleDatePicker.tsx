import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDaysIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { indiaDateTime } from './roomAccess';
import './ScheduleDatePicker.css';

interface Props {
  label: string;
  context?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  dateOnly?: boolean;
  disabled?: boolean;
  onApply: (value: string) => void;
}

// Use UTC for calendar arithmetic on IST wall-clock values, independent of the browser timezone.
const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateLabel = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const pad = (n: number) => String(n).padStart(2, '0');
const day = 86400000;
const arrows: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function display(value: string) {
  if (!value) return 'Choose date and time';
  if (value.length === 10) return dateLabel.format(new Date(value));
  const hour = Number(value.slice(11, 13));
  return dateLabel.format(new Date(value.slice(0, 10))) + ' · ' + (hour % 12 || 12)
    + ':' + value.slice(14) + (hour < 12 ? ' AM' : ' PM');
}

export default function ScheduleDatePicker({
  label, context, name, defaultValue = '', value: controlled, min = '', max = '', dateOnly, disabled, onApply,
}: Props) {
  const [saved, setValue] = useState(defaultValue);
  const value = controlled ?? saved;
  const [selected, setSelected] = useState('');
  const [month, setMonth] = useState(() => Date.parse(indiaDateTime(Date.now()).slice(0, 7) + '-01'));
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const [pm, setPm] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const today = indiaDateTime(Date.now()).slice(0, 10);
  const earliest = min.slice(0, 10);
  const latest = max.slice(0, 10) || '9999-12-31';
  const outside = (date: string) => date < earliest || date > latest;
  const start = new Date(month);
  const previous = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() - 1, 1);
  const next = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
  const firstDay = iso(month);
  const focusDay = selected.slice(0, 7) === firstDay.slice(0, 7) ? selected : (firstDay < earliest ? earliest : firstDay);
  const valid = dateOnly || (Number(hour) >= 1 && Number(hour) <= 12 && minute !== '' && Number(minute) <= 59);
  const draft = dateOnly ? selected : selected + 'T' + pad(Number(hour) % 12 + (pm ? 12 : 0)) + ':' + pad(Number(minute));

  const visible = !!selected;
  useEffect(() => {
    if (visible && !dialog.current?.open) dialog.current?.showModal();
  }, [visible]);

  function open() {
    const current = value || (dateOnly ? today : indiaDateTime(Date.now()));
    const initial = current < min ? min : max && current > max ? max : current;
    const h = Number(initial.slice(11, 13));
    setSelected(initial.slice(0, 10));
    setMonth(Date.parse(initial.slice(0, 7) + '-01'));
    setHour(pad(h % 12 || 12));
    setMinute(initial.slice(14, 16));
    setPm(h >= 12);
  }

  function jump(date: string) {
    if (outside(date)) return;
    setSelected(date);
    setMonth(Date.parse(date.slice(0, 7) + '-01'));
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLButtonElement>('[data-date="' + date + '"]')?.focus());
  }

  return (
    <section className="trade-date-field">
      {name && <input type="hidden" name={name} value={value} />}
      <button type="button" aria-haspopup="dialog" disabled={disabled} onClick={open}
        aria-label={context ? context + ' ' + label + ' ' + display(value) : undefined}>
        <CalendarDaysIcon aria-hidden="true" />
        <span><small>{label}{!dateOnly && ' · IST'}</small><strong>{display(value)}</strong></span>
        <ChevronDownIcon aria-hidden="true" />
      </button>
      {visible && createPortal(
        <dialog className="trade-calendar" ref={dialog} aria-labelledby={title} onClose={() => setSelected('')}
          onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
          <form onSubmit={event => {
            event.preventDefault();
            event.stopPropagation();
            if (disabled || !valid || draft < min || outside(selected)) return;
            setValue(draft);
            onApply(draft);
            dialog.current?.close();
          }}>
            <header>
              <h3 id={title}>{context && context + ' · '}{label} · IST</h3>
              <button type="button" aria-label="Close calendar" onClick={() => dialog.current?.close()}><XMarkIcon /></button>
            </header>
            <div className="calendar-month">
              <button type="button" aria-label="Previous month" disabled={iso(month - day) < earliest}
                onClick={() => setMonth(previous)}><ChevronLeftIcon /></button>
              <strong aria-live="polite">{monthLabel.format(start)}</strong>
              <button type="button" aria-label="Next month" disabled={iso(next) > latest} onClick={() => setMonth(next)}><ChevronRightIcon /></button>
            </div>
            <div className="calendar-grid">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <span key={d}>{d}</span>)}
              {Array.from({ length: (next - month) / day }, (_, i) => {
                const ms = month + i * day;
                const date = iso(ms);
                return (
                  <button type="button" key={date} data-date={date} aria-label={dateLabel.format(ms)}
                    style={i === 0 ? { gridColumnStart: start.getUTCDay() + 1 } : undefined}
                    aria-pressed={selected === date} aria-current={today === date ? 'date' : undefined}
                    tabIndex={date === focusDay ? 0 : -1} disabled={outside(date)} onClick={() => setSelected(date)}
                    onKeyDown={event => {
                      const delta = arrows[event.key];
                      if (delta) { event.preventDefault(); jump(iso(ms + delta * day)); }
                    }}>{i + 1}</button>
                );
              })}
            </div>
            <div className="calendar-time">
              <button type="button" disabled={outside(today)} onClick={() => jump(today)}>Today</button>
              {!dateOnly && <>
                <input aria-label="Hour" inputMode="numeric" maxLength={2} value={hour} onFocus={e => e.target.select()}
                  onChange={e => setHour(e.target.value.replace(/[^0-9]/g, ''))}
                  onBlur={() => { if (hour) setHour(pad(Number(hour))); }} />
                <span>:</span>
                <input aria-label="Minute" inputMode="numeric" maxLength={2} value={minute} onFocus={e => e.target.select()}
                  onChange={e => setMinute(e.target.value.replace(/[^0-9]/g, ''))}
                  onBlur={() => { if (minute) setMinute(pad(Number(minute))); }} />
                <button type="button" aria-pressed={!pm} onClick={() => setPm(false)}>AM</button>
                <button type="button" aria-pressed={pm} onClick={() => setPm(true)}>PM</button>
              </>}
            </div>
            <p role="status">{!valid ? 'Use hours 1–12 and minutes 00–59.' : draft < min
              ? 'Earliest opening is ' + display(min) + ' IST.' : display(draft) + ' IST'}</p>
            <footer>
              <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
              <button type="submit" disabled={!valid || draft < min || !!disabled}>Apply</button>
            </footer>
          </form>
        </dialog>, document.body)}
    </section>
  );
}
