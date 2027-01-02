function restorePhoto(photo) {
  if (!photo.matches?.('.j-photo[data-backup]')) return;
  photo.alt = '';
  photo.src = photo.dataset.backup;
  delete photo.dataset.backup;
}
document.addEventListener('error', event => restorePhoto(event.target), true);
document.querySelectorAll('.j-photo').forEach(photo => {
  if (photo.complete && !photo.naturalWidth) restorePhoto(photo);
});
