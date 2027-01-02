const rates = {
  "mercedes-amg-g63-4x4-rental": [3, 2500],
  "mclaren-720s-spider-yellow-rental": [4, 2500],
  "lamborghini-revuelto-rental": [
    15,
    5000
  ],
  "ferrari-purosangue-rental": [
    10,
    2000
  ],
  "porsche-911-gts-rental": [
    5,
    2000
  ],
  "mercedes-benz-brabus-g800-rental": [
    3,
    1000
  ],
  "lamborghini-huracan-evo-spyder-black-rental": [
    5,
    2000
  ],
  "bentley-flying-spur-rental": [
    5,
    2000
  ]
};
export function partnerTerms(slug) {
  const rate = rates[slug];
  return Array.isArray(rate) ? {extra: rate[0], deposit: '$' + rate[1].toLocaleString('en-US')} : null;
}
