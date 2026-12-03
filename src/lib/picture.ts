import displayFont from '@fontsource/quattrocento/files/quattrocento-latin-400-normal.woff2?url'
import bodyFont from '@fontsource/quattrocento-sans/files/quattrocento-sans-latin-400-normal.woff2?url'
import { DEGREE_CREDITS } from './gpa'
import { download } from './download'
import { formatGpa, overview } from './overview'
import type { SavedState } from './storage'

const SIZE = 1080

/** A picture can't load files, so its fonts have to be part of it. */
async function fontFace(family: string, url: string) {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
  const data = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
  return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data})}`
}

const pageStyles = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => !(rule instanceof CSSFontFaceRule))
    .map((rule) => rule.cssText)
    .join('')

/** A square picture of the hall, with the headline results above it. */
async function drawPicture(state: SavedState): Promise<Blob> {
  const { gpa, earned, honours } = overview(state)
  const picture = document.querySelector('.vault')!.cloneNode(true) as SVGSVGElement
  picture.setAttribute('viewBox', '-440 -696 880 880')

  const write = (text: string, className: string, y: number) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    element.setAttribute('class', className)
    element.setAttribute('y', String(y))
    element.textContent = text
    picture.append(element)
  }
  write('Artificial Intelligence and Data Science', 'picture-title', -600)
  write(
    `${earned} of ${DEGREE_CREDITS} credits${honours?.name ? `, honours class so far: ${honours.name}` : ''}`,
    'picture-note',
    -545,
  )
  write('GPA', 'picture-label', -112)
  write(formatGpa(gpa), 'picture-gpa', -50)

  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent =
    (await Promise.all([fontFace('Quattrocento', displayFont), fontFace('Quattrocento Sans', bodyFont)])).join('') +
    pageStyles() +
    `.vault{width:${SIZE}px;height:${SIZE}px}.arch{animation:none}`
  picture.prepend(style)
  picture.setAttribute('width', String(SIZE))
  picture.setAttribute('height', String(SIZE))

  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(picture))}`
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d')!
  context.fillStyle = '#17256e'
  context.fillRect(0, 0, SIZE, SIZE)
  context.drawImage(image, 0, 0, SIZE, SIZE)
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture is empty'))), 'image/png'),
  )
}

/** Phones open their share menu. Computers download the file. */
export async function savePicture(state: SavedState) {
  const blob = await drawPicture(state)
  const files = [new File([blob], 'my-gpa.png', { type: 'image/png' })]
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files })) {
    try {
      return await navigator.share({ files })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  download('my-gpa.png', blob, 'image/png')
}
