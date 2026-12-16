import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog, money} from '../theme';

const Card = ({f, at, dark, name, amount, gives, fine}: {f: number; at: number; dark: boolean; name: string; amount: number; gives: string; fine: string}) => {
	const p = prog(f, at, 24);
	const fg = dark ? C.cream : C.ink;
	return (
		<div
			style={{
				background: dark ? C.ink : C.paper,
				color: fg,
				borderRadius: 36,
				padding: '56px 60px',
				opacity: p,
				translate: `${(1 - p) * 300}px 0px`,
				borderLeft: `16px solid ${dark ? C.gold : C.terra}`,
			}}
		>
			<div style={{fontFamily: sans, fontSize: 42, fontWeight: 700, letterSpacing: 2, color: dark ? C.gold : C.terra}}>{name}</div>
			<div style={{fontFamily: serif, fontSize: 116, lineHeight: 1.1, marginTop: 8, fontVariantNumeric: 'tabular-nums'}}>
				{money(amount * prog(f, at + 6, 40))}
			</div>
			<div style={{fontFamily: sans, fontSize: 44, lineHeight: 1.25, marginTop: 14}}>{gives}</div>
			<div style={{fontFamily: sans, fontSize: 34, lineHeight: 1.3, marginTop: 18, opacity: 0.72}}>{fine}</div>
		</div>
	);
};

export const Tickets = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: C.cream, padding: '170px 80px 0'}}>
			<div style={{fontFamily: serif, fontSize: 104, lineHeight: 1.02, color: C.ink, ...rise(f, 4)}}>Dos formas</div>
			<div style={{fontFamily: serif, fontStyle: 'italic', fontSize: 104, lineHeight: 1.02, color: C.terra, marginBottom: 70, ...rise(f, 12)}}>de entrar</div>
			<div style={{display: 'flex', flexDirection: 'column', gap: 44}}>
				<Card f={f} at={24} dark={false} name="TICKET FINANCIERO" amount={1000000} gives="Participación económica en las rentas" fine="Puede convertirse en Inmobiliario (costo adicional)" />
				<Card f={f} at={70} dark name="TICKET INMOBILIARIO" amount={7614316} gives="Un departamento asignado" fine="Al final: escritura a precio preestablecido o parte de la venta" />
			</div>
		</AbsoluteFill>
	);
};
