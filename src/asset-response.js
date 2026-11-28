export function assetResponse(request, asset, readBytes) {
  if (!asset) return null;
  const headers = {
    'Content-Type': asset.type,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=3600',
    ETag: asset.etag
  };
  if (request.headers.get('if-none-match') === asset.etag) return new Response(null, { status: 304, headers });
  return new Response(request.method === 'HEAD' ? null : readBytes(asset), { headers });
}
