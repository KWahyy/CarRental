import { rentalEstimate, estimateNote } from './rental-estimate.js';
import {setDeliveryArea} from './rental-search.js';
import { mountCalendar } from './reservation-calendar.js';
import { fleet, formatPrice } from './live-fleet.js';
import {partnerTerms} from './partner-terms.js';
function addHandoff(form, city) {
  const input = form.elements.deliveryLocation;
  const label = input.closest('label');
  const choice = form.ownerDocument.createElement('fieldset');
  choice.className = 'handoff-choice';
  choice.innerHTML = `<legend>How would you like to get the car?</legend>
    <div><label><input type="radio" name="handoff" value="pickup" required>Irvine pickup</label>
    <label><input type="radio" name="handoff" value="delivery" required>Delivery</label></div>
    <p hidden>By appointment at 212 Technology Drive, Unit K, Irvine, CA 92618.</p>`;
  label.before(choice);
  input.removeAttribute('list');
  label.querySelector('span').textContent = (form.dataset.region ? form.dataset.region+' · ' : '')+'Delivery city or ZIP';
  if (!form.dataset.region) input.placeholder = 'City or ZIP code';
  let delivery = input.value === 'Irvine pickup' ? '' : input.value;
  const method = form.elements.handoff;
  if (input.value === 'Irvine pickup') method.value = 'pickup';
  else if (city || delivery) method.value = 'delivery';
  function update() {
    const pickup = method.value === 'pickup';
    choice.querySelector('p').hidden = !pickup;
    label.hidden = method.value !== 'delivery';
    input.required = !label.hidden;
    input.value = pickup ? 'Irvine pickup' : delivery;
    input.setCustomValidity('');
    if (!label.hidden && delivery) input.dispatchEvent(new Event('input'));
  }
  input.addEventListener('input', () => {
    delivery = input.value;
    if (!delivery.trim() || /^irvine pickup$/i.test(delivery.trim())) input.setCustomValidity('Enter your delivery city or ZIP code.');
    else if (!form.dataset.region) input.setCustomValidity('');
  });
  choice.addEventListener('change', update);
  form.addEventListener('reset',()=>queueMicrotask(()=>{delivery='';update();}));
  update();
}

export function initBookingDialog(car, doc = document) {
  const request = doc.querySelector('#vehicle-request');
  if (!request || doc.querySelector('.booking-page-layout')) return;
  const bookingPage = doc.body.hasAttribute('data-booking-page');
  const destination = new URL('/booking', doc.defaultView.location.origin);
  destination.search = doc.defaultView.location.search;
  destination.searchParams.set('vehicle', car.slug);
  destination.searchParams.delete('preview');
  if (!bookingPage && !destination.searchParams.has('city') && doc.referrer) {
    const from = new URL(doc.referrer);
    const cities = new Map([
      ['/ferrari-la', 'Los Angeles'],
      ['/lamborghini-la', 'Los Angeles'],
      ['/san-diego-sports-cars', 'San Diego'],
    ]);
    const city = cities.get(from.pathname);
    if (city && from.origin === destination.origin) destination.searchParams.set('city', city);
  }
  if (!bookingPage) {
    const launch = doc.createElement('div');
    launch.className = 'booking-launch';
    launch.id = 'reserve-dates';
    launch.innerHTML = `
      <div class="reserve-price"><h2>Reserve this car</h2>
        <div>From <strong></strong> / day</div>
      </div>
      <dl class="reserve-facts">
        <div><dt>Included mileage</dt><dd></dd></div>
        <div><dt>Extra mile</dt><dd></dd></div>
        <div><dt>Refundable hold</dt><dd></dd></div>
      </dl>
      <p class="reserve-handoff">Irvine pickup by appointment or delivery by arrangement.</p>
      <a data-start>Start reservation</a>
      <a class="reserve-quote">Get a custom quote</a>
      <a class="reserve-phone" href="tel:+19496200024">
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5 3h4l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c0 2-2 3-5 2C9 19 5 15 3 8 2 5 3 3 5 3Z"/></svg>
        (949) 620-0024
      </a>
      <div class="reserve-dates-title">Rental dates <span>Return optional</span></div>
      <form><label>Pickup<input type="date" name="date"></label><label>Return<input type="date" name="returnDate"></label></form>
      <a data-start>Start reservation</a>
      <p class="reserve-note">No payment now. We’ll confirm availability, delivery fees, the final price and deposit terms before you pay.</p>`;
    if (car.price) launch.querySelector('strong').textContent = formatPrice(car.price);
    else launch.querySelector('.reserve-price div').textContent = 'Rate on request';
    if (car.price) launch.querySelector('.reserve-price div').append(' · 1–2 days');
    const terms = partnerTerms(car.slug);
    const facts = launch.querySelectorAll('.reserve-facts dd');
    facts[0].textContent = /\d/.test(car.mileage || '') ? car.mileage : 'Confirm with quote';
    facts[1].textContent = '$' + (terms?.extra ?? 5);
    facts[2].textContent = 'From ' + (terms?.deposit ?? '$1,000');
    request.replaceWith(launch);
    const dates = launch.querySelector('form');
    dates.elements.date.value = destination.searchParams.get('pickup') || '';
    dates.elements.returnDate.value = destination.searchParams.get('return') || '';
    const focusDates = mountCalendar(dates);
    const links = [...launch.querySelectorAll('[data-start]'), ...doc.querySelectorAll('a[href="#vehicle-request"]')];
    function updateLinks() {
      for (const [key, input] of [['pickup', dates.elements.date], ['return', dates.elements.returnDate]]) {
        if (input.value) destination.searchParams.set(key, input.value);
        else destination.searchParams.delete(key);
      }
      const pickup = dates.elements.date.value;
      const end = dates.elements.returnDate.value;
      launch.querySelector('.reserve-note').textContent = pickup && end
        ? rentalEstimate(car,pickup,end)+'. '+estimateNote
        : 'No payment now. We’ll confirm availability, delivery fees, the final price and deposit terms before you pay.';
      const quote = [car.name, pickup, end].filter(Boolean).join(' · ');
      launch.querySelector('.reserve-quote').href = 'mailto:contact@prestigeluxor.com?subject=' + encodeURIComponent('Custom quote request · ' + quote);
      links.forEach(link => { link.href = pickup ? destination.pathname + destination.search : '#reserve-dates'; });
    }
    links.forEach(link => link.addEventListener('click', event => {
      if (dates.elements.date.value) return;
      event.preventDefault();
      focusDates();
      dates.scrollIntoView({block:'center'});
    }));
    dates.addEventListener('change', updateLinks);
    doc.defaultView.addEventListener('pageshow', event => {
      if (event.persisted) updateLinks();
    });
    updateLinks();
    const style = doc.createElement('link'); style.rel='stylesheet'; style.href='/src/booking-dialog.css'; doc.head.append(style);
    return;
  }
  const style = doc.createElement('link');
  style.rel = 'stylesheet'; style.href = '/src/booking-dialog.css'; doc.head.append(style);
  const dialog = doc.createElement('section');
  dialog.className = 'booking-dialog booking-page-layout';
  dialog.setAttribute('aria-labelledby', 'booking-dialog-title');
  const launch = doc.createElement('div');
  launch.className = 'booking-launch';
  launch.innerHTML = '<p>YOUR NEXT DRIVE</p><h2>Make it yours.</h2><p>Choose your dates. We’ll handle the details.</p><a href="#vehicle-request">Start reservation <span aria-hidden="true">↗</span></a>';
  request.replaceWith(launch);
  launch.after(dialog);
  const close = doc.createElement('button'); close.type = 'button'; close.className = 'booking-dialog-close'; close.textContent = '×'; close.setAttribute('aria-label', 'Close booking');
  const heading = request.querySelector('h2'); heading.id = 'booking-dialog-title'; heading.textContent = 'Book your drive.';
  const vehicle = doc.createElement('p'); vehicle.className = 'booking-dialog-car'; vehicle.textContent = car.name; heading.after(vehicle);
  const intro = vehicle.nextElementSibling;
  if (intro?.tagName === 'P') intro.textContent = 'Choose your dates and where to meet. Your concierge will personally finalize your booking.';
  const visual = doc.createElement('section');
  visual.className = 'booking-dialog-visual';
  const image = doc.createElement('img');
  const galleryImage = doc.querySelector('[data-gallery-main]');
  image.src = galleryImage?.currentSrc || galleryImage?.src || car.image || '';
  image.alt = car.name;
  const caption = doc.createElement('div'); caption.className = 'booking-dialog-caption';
  const brand = doc.createElement('p'); brand.textContent = 'PRESTIGE LUXOR / PRIVATE COLLECTION';
  const name = doc.createElement('h3'); name.textContent = car.name;
  const note = doc.createElement('p'); note.textContent = 'An exceptional car. A personal experience.';
  caption.append(brand, name, note); visual.append(image, caption);
  const steps = doc.createElement('div'); steps.className = 'booking-dialog-progress';
  steps.setAttribute('aria-label', 'Booking steps');
  steps.innerHTML = '<span><b>01</b> Your trip</span><span><b>02</b> Your details</span>';
  request.querySelector('form').before(steps);
  const form = request.querySelector('form');
  const city = (destination.searchParams.get('deliveryCity') || destination.searchParams.get('city'))?.trim();
  setDeliveryArea(form,city);
  for (const fieldName of ['date', 'returnDate']) {
    const input = form.elements[fieldName];
    const existing = input.value;
    const label = input.closest('label').querySelector(':scope > span');
    label.firstChild.textContent = fieldName === 'date' ? 'Pickup date' : 'Return date ';

    input.type = 'date'; input.value = existing.slice(0,10); input.min = input.min.slice(0,10);
    const control = input.parentElement; control.classList.add('booking-calendar-control');
    const display = control.querySelector('.vehicle-date-placeholder');
    const sync = () => {
      display.textContent = input.value ? new Date(input.value + 'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}) : 'Select date';
      control.classList.toggle('has-date',Boolean(input.value));
    };
    input.addEventListener('change',sync);
    input.addEventListener('click',()=>{try{input.showPicker?.();}catch{ /* Native control remains usable. */ }});
    sync();
  }
  const details = form.querySelector('[data-request-step="details"]');
  const summary = doc.createElement('p');
  summary.className = 'reserved-dates';
  details.querySelector('.vehicle-request-step-heading').after(summary, form.elements.deliveryLocation.closest('label'));
  addHandoff(form, city);
  const estimate = doc.createElement('p');
  estimate.className='reserved-dates';
  summary.after(estimate);
  function updateSummary() {
    estimate.textContent=rentalEstimate(car,form.elements.date.value,form.elements.returnDate.value)+'. '+estimateNote;
    const format = value => new Date(value+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
    summary.textContent = [form.elements.date.value,form.elements.returnDate.value].filter(Boolean).map(format).join(' – ');
  }
  form.addEventListener('change',updateSummary);
  updateSummary();
  const start = form.elements.date, end = form.elements.returnDate;
  if (start.value && start.validity.valid && end.validity.valid && (!end.value || end.value > start.value)) {
    form.classList.add('show-details');
  }
  vehicle.remove();
  request.querySelector('.eyebrow').textContent = 'YOUR RESERVATION';
  heading.textContent = 'A drive to remember.';
  if (intro?.tagName === 'P') intro.textContent = 'After we check your dates, we’ll call you to confirm availability and the final price before you pay.';
  dialog.append(close, visual, request);
  close.remove();
  const back = doc.createElement('a'); back.className = 'booking-page-back';
  back.href = '/cars/' + encodeURIComponent(car.slug); back.textContent = '← Back to vehicle';
  const main = doc.querySelector('[data-vehicle-page]');
  main.replaceChildren(back, dialog);
  const tokens = value => new Set(String(value || '').toLowerCase().split(/\s+/));
  const category = tokens(car.category);
  const alternatives = fleet.filter(item => item.slug !== car.slug && item.image && item.active !== false)
    .map(item => ({item, score: [...tokens(item.category)].filter(token => category.has(token)).length * 3 + (item.make === car.make ? 2 : 0)}))
    .sort((a,b) => b.score - a.score || Math.abs(a.item.price - car.price) - Math.abs(b.item.price - car.price))
    .slice(0,3).map(entry => entry.item);
  if (alternatives.length) {
    const section = doc.createElement('section'); section.className = 'booking-similar'; section.setAttribute('aria-labelledby','booking-similar-title');
    section.innerHTML = '<div class="booking-similar-heading"><div><p>EXPLORE YOUR OPTIONS</p><h2 id="booking-similar-title">Another way to arrive.</h2></div><a href="/fleet">View the collection ↗</a></div><div class="booking-similar-grid"></div>';
    const grid = section.querySelector('.booking-similar-grid');
    for (const item of alternatives) {
      const link = doc.createElement('a'); link.className = 'booking-similar-card';
      const url = new URL('/booking', doc.defaultView.location.origin); url.search = doc.defaultView.location.search; url.searchParams.set('vehicle',item.slug); link.href = url.pathname + url.search;
      const photo = doc.createElement('img'); photo.src = item.image; photo.alt = item.name; photo.loading = 'lazy'; photo.width = 640; photo.height = 420;
      const detail = doc.createElement('div');
      const label = doc.createElement('p'); label.textContent = item.categoryLabel || item.make;
      const title = doc.createElement('h3'); title.textContent = item.name.replace(/^\d{4}\s+/, '');
      const rate = doc.createElement('span'); rate.textContent = item.price ? 'From ' + formatPrice(item.price) + ' / day' : 'Rate confirmed personally';
      const action = doc.createElement('strong'); action.textContent = 'Book this vehicle ↗';
      detail.append(label,title,rate,action); link.append(photo,detail); grid.append(link);
    }
    main.append(section);
  }
  doc.title = 'Book ' + car.name + ' | Prestige Luxor';
}
