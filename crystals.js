const buttons = [...document.querySelectorAll('[data-filter]')];
const categoryButtons = [...document.querySelectorAll('.category-filters [data-category]')];
const cards = [...document.querySelectorAll('.crystal-card')];
const languages = [...document.querySelectorAll('[data-language]')];
const search = document.querySelector('#material-search');
const empty = document.querySelector('#empty-results');
const reset = document.querySelector('#reset-filters');
const normalise = value => value.normalize('NFKC').toLocaleLowerCase().replace(/[’‘]/g, "'").trim();
let state = { color: 'all', category: 'all', query: '' };

function paramsForState(url) {
  for (const [key, value] of [['color', state.color], ['category', state.category], ['q', state.query]]) {
    if (!value || (key !== 'q' && value === 'all')) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  return url;
}
function syncLinks() {
  languages.forEach(link => {
    const target = paramsForState(new URL(link.href));
    target.hash = window.location.hash;
    link.href = target.href;
  });
  document.querySelectorAll('.entry-link').forEach(link => {
    const target = paramsForState(new URL(link.href));
    link.href = target.href;
  });
}
function applyFilters(updateURL = false) {
  const terms = normalise(state.query).split(/\s+/).filter(Boolean);
  let count = 0;
  cards.forEach(card => {
    const matchesColor = state.color === 'all' || card.dataset.color.split(' ').includes(state.color);
    const matchesCategory = state.category === 'all' || card.dataset.category === state.category;
    const haystack = normalise(card.dataset.search);
    card.hidden = !(matchesColor && matchesCategory && terms.every(term => haystack.includes(term)));
    if (!card.hidden) count++;
  });
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === state.color)));
  categoryButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === state.category)));
  document.querySelector('#result-count').textContent = `${String(count).padStart(2,'0')} / ${cards.length}`;
  empty.hidden = count !== 0;
  if (updateURL) window.history.replaceState(null, '', paramsForState(new URL(window.location.href)));
  syncLinks();
}
function restoreState() {
  const params = new URLSearchParams(window.location.search);
  state = {
    color: buttons.some(button => button.dataset.filter === params.get('color')) ? params.get('color') : 'all',
    category: categoryButtons.some(button => button.dataset.category === params.get('category')) ? params.get('category') : 'all',
    query: params.get('q') || '',
  };
  search.value = state.query;
  applyFilters();
}
buttons.forEach(button => button.addEventListener('click', () => { state.color = button.dataset.filter; applyFilters(true); }));
categoryButtons.forEach(button => button.addEventListener('click', () => { state.category = button.dataset.category; applyFilters(true); }));
search.addEventListener('input', () => { state.query = search.value; applyFilters(true); });
reset.addEventListener('click', () => {
  state = { color:'all', category:'all', query:'' };
  search.value = '';
  applyFilters(true);
  search.focus();
});
window.addEventListener('popstate', restoreState);
window.addEventListener('hashchange', syncLinks);
restoreState();
document.querySelector('.filter-bar').hidden = false;
document.querySelector('.catalog-controls').hidden = false;
