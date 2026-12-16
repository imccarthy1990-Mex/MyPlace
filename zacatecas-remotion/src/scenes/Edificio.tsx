import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog} from '../theme';

// Line-art facade: three floors of windows over a street-level local, pergola on the roof.
const Building = ({f}: {f: number}) => {
	const draw = prog(f, 0, 40);
	const x = 190, y = 120, w = 520, fh = 150;
	const wins: {x: number; y: number; i: number}[] = [];
	for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) wins.push({x: x + 40 + c * 160, y: y + 40 + r * fh + 30, i: (2 - r) * 3 + c});
	const stroke = {fill: 'none', stroke: C.ink, strokeWidth: 6, strokeLinejoin: 'round' as const};
	return (
		<svg width={900} height={780} viewBox="0 0 900 780">
			<path d={`M${x} ${y + 4 * fh} V${y} H${x + w} V${y + 4 * fh}`} pathLength={1} style={{...stroke, strokeDasharray: 1, strokeDashoffset: 1 - draw}} />
			<path d={`M${x - 60} ${y + 4 * fh} H${x + w + 60}`} pathLength={1} style={{...stroke, strokeDasharray: 1, strokeDashoffset: 1 - draw}} />
			{[0, 1, 2, 3].map((k) => (
				<line key={k} x1={x + 20 + k * 160} x2={x + 20 + k * 160} y1={y} y2={y - 70 * prog(f, 30 + k * 3, 16)} style={stroke} />
			))}
			<line x1={x} x2={x + w} y1={y - 70} y2={y - 70} style={{...stroke, opacity: prog(f, 42, 10)}} />
			{wins.map((wd) => {
				const on = prog(f, 36 + wd.i * 5, 10);
				return <rect key={wd.i} x={wd.x} y={wd.y} width={120} height={80} rx={8} style={{fill: on > 0 ? C.terra : 'none', opacity: on, stroke: C.ink, strokeWidth: 4}} />;
			})}
			<rect x={x + 40} y={y + 3 * fh + 30} width={w - 80} height={100} rx={8} style={{fill: C.green, opacity: prog(f, 86, 12), stroke: C.ink, strokeWidth: 4}} />
		</svg>
	);
};

const Stat = ({n, label, f, at}: {n: string; label: string; f: number; at: number}) => (
	<div style={{flex: 1, ...rise(f, at, 50)}}>
		<div style={{fontFamily: serif, fontSize: 170, lineHeight: 1, color: C.terra}}>{n}</div>
		<div style={{fontFamily: sans, fontSize: 40, color: C.ink, marginTop: 12}}>{label}</div>
	</div>
);

export const Edificio = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: C.cream}}>
			<div style={{position: 'absolute', top: 150, left: 90}}>
				<Building f={f} />
			</div>
			<div style={{position: 'absolute', top: 980, left: 100, right: 100}}>
				<div style={{fontFamily: serif, fontSize: 120, color: C.ink, lineHeight: 1, ...rise(f, 20)}}>Zacatecas 119</div>
				<div style={{fontFamily: sans, fontSize: 44, color: C.ink, marginTop: 20, ...rise(f, 28), opacity: 0.75 * prog(f, 28, 20)}}>Roma Norte, CDMX</div>
				<div style={{display: 'flex', marginTop: 110, gap: 30}}>
					<Stat n="9" label="departamentos" f={f} at={50} />
					<Stat n="14" label="habitaciones" f={f} at={62} />
					<Stat n="1" label="local" f={f} at={74} />
				</div>
			</div>
		</AbsoluteFill>
	);
};
