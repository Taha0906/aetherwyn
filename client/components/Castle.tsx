const windows = [[262,300],[262,350],[340,235],[340,285],[460,235],[460,285],[538,300],[538,350],[140,390],[660,390],[400,150],[200,330],[600,330]];
const tower = (x: number, y: number, w: number) => <g key={x}><rect x={x} y={y} width={w} height={600 - y} /><path d={`M${x - 8} ${y} L${x + w / 2} ${y - w * 1.5} L${x + w + 8} ${y} Z`} className="roof" /><path d={`M${x + w / 2} ${y - w * 1.5} v-18`} className="spire" /></g>;

export function Castle({ open }: { open: boolean }) {
  return (
    <svg className={'castle' + (open ? ' is-open' : '')} viewBox="0 0 800 600" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b3048" /><stop offset="1" stopColor="#070d17" /></linearGradient>
        <radialGradient id="portal"><stop offset="0" stopColor="#eafff8" /><stop offset=".4" stopColor="#5fd6c0" /><stop offset="1" stopColor="#0b3b3a" /></radialGradient>
        <pattern id="bricks" width="36" height="18" patternUnits="userSpaceOnUse"><path d="M0 0H36M0 9H36M0 0V9M18 9V18" stroke="#8fb4d0" strokeOpacity=".09" fill="none" /></pattern>
      </defs>
      <path d="M652 66a42 42 0 1 1-52 62 44 44 0 0 0 52-62Z" fill="#e8dcb5" opacity=".85" />
      <g fill="url(#stone)" stroke="#3b5b73" strokeWidth="1">
        {tower(120, 340, 55)}{tower(625, 340, 55)}{tower(180, 265, 46)}{tower(574, 265, 46)}{tower(240, 250, 70)}{tower(490, 250, 70)}{tower(375, 135, 50)}
        <path d="M90 600V450h30v-18h20v18h25v-18h20v18h130V200l105-70 105 70v250h130v-18h20v18h25v-18h20v18h30v150Z" />
      </g>
      <path d="M90 600V450H295V200l105-70 105 70v250h205v150Z" fill="url(#bricks)" />
      {windows.map(([x, y], i) => <path key={i} className="window" style={{ animationDelay: `${(i % 7) * .6}s` }} d={`M${x - 6} ${y + 22}v-17a6 8 0 0 1 12 0v17Z`} />)}
      <circle cx="400" cy="270" r="34" className="rose" /><path d="M400 236v68M366 270h68M376 246l48 48M424 246l-48 48" className="rose" />
      <path d="M322 600V450a78 92 0 0 1 156 0v150Z" fill="url(#portal)" />
      <clipPath id="arch"><path d="M322 600V450a78 92 0 0 1 156 0v150Z" /></clipPath>
      <g clipPath="url(#arch)">
        <g className="door door-r"><rect x="400" y="350" width="80" height="250" /><path d="M420 350V600M442 350V600M464 350V600M400 470h80M400 550h80" /><circle cx="412" cy="505" r="7" /></g>
        <g className="door door-l"><rect x="320" y="350" width="80" height="250" /><path d="M336 350V600M358 350V600M380 350V600M320 470h80M320 550h80" /><circle cx="388" cy="505" r="7" /></g>
      </g>
      <path d="M312 600V450a88 104 0 0 1 176 0v150" fill="none" stroke="#bb9755" strokeWidth="5" />
      <path d="M303 600V450a97 115 0 0 1 194 0v150" fill="none" stroke="#bb9755" strokeOpacity=".4" strokeDasharray="3 11" strokeWidth="7" />
    </svg>
  );
}
