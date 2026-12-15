// Un solo lugar donde se registra GSAP y sus plugins (todos gratuitos desde GSAP 3.13).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { Draggable } from 'gsap/Draggable';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, Draggable);

export { gsap, ScrollTrigger, SplitText, Draggable };

export const movimientoReducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const esCelular = () => window.matchMedia('(max-width: 63.99rem)').matches;
