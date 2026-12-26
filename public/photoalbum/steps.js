// Three-step mockups in /photoalbum/branding/: buttons marked data-go move between the steps.
// A file rather than an inline script, so the site's CSP needs no extra hash.
const steps = [...document.querySelectorAll('[data-step]')];
let current = 0;
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-go]');
  if (!button) return;
  current = (current + (button.dataset.go === 'next' ? 1 : steps.length - 1)) % steps.length;
  steps.forEach((step, i) => { step.hidden = i !== current; });
  // The clicked button is now hidden, so keep keyboard users where they were.
  steps[current].querySelector('[data-go]')?.focus({ preventScroll: true });
});
