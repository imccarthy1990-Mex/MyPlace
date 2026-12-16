import {loadFont} from '@remotion/fonts';
import {Easing, interpolate, staticFile} from 'remotion';

// Fonts ship in public/fonts (Fraunces and DM Sans, both SIL Open Font License) so renders never depend on the network.
loadFont({family: 'Fraunces', url: staticFile('fonts/fraunces.woff2'), weight: '100 900', style: 'normal'});
loadFont({family: 'Fraunces', url: staticFile('fonts/fraunces-italic.woff2'), weight: '100 900', style: 'italic'});
loadFont({family: 'DM Sans', url: staticFile('fonts/dmsans.woff2'), weight: '100 1000', style: 'normal'});
export const serif = 'Fraunces, serif';
export const sans = '"DM Sans", sans-serif';


export const C = {
	cream: '#F3EDE3',
	paper: '#EAE0CF',
	terra: '#B5532F',
	ink: '#2B2420',
	green: '#3F7D6B',
	gold: '#E8CB7A',
};

export const ease = Easing.bezier(0.16, 1, 0.3, 1);

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// 0 → 1 over [start, start + dur] frames, eased.
export const prog = (frame: number, start: number, dur = 18) =>
	interpolate(frame, [start, start + dur], [0, 1], {...clamp, easing: ease});

// Fade-and-rise entrance used by every text block.
export const rise = (frame: number, start: number, dist = 60, dur = 20) => {
	const p = prog(frame, start, dur);
	return {opacity: p, translate: `0px ${(1 - p) * dist}px`};
};

export const money = (n: number) =>
	'$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
