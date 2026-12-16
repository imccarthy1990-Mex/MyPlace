import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog} from '../theme';

const BARS: [string, number][] = [
	['Año 1', 8.5],
	['Año 2', 10.8],
	['Año 5', 12.3],
	['Año 10', 14.8],
];
const MAX_W = 620;

export const Rendimiento = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: C.ink, padding: '170px 90px 0', color: C.cream}}>
			<div style={{fontFamily: serif, fontSize: 96, lineHeight: 1.05, ...rise(f, 4)}}>Rendimiento anual</div>
			<div style={{fontFamily: serif, fontStyle: 'italic', fontSize: 96, lineHeight: 1.05, color: C.gold, ...rise(f, 10)}}>estimado</div>
			<div style={{fontFamily: sans, fontSize: 40, lineHeight: 1.3, marginTop: 30, ...rise(f, 16), opacity: 0.8 * prog(f, 16, 20)}}>
				Departamento completo · neto de comisión y administración
			</div>
			<div style={{display: 'flex', flexDirection: 'column', gap: 54, marginTop: 100}}>
				{BARS.map(([label, v], i) => {
					const p = prog(f, 30 + i * 14, 34);
					return (
						<div key={label} style={{opacity: prog(f, 26 + i * 14, 10)}}>
							<div style={{fontFamily: sans, fontSize: 40, marginBottom: 14, opacity: 0.85}}>{label}</div>
							<div style={{display: 'flex', alignItems: 'center', gap: 30}}>
								<div style={{height: 70, width: (v / 14.8) * MAX_W * p, borderRadius: 14, background: i === 3 ? C.gold : C.terra}} />
								<div style={{fontFamily: serif, fontSize: 76, fontVariantNumeric: 'tabular-nums', color: i === 3 ? C.gold : C.cream}}>{(v * p).toFixed(1)}%</div>
							</div>
						</div>
					);
				})}
			</div>
			<div style={{position: 'absolute', left: 90, right: 90, bottom: 190, fontFamily: sans, fontSize: 36, lineHeight: 1.35, color: C.cream, opacity: 0.8 * prog(f, 20, 20)}}>
				Cifras estimadas, no garantizadas. Caso base: 79% de ocupación · USD 120 por noche · antes de impuestos
			</div>
		</AbsoluteFill>
	);
};
