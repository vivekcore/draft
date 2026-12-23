import * as React from 'react';

type Props = React.SVGProps<SVGSVGElement>;

const base = { viewBox: '0 0 150 90', fill: 'none' } as const;
const WAVE = 'M24 54 C45 24 62 24 78 42 S112 64 128 34';

export const SolidStroke = (p: Props) => (
  <svg {...base} {...p}>
    <path
      d={WAVE}
      stroke="currentColor"
      strokeWidth="12"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
export const SharpeEdge = (p: Props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...p}
  >
    <path d="M11 21v-2.002" />
    <path d="M3 3h16a2 2 0 0 1 2 2v16" />
    <path d="M5 13H3" />
    <path d="M9 13h1a1 1 0 0 1 1 1v1" />
  </svg>
);

export const RoundEdge = (p: Props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...p}
  >
    <path d="M11 21v-2.002" />
    <path d="M3 3h8a10 10 0 0 1 10 10v8" />
    <path d="M5 13H3" />
    <path d="M9 13h1a1 1 0 0 1 1 1v1" />
  </svg>
);
export const DottedStroke = (p: Props) => (
  <svg {...base} {...p}>
    <path
      d={WAVE}
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeDasharray="0 10"
    />
  </svg>
);

export const DashedStroke = (p: Props) => (
  <svg {...base} {...p}>
    <path
      d={WAVE}
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      strokeDasharray="14 12"
    />
  </svg>
);

export const PixelStroke = (p: Props) => (
  <svg {...base} {...p}>
    <path
      d="M22 52 h10 v-8 h10 v-8 h10 v-8 h10 v8 h10 v8 h10 v8 h10 v8 h10 v-8 h10 v-8 h10 v-8 h10 v-8"
      stroke="currentColor"
      strokeWidth="8"
      strokeLinecap="butt"
      strokeLinejoin="miter"
    />
  </svg>
);

export const SketchStroke = (p: Props) => (
  <svg {...base} {...p}>
    <g stroke="currentColor" strokeLinecap="round">
      <path
        d="M24 56 C45 26 62 26 78 44 S112 66 128 36"
        strokeWidth="9"
        strokeDasharray="4 1 3 2 5 1"
        opacity="0.9"
      />
      <path
        d="M22 52 C44 22 62 24 78 40 S112 62 130 32"
        strokeWidth="2"
        strokeDasharray="3 3 2 5"
        opacity="0.7"
      />
      <path
        d="M26 60 C46 30 62 30 78 48 S112 70 126 40"
        strokeWidth="2"
        strokeDasharray="2 4 4 2"
        opacity="0.7"
      />
      <path
        d="M24 53 C45 23 62 25 78 41 S112 63 130 35"
        strokeWidth="1.5"
        strokeDasharray="5 2 1 4"
        opacity="0.6"
      />
      <path
        d="M25 58 C46 28 62 28 78 46 S112 68 128 38"
        strokeWidth="1.5"
        strokeDasharray="1 3 3 2"
        opacity="0.6"
      />
    </g>
  </svg>
);

export const MarkerStroke = (p: Props) => (
  <svg {...base} {...p}>
    <path
      d={WAVE}
      stroke="currentColor"
      strokeWidth="13"
      strokeLinecap="butt"
      strokeLinejoin="round"
    />
    <path
      d="M22 49 L28 60 M126 29 L132 40"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
);

export const HighlighterStroke = (p: Props) => (
  <svg {...base} {...p}>
    <path
      d={WAVE}
      stroke="currentColor"
      strokeWidth="20"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.6"
    />
  </svg>
);

export const strokeIcons = {
  Solid: SolidStroke,
  Dotted: DottedStroke,
  Dashed: DashedStroke,
  square: SharpeEdge,
  round: RoundEdge,
  //   pixel: PixelStroke,
  //   sketch: SketchStroke,
  //   marker: MarkerStroke,
  //   highlighter: HighlighterStroke,
} as const;
