import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog} from '../theme';

// Slices are drawn the same size on purpose: the labels carry the numbers, the picture only shows the order.
const SLICES = [
	{label: '−22% comisión del operador', color: C.green},
	{label: '−5% gastos fiduciarios y seguro', color: '#6E625A'},
	{label: '−5% reserva de mantenimiento', color: '#8A7C70'},
];

export const Pool = () => {
	const f = useCurrentFrame();
	const fill = prog(f, 20, 36);
	const BAR_H = 1000, SL = 140;
	return (
		<AbsoluteFill style={{background: C.cream}}>
			<div style={{position: 'absolute', top: 160, left: 90, right: 90}}>
				<div style={{fontFamily: serif, fontSize: 96, lineHeight: 1.05, color: C.ink, ...rise(f, 4)}}>Todo cae en</div>
				<div style={{fontFamily: serif, fontStyle: 'italic', fontSize: 96, lineHeight: 1.05, color: C.terra, ...rise(f, 12)}}>un mismo pool</div>
			</div>
			<div style={{position: 'absolute', left: 110, top: 520, width: 260, height: BAR_H, borderRadius: 28, border: `5px solid ${C.ink}`, overflow: 'hidden'}}>
				<div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: BAR_H * fill, background: prog(f, 150, 20) > 0 ? `color-mix(in srgb, ${C.terra} ${prog(f, 150, 20) * 100}%, ${C.ink})` : C.ink}} />
				{SLICES.map((s, i) => {
					const out = prog(f, 66 + i * 26, 20);
					return <div key={i} style={{position: 'absolute', left: 0, right: 0, top: i * SL, height: SL, background: s.color, borderBottom: `4px solid ${C.cream}`, opacity: out, translate: `${(1 - out) * -40}px 0px`}} />;
				})}
			</div>
			<div style={{position: 'absolute', left: 420, top: 440, fontFamily: sans, fontSize: 40, fontWeight: 700, color: C.ink, ...rise(f, 30, 30)}}>Pool de rentas</div>
			{SLICES.map((s, i) => (
				<div key={i} style={{position: 'absolute', left: 420, right: 90, top: 520 + i * SL + 20, fontFamily: sans, fontSize: 38, lineHeight: 1.25, color: C.ink, ...rise(f, 70 + i * 26, 30)}}>
					{s.label}
				</div>
			))}
			<div style={{position: 'absolute', left: 420, right: 90, top: 1100, ...rise(f, 150, 40)}}>
				<div style={{fontFamily: serif, fontSize: 76, lineHeight: 1.05, color: C.terra}}>El resto se reparte</div>
				<div style={{fontFamily: sans, fontSize: 44, lineHeight: 1.3, color: C.ink, marginTop: 20}}>según los derechos de cada ticket</div>
			</div>
		</AbsoluteFill>
	);
};
