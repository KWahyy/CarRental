export const localPicks = [
 {
 slug:'ferrari-la',city:'Los Angeles',name:'Ferrari rental',parent:'los-angeles',brand:'ferrari',
 lead:'Compare a Ferrari Roma for a Beverly Hills dinner, an F8 for a Malibu drive and a Purosangue for a group. See daily rates and plan your Los Angeles handoff.',
 choices:[
 ['ferrari-f8-tributo-rental','Malibu coast','Choose the F8 for a drive for two. Leave suitcases at the hotel and check the garage ramp before taking it back downtown.'],
 ['ferrari-roma-rental','Dinner in Beverly Hills','The Roma is the grand touring option. If you plan to use the rear seats, ask to see the space with the front seats set for your drivers.'],
 ['ferrari-purosangue-rental','A group of four','Four doors make separate arrivals easier. Share your bag count before arranging a transfer from LAX.']],
 compare:'Which Ferrari fits your plans?',tip:'Arriving from LAX?',detail:'For two travelers with checked bags, arrange a hotel handoff after check-in. For an airport meeting, share the flight number and suitcase dimensions so we can check fit and agree on a permitted meeting point.',
 question:'Can I have the Ferrari delivered to a restaurant?',answer:'Ask the restaurant where a vehicle inspection can take place away from the valet line. If there is no space, request delivery at your hotel before dinner.',
 link:['/guides/ferrari-rental-cost-southern-california','See what affects Ferrari pricing'],prompt:'Plan your Ferrari delivery'
 },
 {
 slug:'lamborghini-la',city:'Los Angeles',name:'Lamborghini rental',parent:'los-angeles',brand:'lamborghini',
 lead:'Choose between an open-top Huracán, a coupe and a Urus for Los Angeles. Compare daily rates, luggage space and access for a Hollywood Hills stay.',
 choices:[
 ['2022-lamborghini-huracan','Sunset for two','The blue EVO Spyder has a 100-liter front trunk. Pack soft bags and check dimensions before counting on room for a second carry-on.'],
 ['lamborghini-huracan-evo-coupe-white-rental','A fixed roof','Choose the white coupe for a closed cabin. For a photo session, confirm the location, intended use and parking access before booking.'],
 ['lamborghini-urus-performante-rental','Passengers and bags','Start with the Urus for a group or a longer stay. Check garage height and the number of bags with all passengers seated.']],
 compare:'Open roof, coupe or SUV?',tip:'A driveway in the Hills',detail:'A steep transition from street to driveway can catch a low front bumper. Send a side photo of the entrance and ask about a level handoff nearby before choosing a Huracán.',
 question:'What if my LA drive covers 125 miles?',answer:'For one day in the blue EVO Spyder, 100 miles are included. The remaining 25 miles at $5 each add $125 to the rental rate. Delivery and other charges are quoted separately.',
 link:['/guides/mileage','Calculate mileage for your drive'],prompt:'Request a Lamborghini in LA'
 },
 {
 slug:'san-diego-sports-cars',city:'San Diego',name:'Sports car rental',parent:'san-diego',
 lead:'Compare a Porsche convertible, Corvette Z06 and BMW M3 for San Diego. Choose a car for the coast, a downtown stay or a weekend with friends.',
 choices:[
 ['porsche-911-carrera-cabriolet-rental','La Jolla afternoon','For a roof-down afternoon, leave bulky luggage at your accommodation. Ask about usable storage with the top folded.'],
 ['chevrolet-corvette-z06-rental','A drive for two','Choose the two-seat Z06 when the drive is the main event. Check the slope of your parking entrance and allow room to open the doors.'],
 ['bmw-m3-competition-xdrive-rental','A weekend with friends','Four doors make the M3 easier for rear passengers. Send your group size and luggage list for a fit check.']],
 compare:'Your San Diego weekend',tip:'Staying in the Gaslamp Quarter?',detail:'Ask your hotel for the garage entrance address and a place to inspect the car away from the valet lane. For a different return location in La Jolla, include both addresses in your request.',
 question:'Can I compare the cost of a coastal drive?',answer:'Include the return leg and any trips back to your hotel when estimating miles. Check each model’s allowance and ask for the San Diego delivery and collection charge before comparing totals.',
 link:['/guides/san-diego-convertible-or-suv-rental','Compare a convertible with an SUV'],prompt:'Arrange San Diego delivery'
 }
].map(p=>({...p,heading:p.name+' in '+p.city,plan:p.detail,detail:'Send your dates, preferred model and both meeting addresses. Include the hotel or venue access instructions if you have them.'}));

export function localLinks(d,path){
 const region=path.match(/^\/locations\/(.+)-exotic-car-rental$/)?.[1];
 const links=localPicks.filter(p=>p.parent===region||path==='/'+p.brand).map(p=>[p.slug,p.heading]);
 const extra={
 'riverside-county':['Planning a prom or a formal arrival?','For prom, confirm the driver’s eligibility and insurance before paying. A rental does not include a chauffeur. Compare the Wraith for a formal arrival with the two-seat Corvette for photos. For an Inland Empire venue, send the entrance address and pickup window.',[['rolls-royce-wraith-rental','Rolls-Royce Wraith'],['chevrolet-corvette-z06-rental','Corvette Z06'],['mclaren-750s-rental','McLaren 750S'],['ferrari-roma-rental','Ferrari Roma'],['2022-lamborghini-huracan','Lamborghini Huracán']]],
 'palm-springs':['Which Lamborghini for a desert weekend?','Choose the Spyder for an open-air morning drive or the Urus for extra passengers and resort luggage. Check for shaded parking and confirm the resort gate instructions before delivery.',[['2022-lamborghini-huracan','Huracán EVO Spyder'],['lamborghini-urus-s-rental','Urus S']]]
 }[region];
 if(!links.length&&!extra)return;
 if(extra)links.push(...extra[2].map(([id,label])=>['cars/'+id,label]));
 const nav=d.querySelector('main .seo-delivery-nav');
 if(!nav)return;
 nav.insertAdjacentHTML('beforebegin','<section class="local-picks"><h2>'+(extra?.[0]||'Compare cars in '+(region==='san-diego'?'San Diego':'Los Angeles'))+'</h2><div>'+(extra?'<p>'+extra[1]+'</p>':'')+links.map(([id,title])=>'<a href="/'+id+'">'+title+' ↗</a>').join('')+'</div></section>');
}
