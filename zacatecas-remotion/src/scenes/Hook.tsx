import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, rise, serif, sans, prog} from '../theme';

export const Hook = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: C.cream, padding: '0 100px', justifyContent: 'center'}}>
			<div style={{fontFamily: sans, fontSize: 40, letterSpacing: 6, color: C.terra, fontWeight: 700, marginBottom: 48, ...rise(f, 2, 30)}}>
				ROMA NORTE · CDMX
			</div>
			<div style={{fontFamily: serif, fontSize: 132, lineHeight: 1.02, color: C.ink, ...rise(f, 8)}}>Un edificio.</div>
			<div style={{fontFamily: serif, fontSize: 132, lineHeight: 1.02, color: C.ink, ...rise(f, 30)}}>Varios inversionistas.</div>
			<div style={{fontFamily: serif, fontStyle: 'italic', fontSize: 132, lineHeight: 1.02, color: C.terra, marginTop: 24, ...rise(f, 62)}}>
				Así funciona.
			</div>
			<div style={{height: 8, background: C.terra, marginTop: 64, width: `${prog(f, 70, 40) * 100}%`}} />
		</AbsoluteFill>
	);
};
