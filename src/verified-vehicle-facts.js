// Source-backed fallbacks for imported listings. Explicit CRM fields take priority.
// Evidence and unresolved supplier discrepancies: docs/vehicle-facts.md.
export const verifiedVehicleFacts = {
  'mercedes-amg-g63-4x4-rental': {
    engine: '4.0L twin-turbo V8',
    source: 'https://jungleexotic.com/luxury-and-exotic-car-rental-california/g63-amg-4x4',
  },
  'mclaren-720s-spider-yellow-rental': {
    engine: '4.0L twin-turbo V8',
    source: 'https://jungleexotic.com/luxury-and-exotic-car-rental-california/mclaren-720s',
  },
  'lamborghini-huracan-evo-spyder-rental': {
    year: '2020', engine: '5.2L naturally aspirated V10',
    picturedExterior: 'Black (pictured)',
    source: 'https://jungleexotic.com/luxury-and-exotic-car-rental-california/huracan-evo-spyder',
  },
  'lamborghini-huracan-evo-coupe-white-rental': {
    engine: '5.2L naturally aspirated V10',
    source: 'https://monzaexotics.com/cars/white-huracan-coupe/',
  },
};
