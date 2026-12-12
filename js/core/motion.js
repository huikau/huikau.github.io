// Reduced-motion flag and the visibility gate every animation loop uses.
export const motion = {
  reduced: !!(globalThis.matchMedia && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches),

  /**
   * Call start() while `el` is on screen AND the tab is visible, stop() otherwise.
   * Returns a function that removes the observers.
   */
  onVisible(el, start, stop) {
    let inView = true, running = null;
    const update = () => {
      const want = inView && !document.hidden;
      if (want === running) return;
      running = want;
      if (want) start(); else stop();
    };
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; update(); });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }
};

// Start gently, accelerate through the dive and brake in the final quarter.
export function passage(u) {
  return u < .75 ? u*u/.75 : 1 - (1-u)**2/.25;
}

export function initSectionLinks() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let frame;
  const cancel = () => cancelAnimationFrame(frame);
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown", "popstate", "pagehide"]) {
    window.addEventListener(type, cancel, { passive: true, capture: true });
  }
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.target || link.hasAttribute("download") || event.defaultPrevented ||
        event.button || event.altKey || event.metaKey || event.shiftKey || event.ctrlKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    cancel();
    if (reduced.matches) return; // retain native fragment navigation
    event.preventDefault();
    const start = scrollY;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const dest = Math.max(0, Math.min(document.documentElement.scrollHeight-innerHeight,
      target.getBoundingClientRect().top + start - margin));
    const distance = dest-start;
    const duration = Math.min(1550, 440 + Math.sqrt(Math.abs(distance))*19);
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    let begin;
    function travel(now) {
      begin ??= now;
      const u = reduced.matches || Math.abs(distance)<2 ? 1 : Math.min(1,(now-begin)/duration);
      window.scrollTo(0, start+distance*passage(u));
      if (u<1) { frame=requestAnimationFrame(travel); return; }
      const added = !target.hasAttribute("tabindex");
      if (added) target.tabIndex=-1;
      target.focus({preventScroll:true});
      if (added) target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    frame=requestAnimationFrame(travel);
  });
}
