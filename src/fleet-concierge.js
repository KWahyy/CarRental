const invitations = [
  {
    label: 'The occasion',
    title: 'Coastal cruise or grand entrance?',
    detail: 'A convertible for the coast. A Rolls-Royce for the red carpet. Let us help you find the right car for the occasion.',
    action: 'Help me choose',
  },
  {
    label: 'Side by side',
    title: 'Torn between two?',
    detail: 'When we call, tell us your favorites. We’ll compare the ride, luggage space and rental costs.',
    action: 'Talk it through',
  },
  {
    label: 'Your shortlist',
    title: 'Is your weekend open?',
    detail: 'Send your dates and pickup location. We’ll check which cars are available and follow up with pricing.',
    action: 'Check my dates',
  },
];

export function fleetInvitation(index, count) {
  const position = index + 1;
  if (position % 12 || position >= count) return '';
  const item = invitations[position / 12 - 1];
  if (!item) return '';
  return `<aside class="fleet-concierge-break">
    <div>
      <p class="eyebrow">${item.label}</p>
      <h2>${item.title}</h2>
      <p>${item.detail}</p>
    </div>
    <button type="button" data-concierge-match>${item.action}</button>
  </aside>`;
}
