import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog} from '../theme';

export const Cierre = () => {
	const f = useCurrentFrame();
	const p = prog(f, 4, 30);
	return (
		<AbsoluteFill style={{background: C.ink, padding: '0 100px', justifyContent: 'center', color: C.cream}}>
			<Img src={staticFile('roma119.png')} style={{width: 880, opacity: p, scale: `${0.94 + 0.06 * p}`}} />
			<div style={{fontFamily: sans, fontSize: 44, marginTop: 60, ...rise(f, 18), opacity: 0.85 * prog(f, 18, 20)}}>Zacatecas 119 · Roma Norte, CDMX</div>
			<div style={{fontFamily: serif, fontSize: 92, lineHeight: 1.05, color: C.gold, marginTop: 40, ...rise(f, 26)}}>Inversión desde $1,000,000</div>
			<div style={{height: 3, background: C.cream, opacity: 0.3, marginTop: 70, width: `${prog(f, 34, 30) * 100}%`}} />
			<div style={{fontFamily: sans, fontSize: 32, lineHeight: 1.4, marginTop: 40, opacity: 0.75 * prog(f, 36, 20)}}>
				Cifras estimadas, no garantizadas. Caso base del modelo: 79% de ocupación, USD 120 por noche, tipo de cambio $18, comisión del operador 22%, antes de impuestos. Los términos definitivos son los del contrato de fideicomiso.
			</div>
		</AbsoluteFill>
	);
};
