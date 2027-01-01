const panel = document.querySelector('[data-mileage-estimate]');
if (panel) {
  const select = panel.querySelector('select');
  const distance = panel.querySelector('input');
  const total = panel.querySelector('output');
  const detail = panel.querySelector('[data-equation]');
  const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0});
  function refresh() {
    const option = select.selectedOptions[0];
    const {rate, included, price} = option.dataset;
    panel.querySelector('a').textContent = 'View ' + option.textContent + ' →';
    panel.querySelector('a').href = '/cars/' + option.value;
    const miles = distance.valueAsNumber;
    if (!distance.validity.valid || !Number.isFinite(miles)) {
      total.textContent = '—';
      detail.textContent = 'Enter a whole number from 0 to 2,000 miles.';
      return;
    }
    const over = Math.max(0, miles - Number(included));
    total.textContent = money.format(Number(price) + over * Number(rate));
    detail.textContent = `${money.format(price)} base · ${included} miles included · ${over} extra × ${money.format(rate)} = ${money.format(over * rate)} extra`;
  }
  panel.addEventListener('input',refresh);
  window.addEventListener('pageshow',refresh);
  refresh();
  panel.hidden = false;
}
