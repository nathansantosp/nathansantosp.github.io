/*
 * Fundo em halftone de um bloco inteiro (HalftoneField.astro; pedido do Nathan): a grade
 * de pontos da hero e da foto do Sobre (halftone.ts), com o ponto crescendo num degradê
 * radial que ocupa o bloco todo, do centro (--field-x, --field-y) ao canto mais distante.
 *
 * Desenhado uma vez num canvas, perto da tela; de novo só se o tamanho ou o tema mudar.
 */
import { canvasContext, forEachDot, halftonePitch, lattice } from './halftone';

/** Raio máximo do ponto, em frações do passo. */
const MAX = 0.5;
/** Abaixo disso (px), o ponto não é desenhado. */
const MIN_RADIUS = 0.2;

export function setupHalftoneField(canvas: HTMLCanvasElement): void {
  let near = false;

  const draw = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!near || !width || !height) return;
    const style = getComputedStyle(canvas);
    const context = canvasContext(canvas, width, height);
    if (!context) return;
    const at = (name: string) => (Number.parseFloat(style.getPropertyValue(name)) || 0) / 100;
    const cx = width * at('--field-x');
    const cy = height * at('--field-y');
    const reach = Math.hypot(Math.max(cx, width - cx), Math.max(cy, height - cy));
    const pitch = halftonePitch(style);
    context.fillStyle = style.color;
    context.beginPath();
    forEachDot(lattice(width, height, pitch), (x, y) => {
      const radius = pitch * MAX * (1 - Math.hypot(x - cx, y - cy) / reach);
      if (radius < MIN_RADIUS) return;
      context.moveTo(x + radius, y);
      context.arc(x, y, radius, 0, Math.PI * 2);
    });
    context.fill();
  };

  new ResizeObserver(draw).observe(canvas);
  document.addEventListener('theme:change', draw);
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      near = true;
      seen.disconnect();
      draw();
    },
    { rootMargin: '100%' },
  );
  // Numa faixa horizontal, a seção recorta os cartões de fora da tela e o observador não
  // os vê chegar: aí vale a faixa inteira, e todos são desenhados antes do scroll dela.
  seen.observe(canvas.closest('.case-strip') ?? canvas);
}
