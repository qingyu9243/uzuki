const bar = document.querySelector('.filter-bar');
bar.hidden = false;
const buttons = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('.crystal-card')];
const languages = [...document.querySelectorAll('[data-language]')];

function applyFilter(value, updateURL = false) {
  const filter = buttons.some(button => button.dataset.filter === value) ? value : 'all';
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  let count = 0;
  cards.forEach(card => {
    card.hidden = filter !== 'all' && card.dataset.color !== filter;
    if (!card.hidden) count++;
  });
  document.querySelector('#result-count').textContent = `${String(count).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
  languages.forEach(link => {
    const target = new URL(link.href);
    if (filter === 'all') target.searchParams.delete('color');
    else target.searchParams.set('color', filter);
    target.hash = window.location.hash;
    link.href = target.href;
  });
  if (updateURL) {
    const url = new URL(window.location.href);
    if (filter === 'all') url.searchParams.delete('color');
    else url.searchParams.set('color', filter);
    window.history.replaceState(null, '', url);
  }
}
function restoreFilter() {
  applyFilter(new URLSearchParams(window.location.search).get('color'));
}
buttons.forEach(button => button.addEventListener('click', () => applyFilter(button.dataset.filter, true)));
window.addEventListener('popstate', restoreFilter);
window.addEventListener('hashchange', restoreFilter);
restoreFilter();
