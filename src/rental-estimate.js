import {partnerTerms} from './partner-terms.js';

const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
export function tierRate(car,low,high) {
  const match=(car.tags||[]).map(tag=>String(tag).match(/^\$([\d,]+)(?:\.00)?\s+(\d+)\s*[–—-]\s*(\d+)\s*days?/i))
    .find(m=>m && Number(m[2])===low && Number(m[3])===high);
  return match ? Number(match[1].replaceAll(',','')) : 0;
}

export function rentalEstimate(car,start,end) {
  if (!car) return '';
  const days=(Date.parse(end)-Date.parse(start))/86400000;
  const known=Number.isInteger(days)&&days>0;
  const rate=!known||days<=2?Number(car.price):days<=5?tierRate(car,3,5):days<=7?tierRate(car,6,7):0;
  if (!(rate>0)) return 'Confirm rate for your dates';
  if (!known) return 'From '+usd.format(rate)+'/day';
  return 'Estimated base total '+usd.format(rate*days)+' · '+days+' day'+(days===1?'':'s')+' × '+usd.format(rate);
}

// Save the exact base estimate displayed at request time. Never use it as a payment amount.
export function leadEstimate(car,start,end) {
  const value=rentalEstimate(car,start,end);
  return value.startsWith('Estimated base total ') ? value : '';
}

export function rentalTerms(car) {
  if(!car)return '';
  const terms=partnerTerms(car.slug);
  return [/\d/.test(car.mileage||'') ? car.mileage : 'Mileage confirmed with quote', '$'+(terms?.extra??5)+'/extra mile',
    'Refundable deposit '+(terms?.deposit||'from $1,000')].join(' · ');
}
export const estimateNote='Final quote may vary. Delivery, extras and deposit are separate.';
