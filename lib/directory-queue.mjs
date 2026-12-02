export function addDirectoryQueue(document) {
  return document.replace('</head>', `<script>
window.nafsiDirectoryRequest = (function () {
  let tail = Promise.resolve();
  return function (url) {
    const request = tail.then(async function () {
      const response = await fetch(url, {headers: {Accept: 'application/json'}});
      if (!response.ok) throw new Error('Therapist directory unavailable');
      return response.json();
    });
    tail = request.catch(function () {});
    return request;
  };
})();
</script></head>`);
}
