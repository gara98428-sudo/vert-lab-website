// GET /apple-touch-icon.png — 180x180 home-screen icon (was 404).
// The PNG bytes are embedded because deploys push text files only.
const B64 =
  'iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAACkElEQVR42u3bwXFiMRBFUaPyL+JwBo7JgTkmMnAqXnnHUljd/c4N' +
  'YKZGOryBX3C77teb9KzlCASH4BAcgkNwCA7BITgEh+CQ4BAcgkNwCA7BITgEh+AQHBIcgkNwCA7BITgEh+AQHIJDgkNwCA7BITgE' +
  'h+BQs96P/K3fP58b/7Svj0fBkx3wbzyzHDWvUwP/W9n7GjUb53EYD8uROB5j3lGdxGE8LEfWeEz6IHYYh/GwHCnjMez5zXkcxsNy' +
  'JH5s6f6aWQ6Cy5TlmHFJRV4ty3EQGbQcZmMgjo2H8s+v45GzYTnMRh8cHcdj6mxYDrPRCkffdx6WQ6/yV/DDfEUcxgMOs1F6Nuri' +
  'MB5wmI26s1Eah/GAw2w84DAelkNTZqMBjoLHlzNCQctR7VLrf7+pAY5Shxj13iXrPUedq23xtcgeOIocZdpHnrhPKxUuuMu3qdvg' +
  'OH6ggU9KEp9znL3mRj/C6ITj4LFmPmANfUJ66rJ7/XarGQ4/yYej1njsmpl2svvhMB5wTHt30tF0Sxy7DtqXPCyH2QjDYTzgMBtw' +
  'GA84Amv9wXs5+qfjYU4sh9kYjeMV42E2LIfZCMCxdzzMhuUwGzE4PPOAw2zAkX0lcJgNOFwMHBqpc7keWQ4u4TAecBAJh6uCg0U4' +
  'XBgcZgMO12Y5FOtvuTxZDvLgMB5wMAeHi4SDNjhcJxycweFS4VCssOVqBQdbcLhgOKiCwzXDwRMcLhsOkuBw5XCYDThcvOCgBw7X' +
  'Dwc3cEAABzFwoAAHK3AAAQclcGChv27X/XIKshyCQ3AIDsEhOASH4BAcgkOCQ3AIDsEhOASH4BAcgkNwSHAIDsEhOASH4BAcgkNw' +
  'CA7BIcEhOASH4BAcgkNwaES/7BThFASTE98AAAAASUVORK5CYII=' ;
export function onRequestGet() {
  const bin = atob(B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
