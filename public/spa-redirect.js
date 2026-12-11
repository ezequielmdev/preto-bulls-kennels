// Restaura rotas amigáveis redirecionadas pelo public/404.html no GitHub Pages.
// Valida estritamente que o caminho é relativo à mesma origem (prevenção contra Open Redirect).
(function () {
  var search = window.location.search;
  if (!search || search.indexOf('?p=') !== 0) {
    return;
  }
  try {
    var params = new URLSearchParams(search);
    var encodedPath = params.get('p');
    if (!encodedPath) return;
    var decoded = decodeURIComponent(encodedPath);
    // Bloqueia URLs absolutas, protocol-relative (//) ou javascript:
    if (
      !decoded.startsWith('/') ||
      decoded.startsWith('//') ||
      decoded.includes('://') ||
      decoded.toLowerCase().includes('javascript:')
    ) {
      return;
    }
    var base = window.location.pathname.replace(/\/$/, '');
    var target = (base + decoded).replace(/\/{2,}/g, '/');
    window.history.replaceState(null, '', target + window.location.hash);
  } catch {
    // Ignora parâmetros malformados com segurança
  }
})();
