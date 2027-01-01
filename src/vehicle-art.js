// Let the vehicle's existing category set the typography, including after inventory refresh.
const category = document.querySelector('[data-vehicle-category]');
if (category) {
  const setEdition = () => {
    const label = category.textContent;
    document.body.dataset.vehicleEdition = /classic/i.test(label) ? 'heritage'
      : /SUV|truck/i.test(label) ? 'utility'
      : /luxury/i.test(label) ? 'touring' : 'sport';
  };
  setEdition();
  new MutationObserver(setEdition).observe(category, {childList:true, characterData:true, subtree:true});
}
