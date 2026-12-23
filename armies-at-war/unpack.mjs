// Only validated, contiguous segments can reach Godot's in-memory filesystem.
const MAX_CHUNK = 12 * 1024 * 1024 + 8
export async function valid(bytes, part) {
  if (!bytes || bytes.byteLength !== part.size) return false
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return Array.from(digest, v => v.toString(16).padStart(2,'0')).join('') === part.hash
}
export function append(target, at, bytes, end) {
  if (bytes.byteLength > MAX_CHUNK || end <= at || end > target.length) throw Error('Invalid part size')
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let p = 0
  while (p < bytes.length) {
    const length = view.getUint32(p, true)
    const src = view.getUint32(p+4, true)
    p += 8
    if (!length || at + length > end) throw Error('Invalid block')
    if (src === 0xffffffff) {
      if (p + length > bytes.length) throw Error('Truncated block')
      target.set(bytes.subarray(p,p+length), at)
      p += length
    } else {
      if (src + length > at) throw Error('Invalid reference')
      target.copyWithin(at, src, src + length)
    }
    at += length
  }
  if (at !== end) throw Error('Incomplete game data')
  return at
}
export async function unpack(meta, read, progress) {
  if (!(Number.isSafeInteger(meta.size) && meta.size>0 && meta.size<1400000000)) throw Error('Invalid pack')
  const output = new Uint8Array(meta.size)
  let at=0, complete=0
  for(const part of meta.parts) {
    if(!/^[0-9a-f]{64}$/.test(part.hash) || !Number.isSafeInteger(part.end)) throw Error('Invalid index')
    const packed = await read(part)
    if(!await valid(packed,part)) throw Error('Incomplete download')
    const body = new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'))
    const bytes = new Uint8Array(await new Response(body).arrayBuffer())
    at = append(output, at, bytes, part.end)
    complete += part.size
    progress(complete,meta.download)
  }
  // Hash each small compressed segment above. A second digest of the complete
  // PCK on the phone would require another full-size copy in Web Crypto.
  if (at !== meta.size || complete !== meta.download) throw Error('Incomplete game')
  return output
}
