// Keep the original date controls as the form's source of truth.
function localDay(date = new Date()) {
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10);
}

export function mountCalendar(form, iso = localDay) {
  const {date:start, returnDate:end} = form.elements;
  const anchor = start.closest('label');
  const single = !end;
  const inputs = [start,end].filter(Boolean);
  const prompt = single ? 'Choose your wedding date.' : 'Tap a day to choose your pickup.';
  const calendar = document.createElement('section');
  calendar.className = 'trip-calendar reservation-wide';
  calendar.setAttribute('aria-label', 'Choose rental dates');
  calendar.innerHTML = `
    <div class="trip-month">
      <button type="button" aria-label="Previous month">‹</button>
      <strong aria-live="polite"></strong>
      <button type="button" aria-label="Next month">›</button>
    </div>
    <div class="trip-grid" aria-hidden="true">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(s=>'<span>'+s+'</span>').join('')}</div>
    <div class="trip-grid trip-days"></div>
    <div class="trip-key"><span>Your dates</span><span>Unavailable</span><button type="button" hidden>Clear</button></div>
    <p role="status"></p>`;
  const [prev,next,clear] = calendar.querySelectorAll('button');
  const days = calendar.querySelector('.trip-days');
  const hint = calendar.querySelector('p');
  const parse = s => new Date(s+'T12:00:00');
  const label = s => parse(s).toLocaleDateString('en-US',{month:'short',day:'numeric'});
  const monthOf = d => new Date(d.getFullYear(),d.getMonth(),1,12);
  let month = monthOf(new Date());
  function render() {
    const today = iso();
    const a = start.value, b = end?.value || '';
    prev.disabled = month <= monthOf(new Date());
    clear.hidden = !a;
    calendar.querySelector('strong').textContent = month.toLocaleDateString('en-US',{month:'long',year:'numeric'});
    days.replaceChildren();
    for(let d=new Date(month); d.getMonth()===month.getMonth(); d.setDate(d.getDate()+1)) {
      const key=iso(d), btn=document.createElement('button');
      btn.type='button';
      btn.textContent=d.getDate();
      btn.dataset.day=key;
      btn.disabled=key<today;
      btn.setAttribute('aria-label',d.toLocaleDateString('en-US',{dateStyle:'full'}));
      btn.setAttribute('aria-pressed',String(key===a || key===b));
      if(key===today) btn.setAttribute('aria-current','date');
      if(key>a && a && key<b) btn.className='between';
      if(d.getDate()===1) btn.style.gridColumnStart=month.getDay()+1;
      days.append(btn);
    }
    hint.textContent = !a ? prompt : single ? 'Wedding date · '+label(a) : !b
      ? 'Pickup '+label(a)+(end.required?' · Choose a return date.':' · Add a return date or continue.')
      : 'Pickup '+label(a)+' · Return '+label(b);
  }
  function select(key) {
    if(key && key<iso()) return;
    if(single || !start.value || end.value || key<=start.value) {
      start.value=key;
      if(end) end.value='';
    } else end.value=key;
    for(const input of inputs) {
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
    }
    render();
    days.querySelector(key ? '[data-day="'+key+'"]' : ':enabled')?.focus({preventScroll:true});
  }
  days.onclick=e=>{if(e.target.dataset.day)select(e.target.dataset.day)};
  prev.onclick=()=>{month.setMonth(month.getMonth()-1);render()};
  next.onclick=()=>{month.setMonth(month.getMonth()+1);render()};
  clear.onclick=()=>{month=monthOf(new Date());select('')};
  function restore(){
    if(start.value<iso()) start.value='';
    if(end && (!start.value || end.value<=start.value)) end.value='';
    month=monthOf(start.value?parse(start.value):new Date());
    render();
  }
  restore();
  // Initial pageshow can arrive after the visitor has already changed months.
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
  form.addEventListener('reset',()=>queueMicrotask(restore));
  anchor.before(calendar);
  if(single) calendar.setAttribute('aria-label','Wedding date');
  function focusCalendar(){
    if(!start.value || !start.validity.valid) restore();
    hint.textContent=single ? prompt : start.value ? 'Choose a return date after pickup.' : 'Choose a pickup date to continue.';
    days.querySelector(':enabled')?.focus();
  }
  for(const input of inputs){
    input.closest('label').hidden=true;
    input.closest('label').classList.add('calendar-source');
    input.addEventListener('invalid',event=>{
      event.preventDefault();
      if(input===start || start.value) focusCalendar();
    });
    input.addEventListener('change',render);
  }
  return focusCalendar;
}
