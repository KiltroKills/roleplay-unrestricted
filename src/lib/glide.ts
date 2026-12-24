const GLIDE = 'glide';

/** Lets something that was put elsewhere in the page glide there. */
export function glide(el: HTMLElement, keyframes: Keyframe[], duration = 200) {
  el.animate(keyframes, { id: GLIDE, duration, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
}

/**
 * Takes off whatever still moves these, so that they are where they belong and can be measured there. That is a glide
 * that is not over yet, or what is left of a drag: the browser can work out the styles of a page that is only half
 * updated, as when the card with the focus is put elsewhere in it, and then starts the transition of a drag that is over.
 */
export function settle(els: HTMLElement[]) {
  const moving = els.flatMap((el) => el.getAnimations());
  for (const one of moving) {
    if (one.id === GLIDE || (one instanceof CSSTransition && one.transitionProperty === 'translate')) one.cancel();
  }
}
