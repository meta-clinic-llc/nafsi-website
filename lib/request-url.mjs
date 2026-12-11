export function requestUrl(request) {
  const address = new URL(request.url);
  const host = request.headers.get("host");
  if (host) {
    // A host without a port must replace the upstream port too.
    address.port = "";
    address.host = host;
  }
  return address;
}
