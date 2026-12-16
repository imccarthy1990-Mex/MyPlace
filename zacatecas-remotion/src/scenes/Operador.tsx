import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog} from '../theme';

const Pill = ({label, f, at, solid}: {label: string; f: number; at: number; solid?: boolean}) => {
	const p = prog(f, at, 16);
	return (
		<div
			style={{
				alignSelf: 'flex-start',
				fontFamily: sans,
				fontSize: 52,
				fontWeight: 700,
				padding: '22px 48px',
				borderRadius: 999,
				border: `4px solid ${C.cream}`,
				background: solid ? C.cream : 'transparent',
				color: solid ? C.green : C.cream,
				opacity: p,
				scale: `${0.85 + 0.15 * p}`,
			}}
		>
			{label}
		</div>
	);
};

const Arrow = ({f, at}: {f: number; at: number}) => (
	<div style={{marginLeft: 70, height: 90, width: 6, background: C.cream, transformOrigin: 'top', scale: `1 ${prog(f, at, 12)}`}} />
);

const Fact = ({text, f, at}: {text: string; f: number; at: number}) => (
	<div style={{display: 'flex', gap: 28, alignItems: 'baseline', ...rise(f, at, 40)}}>
		<div style={{width: 18, height: 18, borderRadius: 9, background: C.gold, flexShrink: 0, translate: '0px -6px'}} />
		<div style={{fontFamily: sans, fontSize: 44, lineHeight: 1.3, color: C.cream}}>{text}</div>
	</div>
);

export const Operador = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: C.green, padding: '170px 90px 0'}}>
			<div style={{fontFamily: serif, fontSize: 96, lineHeight: 1.05, color: C.cream, marginBottom: 70, ...rise(f, 4)}}>
				Un operador renta cada habitación
			</div>
			<div style={{display: 'flex', flexDirection: 'column'}}>
				<Pill label="Fideicomiso" f={f} at={20} />
				<Arrow f={f} at={34} />
				<Pill label="Operadora" f={f} at={44} solid />
				<Arrow f={f} at={58} />
				<Pill label="Huéspedes" f={f} at={68} />
			</div>
			<div style={{display: 'flex', flexDirection: 'column', gap: 30, marginTop: 80}}>
				<Fact text="Arrendamiento a 10 años desde el 1 de mayo de 2027" f={f} at={90} />
				<Fact text="Comisión: 22% de la renta bruta" f={f} at={106} />
				<Fact text="Airbnb, Booking, Expedia · limpieza · soporte 24/7" f={f} at={122} />
			</div>
		</AbsoluteFill>
	);
};
