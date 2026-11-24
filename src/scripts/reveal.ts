export function initReveal(): void {
  const elements = document.querySelectorAll<HTMLElement>('.reveal');
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    elements.forEach((el) => el.classList.add('in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0 },
  );

  elements.forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('in');
    } else {
      io.observe(el);
    }
  });

  requestAnimationFrame(() => {
    document.querySelectorAll<HTMLElement>('.reveal:not(.in)').forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add('in');
      }
    });
  });
}
