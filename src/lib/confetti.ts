/**
 * Envoltorio de canvas-confetti: idéntico al original, salvo que con el
 * "Modo ligero" activo no dibuja nada.
 */
import realConfetti from 'canvas-confetti';
import { isLightMode } from '@/lib/lightMode';

type ConfettiOptions = Parameters<typeof realConfetti>[0];

const confetti = (options?: ConfettiOptions) => (isLightMode() ? null : realConfetti(options));

export default confetti;
