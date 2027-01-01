import { vehicleDisplayName, vehicleYear } from '../src/vehicle-content.js';

// These photographs belong to the blue Spyder, not the other EVO listings.
export function featuredHuracan(inventory, city) {
  const car = inventory.find(item => item.slug === '2022-lamborghini-huracan');
  if (!car || !(Number(car.price) > 0)) return null;

  const query = new URLSearchParams({ vehicle: car.slug });
  if (city) query.set('city', city);
  return {
    car,
    name: `${vehicleYear(car) || '2022'} ${vehicleDisplayName(car)}`,
    rate: '$' + Number(car.price).toLocaleString('en-US'),
    details: '/cars/' + car.slug,
    booking: '/booking?' + query.toString(),
    cover: '/assets/owned-fleet/huracan-evo/cover.jpg',
    rear: '/assets/owned-fleet/huracan-evo/11.jpg',
  };
}
