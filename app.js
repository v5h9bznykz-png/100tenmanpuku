const STORAGE_KEY = 'hitokuchi-diary-v1';
const form = document.querySelector('#meal-form');
const entriesNode = document.querySelector('#entries');
const emptyNode = document.querySelector('#empty-state');
const dateInput = document.querySelector('#meal-date');
const criterionInputs = [...document.querySelectorAll('.criterion input')];
const ratingOutput = document.querySelector('#meal-rating');
const photoInput = document.querySelector('#meal-photo');
const photoPreview = document.querySelector('#photo-preview');
const photoPreviewWrap = document.querySelector('#photo-preview-wrap');
const photoPrompt = document.querySelector('#photo-prompt');
const wishlistForm = document.querySelector('#wishlist-form');
const wishlistItemsNode = document.querySelector('#wishlist-items');
const wishlistEmptyNode = document.querySelector('#wishlist-empty');
const today = new Date();
const localISO = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
dateInput.value = localISO(today);
document.querySelector('#today-date').textContent = new Intl.DateTimeFormat('ja-JP', {year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(today);

let meals = readMeals();
let wishlist = readWishlist();
let activeFilter = 'all';

function readWishlist() {
  try {
    const saved = JSON.parse(localStorage.getItem('hitokuchi-wishlist-v1') || '[]');
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.name === 'string') : [];
  } catch { return []; }
}
function saveWishlist() { localStorage.setItem('hitokuchi-wishlist-v1', JSON.stringify(wishlist)); }

function readMeals() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    const needsMigration = localStorage.getItem('hitokuchi-rating-100-migrated') !== 'yes';
    const result = Array.isArray(saved) ? saved.filter((meal) => meal && typeof meal.name === 'string' && Number(meal.rating) >= 0 && Number(meal.rating) <= 100).map((meal) => ({...meal, rating: needsMigration && Number(meal.rating) <= 5 ? Number(meal.rating) * 20 : Number(meal.rating)})) : [];
    if (needsMigration) localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    localStorage.setItem('hitokuchi-rating-100-migrated', 'yes');
    return result;
  } catch { return []; }
}
function saveMeals() { localStorage.setItem(STORAGE_KEY, JSON.stringify(meals)); }
function safeText(value) { return String(value ?? '').replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
function starsFor(score) { return score <= 50 ? 1 : score <= 85 ? 2 : 3; }
function formatDate(value) {
  const date = new Date(`${value}T12:00:00`);
  return {day: String(date.getDate()).padStart(2,'0'), month: new Intl.DateTimeFormat('ja-JP',{month:'short',weekday:'short'}).format(date)};
}
function render() {
  const visible = [...meals].filter((meal) => activeFilter === 'all' || Number(meal.rating) >= 86).sort((a,b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  entriesNode.innerHTML = visible.map((meal) => {
    const date = formatDate(meal.date);
    const criterionSummary = meal.criteria ? `<div class="criterion-summary">味 ${meal.criteria.taste} · 食感 ${meal.criteria.texture} · 見た目 ${meal.criteria.appearance} · 香り ${meal.criteria.aroma} · 満足感 ${meal.criteria.satisfaction}</div>` : '';
    const stars = starsFor(Number(meal.rating));
    const starDisplay = `<div class="entry-stars" aria-label="${stars}つ星">${Array.from({length:stars}, () => '<span class="earned-star">★</span>').join('')}<small>${stars}つ星</small></div>`;
    return `<article class="entry" data-entry-id="${safeText(meal.id)}"><div class="entry-body"><div class="entry-top"><h3 class="entry-title">${safeText(meal.name)}</h3><button class="delete-entry" type="button" data-delete="${safeText(meal.id)}" aria-label="${safeText(meal.name)}を削除">×</button></div>${meal.photo ? `<img class="entry-photo" src="${meal.photo}" alt="${safeText(meal.name)}の写真">` : ''}<div class="entry-date-line">${date.day} ${safeText(date.month)}</div>${meal.place ? `<div class="entry-place">⌖ ${safeText(meal.place)}</div>` : ''}<div class="entry-rating">${meal.rating}<small> / 100</small></div>${starDisplay}${criterionSummary}${meal.note ? `<p class="entry-note">${safeText(meal.note)}</p>` : ''}</div></article>`;
  }).join('');
  emptyNode.hidden = visible.length > 0;
  document.querySelector('#entry-total').textContent = `${meals.length}件`;
  const monthMeals = meals.filter((meal) => meal.date.slice(0,7) === localISO(today).slice(0,7));
  document.querySelector('#month-count').innerHTML = `${monthMeals.length}<span> 食</span>`;
  document.querySelector('#month-average').innerHTML = `${monthMeals.length ? (monthMeals.reduce((sum,meal) => sum + Number(meal.rating),0)/monthMeals.length).toFixed(1) : '—'}<span> / 100</span>`;
  document.querySelector('#summary-message').textContent = monthMeals.length ? `今月は${monthMeals.length}食を記録` : '今月の記録はまだありません';
  const featuredNode = document.querySelector('#featured-meal');
  const latestMeal = [...meals].sort((a,b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)[0];
  if (latestMeal) {
    const featuredDate = formatDate(latestMeal.date);
    const featuredStars = starsFor(Number(latestMeal.rating));
    const featuredImage = latestMeal.photo ? '<img class="featured-photo" src="' + safeText(latestMeal.photo) + '" alt="' + safeText(latestMeal.name) + 'の写真">' : '<div class="featured-placeholder"><span>写真はまだありません</span></div>';
    featuredNode.innerHTML = featuredImage + '<div class="featured-caption"><div><span class="featured-kicker">食べた日 · ' + featuredDate.day + ' ' + safeText(featuredDate.month) + '</span><h2>' + safeText(latestMeal.name) + '</h2>' + (latestMeal.place ? '<p>' + safeText(latestMeal.place) + '</p>' : '') + '</div><strong>' + latestMeal.rating + '<small> / 100</small><span class="featured-stars">' + '★'.repeat(featuredStars) + '</span></strong></div>';
  } else {
    featuredNode.innerHTML = '<div class="featured-placeholder"><p>食べたものを記録すると、ここに写真が出ます。</p></div>';
  }
  wishlistItemsNode.innerHTML = wishlist.map((item) => `<article class="wishlist-item"><span class="wish-bullet">☆</span><span class="wish-name">${safeText(item.name)}</span><button type="button" class="delete-entry" data-wish-delete="${safeText(item.id)}" aria-label="${safeText(item.name)}をリストから削除">×</button></article>`).join('');
  wishlistEmptyNode.hidden = wishlist.length > 0;
  document.querySelector('#wish-total').textContent = `${wishlist.length}件`;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const photoFile = data.get('photo');
  const criteria = Object.fromEntries(['taste','texture','appearance','aroma','satisfaction'].map((key) => [key, Number(data.get(key))]));
  const rating = Object.values(criteria).reduce((sum, score) => sum + score, 0);
  const meal = {id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name: data.get('name').trim(), date: data.get('date'), place: data.get('place').trim(), rating, stars: starsFor(rating), criteria, note: data.get('note').trim(), photo: photoFile?.size ? await compressPhoto(photoFile) : '', createdAt: Date.now()};
  if (!meal.name || !meal.date || !Number.isFinite(meal.rating) || meal.rating < 0 || meal.rating > 100) return;
  const originRect = form.querySelector('.submit-button').getBoundingClientRect();
  const origin = {x: originRect.left + originRect.width / 2 + window.scrollX, y: originRect.top + originRect.height / 2 + window.scrollY};
  meals.push(meal);
  saveMeals();
  activeFilter = 'all';
  document.querySelectorAll('.filter').forEach((button) => button.classList.toggle('active', button.dataset.filter === 'all'));
  form.reset();
  dateInput.value = localISO(today);
  criterionInputs.forEach((input) => { input.value = '16'; });
  updateTotal();
  photoPreviewWrap.hidden = true;
  photoPreview.removeAttribute('src');
  photoPrompt.innerHTML = '写真を選ぶ <small>JPG・PNGなど</small>';
  render();
  animateStarsToEntry(meal, origin);
});

function animateStarsToEntry(meal, origin) {
  const card = [...entriesNode.querySelectorAll('[data-entry-id]')].find((entry) => entry.dataset.entryId === meal.id);
  const target = card?.querySelector('.entry-stars');
  if (!card || !target) return;
  const targetRect = target.getBoundingClientRect();
  const destination = {x: targetRect.left + targetRect.width / 2 + window.scrollX, y: targetRect.top + targetRect.height / 2 + window.scrollY};
  document.querySelector('#star-announcement').textContent = `${meal.rating}点、${meal.stars}つ星を獲得しました。記録に追加しました。`;
  const flightLength = Math.max(1, Math.hypot(destination.x - origin.x, destination.y - origin.y));
  const perpendicular = {x: -(destination.y - origin.y) / flightLength, y: (destination.x - origin.x) / flightLength};
  for (let index = 0; index < meal.stars; index += 1) {
    const particle = document.createElement('span');
    particle.className = 'flying-star';
    particle.innerHTML = '<span class="flight-core">★</span><span class="flight-spark">✦</span>';
    particle.setAttribute('aria-hidden', 'true');
    particle.style.left = `${origin.x}px`;
    particle.style.top = `${origin.y}px`;
    document.body.append(particle);
    const fan = index - (meal.stars - 1) / 2;
    const dx = destination.x + fan * 22 - origin.x;
    const dy = destination.y - origin.y;
    const arc = fan * 42;
    particle.animate([
      {transform:'translate(-50%,-50%) scale(.05) rotate(-80deg)',opacity:0,offset:0},
      {transform:`translate(calc(-50% + ${fan * 12}px),calc(-50% - 42px)) scale(1.9) rotate(90deg)`,opacity:1,offset:.13,easing:'cubic-bezier(.15,1.7,.3,1)'},
      {transform:`translate(calc(-50% + ${dx * .28 + perpendicular.x * arc}px),calc(-50% + ${dy * .28 + perpendicular.y * arc - 95}px)) scale(1.3) rotate(280deg)`,opacity:1,offset:.39},
      {transform:`translate(calc(-50% + ${dx * .67 - perpendicular.x * arc * .45}px),calc(-50% + ${dy * .67 - perpendicular.y * arc * .45 - 38}px)) scale(1.05) rotate(500deg)`,opacity:1,offset:.68},
      {transform:`translate(calc(-50% + ${dx * .91 + perpendicular.x * 12}px),calc(-50% + ${dy * .91 + perpendicular.y * 12 - 14}px)) scale(1.45) rotate(670deg)`,opacity:1,offset:.88},
      {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.5) rotate(760deg)`,opacity:0,offset:1}
    ], {duration:1450,delay:index*170,easing:'cubic-bezier(.35,0,.2,1)',fill:'forwards'}).finished.finally(() => particle.remove());
  }
  target.classList.remove('is-awarded');
  void target.offsetWidth;
  target.classList.add('is-awarded');
  card.scrollIntoView({behavior:'smooth',block:'center'});
}

criterionInputs.forEach((input) => input.addEventListener('input', updateTotal));
function updateTotal() {
  ratingOutput.value = criterionInputs.reduce((sum, input) => sum + (Number(input.value) || 0), 0);
}
photoInput.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (!file) return;
  photoPreview.src = URL.createObjectURL(file);
  photoPreviewWrap.hidden = false;
  photoPrompt.textContent = file.name;
});

document.querySelector('#remove-photo').addEventListener('click', () => {
  photoInput.value = '';
  photoPreview.removeAttribute('src');
  photoPreviewWrap.hidden = true;
  photoPrompt.innerHTML = '写真を選ぶ <small>JPG・PNGなど</small>';
});

function compressPhoto(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const source = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(source);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    };
    image.onerror = () => { URL.revokeObjectURL(source); reject(new Error('画像を読み込めませんでした')); };
    image.src = source;
  });
}

document.querySelectorAll('.filter').forEach((button) => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll('.filter').forEach((item) => item.classList.toggle('active', item === button));
  render();
}));

entriesNode.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  meals = meals.filter((meal) => meal.id !== button.dataset.delete);
  saveMeals();
  render();
});

render();

wishlistForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(wishlistForm);
  const name = String(data.get('name') || '').trim();
  if (!name) return;
  wishlist.unshift({id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name});
  saveWishlist();
  wishlistForm.reset();
  render();
  document.querySelector('#wish-name').focus();
});

wishlistItemsNode.addEventListener('click', (event) => {
  const button = event.target.closest('[data-wish-delete]');
  if (!button) return;
  wishlist = wishlist.filter((item) => item.id !== button.dataset.wishDelete);
  saveWishlist();
  render();
});
