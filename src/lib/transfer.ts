import { parseState, type SavedState } from './storage'

const PREFIX = '#grades='

const convert = async (data: BlobPart, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer())

/** A link that carries everything saved here. It's all after the #, which browsers don't send to the server. */
export async function transferLink(state: SavedState, page: string): Promise<string> {
  const bytes = await convert(JSON.stringify(state), new CompressionStream('deflate-raw'))
  const text = btoa(String.fromCharCode(...bytes))
  return page.split('#')[0] + PREFIX + text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export const isTransfer = (hash: string) => hash.startsWith(PREFIX)

/** Returns null if the link is damaged or incomplete. */
export async function readTransfer(hash: string): Promise<SavedState | null> {
  try {
    const text = atob(hash.slice(PREFIX.length).replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(text, (character) => character.charCodeAt(0))
    return parseState(new TextDecoder().decode(await convert(bytes, new DecompressionStream('deflate-raw'))))
  } catch {
    return null
  }
}
