// Prima del rendering: evita il lampeggio del tema opposto. Nessuna chiamata di rete.
(() => {
  let saved = null;
  try {
    saved = localStorage.getItem('psykeverse-theme');
  } catch {}
  const ids = [
    'solarized',
    'snow-storm',
    'simple-light',
    'high-contrast',
    'polar-night',
    'dracula',
    'simple-dark',
    'high-darkstrast',
  ];
  const id = ids.includes(saved)
    ? saved
    : matchMedia('(prefers-color-scheme: dark)').matches
      ? 'polar-night'
      : 'solarized';
  // Avviso privacy già visionato: nascosto subito, senza comparire per un istante.
  try {
    if (localStorage.getItem('privacy_informative') === 'true')
      document.documentElement.dataset.privacySeen = 'true';
  } catch {}

  document.documentElement.dataset.theme = id;
  document.documentElement.style.colorScheme = ids.indexOf(id) < 4 ? 'light' : 'dark';
})();
