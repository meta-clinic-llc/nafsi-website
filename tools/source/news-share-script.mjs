// The WordPress news templates use the same copy-link interaction as articles.
export const newsShareScript = `
document.addEventListener('DOMContentLoaded', function () {
  const shareBtn = document.getElementById('share-button');
  if (!shareBtn) return;
  shareBtn.addEventListener('click', function (event) {
    event.preventDefault();
    navigator.clipboard.writeText(window.location.href).then(function () {
      const text = shareBtn.querySelector('.elementor-button-text');
      const target = text || shareBtn;
      const original = target.innerText;
      target.innerText = 'Copied!';
      setTimeout(function () { target.innerText = original; }, 2000);
    }).catch(function (error) { console.error('Could not copy text: ', error); });
  });
});
`;
