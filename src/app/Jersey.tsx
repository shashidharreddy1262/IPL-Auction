import { useId } from 'react';

export default function Jersey({ label, mark, color = '#2464d1' }: { label: string; mark: string; color?: string }) {
  const id = useId();
  return (
    <svg className="demo-jersey" viewBox="0 0 160 162" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2=".9" y2="1">
          <stop stopColor="#64b4ff" /><stop offset=".38" stopColor={color} /><stop offset="1" stopColor="#152f86" />
        </linearGradient>
        <pattern id={id + "-stripes"} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 12 12 0" stroke="#fff" strokeOpacity=".09" strokeWidth="2" />
        </pattern>
      </defs>
      <path d="M55 12Q80 19 105 12L95 42H65Z" fill="#091e56" />
      <path id={id + "-shirt"} d="M55 11 27 19 3 55 29 71 39 58 34 146Q80 155 126 146L121 58 131 71 157 55 133 19 105 11Q80 44 55 11Z" fill={'url(#' + id + ')'} stroke="#6caaff" />
      <use href={'#' + id + '-shirt'} fill={'url(#' + id + '-stripes)'} />
      <path d="M40 57 30 35 37 67 34 146 45 147ZM120 57 130 35 123 67 126 146 115 147Z" fill="#0d286f" opacity=".7" />
      <path d="M6 51 31 66M154 51 129 66M54 12Q80 47 106 12" fill="none" stroke="#ffbc58" strokeWidth="5" />
      <path d="m31 21 19-5m79 5-19-5" stroke="#c2deff" strokeWidth="3" />
      <text x="80" y="62" textAnchor="middle" fill="white" fontSize="12" fontWeight="750"
        letterSpacing={label.length > 8 ? 0.5 : 2} textLength={label.length > 8 ? 78 : undefined}
        lengthAdjust="spacingAndGlyphs">{label}</text>
      <text x="80" y="114" textAnchor="middle" fill="white" fontSize="54" fontWeight="850" letterSpacing="-3">{mark}</text>
    </svg>
  );
}
