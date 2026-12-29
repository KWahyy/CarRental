// Each entry gives a renter a concrete tradeoff and a relevant next read.
const airport = 'exotic-car-delivery-hotels-airports';
const wedding = 'wedding-car-rental-checklist';
const coast = 'orange-county-exotic-car-weekend';
const suv = 'lamborghini-urus-vs-rolls-royce-cullinan';
const lambo = 'lamborghini-huracan-vs-urus-rental';
const openTop = 'san-diego-convertible-or-suv-rental';
const guides = {
  [airport]: 'Arrange hotel or airport delivery',
  [wedding]: 'See the wedding car checklist',
  [coast]: 'Plan an Orange County weekend',
  [suv]: 'Compare the Urus and Cullinan',
  [lambo]: 'Compare the Huracán and Urus',
  [openTop]: 'Compare a convertible with an SUV',
};

const trips = {
  'lamborghini-aventador-svj': ['An evening in the Aventador SVJ', 'Scissor doors', 'Leave space above the doors as well as beside them. Ask the valet about low beams and choose an open handoff area if the garage is tight.', 'Driveway clearance', 'Send a photo of the entrance ramp before delivery. Confirm how to operate the front lift on the exact car before tackling an incline.', lambo],
  'ferrari-296-gtb': ['A day in the 296 GTB', 'Hybrid handoff', 'Ask the team to demonstrate startup, drive modes and the charge display. Confirm how much charge to expect and whether you need to plug in overnight.', 'Packing for two', 'Send the dimensions of both bags before meeting at a hotel. For an overnight stay, consider leaving larger suitcases with the bell desk.', coast],
  'mercedes-maybach-s580': ['A Beverly Hills stay in the S580', 'Rear seating', 'Confirm the rear console layout before planning for a third passenger in back. Ask for a photo of the actual cabin if you need a particular seat arrangement.', 'Hotel arrivals', 'Give the team the hotel entrance and a meeting time after check-in. This is a self-drive rental, so include the person who will drive in the approval process.', airport],
  'cadillac-coupe-deville-convertible': ['A DeVille wedding arrival', 'Room for formalwear', 'Allow space for the long doors to open beside the curb. Test rear access before deciding where a passenger in a long dress will sit.', 'Portrait timing', 'Arrange a stationary photo window and ask for a demonstration of the roof before leaving the handoff.', wedding],
  'cadillac-escalade-esv': ['Traveling with a group in the ESV', 'Third-row access', 'Tell us how many adults need the last row and whether you are bringing child seats. Ask for a seat layout before assigning places.', 'Extended wheelbase', 'Check the length of the hotel parking space and the clearance at the garage entrance, especially if you plan to unload there.', airport],
  'chevrolet-corvette-z06': ['Packing for a Z06 weekend', 'Storage shape', 'Ask for measurements of the luggage compartments. Two small soft bags can be easier to place than a single rigid case.', 'Low entrances', 'Check the approach to the parking ramp and ask which clearance features are fitted to this Z06.', coast],
  'chevrolet-impala-convertible': ['An open-air Impala celebration', 'Roof and wardrobe', 'Plan a sheltered place to raise the top if the weather changes. Confirm how much luggage room remains when the roof is folded.', 'Photo route', 'Send the portrait location and ceremony time so the team can review access and the distance between stops.', wedding],
  'ferrari-458-italia': ['Taking the 458 Italia along the coast', 'Behind the wheel', 'Ask for a walkthrough of the steering-wheel controls and paddle shifts before pulling into traffic.', 'Choosing a Ferrari', 'The 458 has a naturally aspirated V8. If you want to experience a hybrid Ferrari instead, compare the 296 GTB for the same dates.', coast],
  'ford-f-150-raptor-r': ['Where the Raptor R fits', 'Parking width', 'Check the narrowest point of your garage, including ticket machines and entry posts. Request the truck dimensions with mirrors extended.', 'Planned use', 'Describe any cargo and the roads on your itinerary. Confirm permitted use before planning towing, hauling or travel off pavement.', airport],
  'lamborghini-urus-performante-yellow': ['Choosing the yellow Performante', 'Matching an event', 'Request current daylight photos of the yellow exterior and wheels if the color matters for a shoot or an arrival.', 'Passengers and equipment', 'Send the passenger count and longest equipment case so the team can check the space behind the rear seats.', lambo],
  'lamborghini-urus-widebody': ['Planning around the widebody Urus', 'Wheel and arch clearance', 'Ask for the widest exterior measurement before using a narrow entry gate or mechanical parking system.', 'Choosing your entrance', 'Share a street-level meeting point if the venue has a tight underground turn. Check the return entrance separately.', suv],
  'mclaren-720s-spider-black': ['A coastal drive in the black 720S Spider', 'Roof operation', 'Ask to see the roof cycle at handoff and confirm where bags can stay with the top down.', 'Door clearance', 'Allow room above and beside the car for the doors. An open parking bay makes it easier to get in and out at scenic stops.', openTop],
  'mercedes-maybach-gls-600-grey': ['The grey GLS 600 for a hotel stay', 'Cabin layout', 'Ask for a rear-seat photo of the grey GLS before assigning seats. A fixed center console can change how many passengers fit.', 'Luggage check', 'List the number of large cases and carry-ons. Ask for a cargo photo with the rear seats in the position your guests will use.', airport],
  'mercedes-maybach-gls-600-tan': ['Planning an event with the tan GLS 600', 'Color and trim', 'Confirm which surfaces have the tan finish with photos of the exact SUV in daylight before matching it to your event palette.', 'Venue access', 'Ask for a photo of the step into the rear cabin if guests have mobility needs. Plan a level place for everyone to board.', wedding],
  'porsche-911-carrera-cabriolet': ['A weekend in the 911 Cabriolet', 'Rear seating', 'Check the space behind the front seats with the driver positioned comfortably before relying on the rear seats for adults.', 'Front luggage compartment', 'Compare your carry-on dimensions with the front storage opening and ask for a roof demonstration before leaving.', openTop],
  'range-rover-p400-se': ['A multi-stop trip in the P400 SE', 'Sports equipment', 'Share your longest golf bag or stroller dimensions and how many rear seats you need to keep upright.', 'Garage height', 'Request the normal driving height before choosing hotel parking. Check clearance along the full route to the assigned bay.', coast],
  'rolls-royce-spectre': ['An overnight stay with the Spectre', 'Charging plan', 'Confirm the handoff charge, return target and compatible charging options. Ask your hotel whether overnight charging requires a reservation.', 'Coach doors', 'Choose a wide bay for the long rear-hinged doors and allow time to learn the door controls before arriving at the venue.', airport],
  'rolls-royce-wraith': ['A formal arrival in the Wraith', 'Coupe access', 'The Wraith has two long coach doors. Allow time for rear passengers to enter before the front seats are occupied.', 'Venue positioning', 'Confirm which side faces the photographer and leave space between the car and curbside planters for the door to swing.', wedding],
  'bmw-m3-competition-xdrive': ['A weekend in the M3 Competition xDrive', 'Seat choice', 'Ask which front seats are fitted and request a side view of the bolsters if you expect to get in and out often.', 'Daily route', 'Ask the team to demonstrate the road settings and confirm the mileage for your planned loop before departure.', coast],
};

export function tripFor(slug) {
  const trip = trips[slug?.replace(/-rental$/, '')];
  if (!Array.isArray(trip)) return null;
  const [heading, first, a, second, b, guide] = trip;
  return {heading, points: [[first,a], [second,b], ['Your rental total', 'Send both dates and the delivery address. Confirm included miles, additional mileage charges and the refundable deposit before paying.']], links: [['/guides/'+guide, guides[guide]], ['/rental-policies', 'Review driver and insurance requirements']]};
}

// Prefer a relevant alternative, but only if it is in the current inventory.
const comparisons = {
  '2022-lamborghini-huracan': 'lamborghini-aventador-svj',
  'lamborghini-huracan-evo-spyder': 'lamborghini-urus-performante-yellow',
  'lamborghini-urus-s': 'lamborghini-urus-widebody',
  'ferrari-f8-tributo': 'ferrari-296-gtb',
  'ferrari-roma': 'ferrari-458-italia',
  'ferrari-458-italia': 'ferrari-296-gtb',
  'ferrari-296-gtb': 'ferrari-458-italia',
  'rolls-royce-cullinan-black-badge': 'mercedes-maybach-s580',
  'mercedes-maybach-gls-600': 'mercedes-maybach-gls-600-grey',
  'mercedes-maybach-s580': 'mercedes-maybach-gls-600-tan',
  'porsche-911-gt3-rs': 'porsche-911-carrera-cabriolet',
  'mclaren-750s': 'mclaren-720s-spider-black',
  'mercedes-amg-g63': 'range-rover-p400-se',
  'bentley-continental-gtc': 'rolls-royce-wraith',
  'rolls-royce-wraith': 'rolls-royce-spectre',
  'bmw-m4-competition-convertible': 'bmw-m3-competition-xdrive',
  'audi-r8': 'chevrolet-corvette-z06',
  'cadillac-escalade-esv': 'ford-f-150-raptor-r',
  'range-rover-p400-se': 'cadillac-escalade-esv',
  'chevrolet-impala-convertible': 'cadillac-coupe-deville-convertible',
  'cadillac-coupe-deville-convertible': 'chevrolet-impala-convertible',
};
export function relatedRentals(car, fleet) {
  const preferred = comparisons[car.slug.replace(/-rental$/, '')];
  const category = car.category?.split(' ')[0];
  const rank = item => item.slug === preferred + '-rental' ? 0 :
    item.make && item.make === car.make ? 1 :
    category && item.category?.includes(category) ? 2 : 3;
  return fleet.filter(item => item.slug !== car.slug).sort((a,b) => rank(a)-rank(b)).slice(0,3);
}
