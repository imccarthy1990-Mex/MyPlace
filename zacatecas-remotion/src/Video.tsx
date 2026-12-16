import {AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
import {C} from './theme';
import {Hook} from './scenes/Hook';
import {Edificio} from './scenes/Edificio';
import {Tickets} from './scenes/Tickets';
import {Operador} from './scenes/Operador';
import {Pool} from './scenes/Pool';
import {Rendimiento} from './scenes/Rendimiento';
import {Cierre} from './scenes/Cierre';

// A colored panel sweeps up across each cut, hiding the hard cut underneath.
const Wipe = ({color}: {color: string}) => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill
			style={{
				background: color,
				translate: `0px ${interpolate(f, [0, 8, 16], [100, 0, -100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}%`,
			}}
		/>
	);
};

export const ZacatecasVideo = () => {
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill style={{background: C.cream}}>
			<Sequence name="Gancho" from={0} durationInFrames={4.8 * fps}><Hook /></Sequence>
			<Sequence name="Edificio" from={4.8 * fps} durationInFrames={4.8 * fps}><Edificio /></Sequence>
			<Sequence name="Tickets" from={9.6 * fps} durationInFrames={7.2 * fps}><Tickets /></Sequence>
			<Sequence name="Operador" from={16.8 * fps} durationInFrames={7.2 * fps}><Operador /></Sequence>
			<Sequence name="Pool" from={24 * fps} durationInFrames={7.2 * fps}><Pool /></Sequence>
			<Sequence name="Rendimiento" from={31.2 * fps} durationInFrames={7.2 * fps}><Rendimiento /></Sequence>
			<Sequence name="Cierre" from={38.4 * fps} durationInFrames={6 * fps}><Cierre /></Sequence>
			<Sequence name="Wipe 1" from={4.8 * fps - 8} durationInFrames={16}><Wipe color={C.terra} /></Sequence>
			<Sequence name="Wipe 2" from={9.6 * fps - 8} durationInFrames={16}><Wipe color={C.ink} /></Sequence>
			<Sequence name="Wipe 3" from={16.8 * fps - 8} durationInFrames={16}><Wipe color={C.terra} /></Sequence>
			<Sequence name="Wipe 4" from={24 * fps - 8} durationInFrames={16}><Wipe color={C.ink} /></Sequence>
			<Sequence name="Wipe 5" from={31.2 * fps - 8} durationInFrames={16}><Wipe color={C.terra} /></Sequence>
			<Sequence name="Wipe 6" from={38.4 * fps - 8} durationInFrames={16}><Wipe color={C.gold} /></Sequence>
			<Audio src={staticFile('music.wav')} />
		</AbsoluteFill>
	);
};
