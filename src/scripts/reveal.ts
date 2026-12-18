/*
 * Entrada discreta dos blocos da página de case (etapa 5a, sugestão): cada
 * [data-reveal] sobe --enter-distance e aparece em --enter-duration quando
 * chega na tela, uma vez só, como o big number (D48). O estado inicial e a
 * transição são do CSS (src/styles/reveal.css), só com transform e opacity, e
 * só existem com JavaScript e sem movimento reduzido: aqui o script só marca
 * .is-in. Nada é medido no scroll (IntersectionObserver).
 *
 * O deslocamento é transform (e não translate): o fundo de grid desconta o
 * transform ao medir as bordas dos blocos, então as linhas ficam no lugar de
 * repouso mesmo antes da entrada.
 */
export function setupReveal(root: ParentNode = document): void {
  const items = root.querySelectorAll<HTMLElement>('[data-reveal]');
  if (items.length === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    },
    // Entra um pouco antes de chegar ao pé da tela, para não aparecer vazio.
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );

  for (const item of items) observer.observe(item);
}
