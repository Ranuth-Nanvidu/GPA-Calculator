import { DEGREE_CREDITS } from './gpa'
import { download } from './download'
import { formatGpa, overview } from './overview'
import type { SavedState } from './storage'

// The picture is painted shape by shape. Browsers differ in how well they turn a whole SVG into an image.

const SIZE = 1080
/** The square of the drawing that the picture shows. */
const VIEW = { left: -440, top: -696, size: 880 }
const FONTS = ['16px Quattrocento', '16px "Quattrocento Sans"', '700 16px "Quattrocento Sans"']

/** A colour or gradient for the canvas, or null if there's nothing to paint. */
function paint(context: CanvasRenderingContext2D, value: string, opacity: string, shape: SVGGraphicsElement) {
  if (value === 'none') return null
  context.globalAlpha = Number(opacity)
  const id = /^url\(.*#([\w-]+)/.exec(value)?.[1]
  if (!id) return value

  const source = shape.ownerSVGElement!.querySelector(`#${id}`)!
  const read = (name: string) => Number(source.getAttribute(name))
  const box = shape.getBBox()
  const gradient =
    source instanceof SVGRadialGradientElement
      ? context.createRadialGradient(read('cx'), read('cy'), 0, read('cx'), read('cy'), read('r'))
      : context.createLinearGradient(
          box.x + read('x1') * box.width,
          box.y + read('y1') * box.height,
          box.x + read('x2') * box.width,
          box.y + read('y2') * box.height,
        )
  for (const stop of source.children) {
    const { stopColor, stopOpacity } = getComputedStyle(stop)
    const channels = stopColor.match(/[\d.]+/g)!.slice(0, 3)
    gradient.addColorStop(Number(stop.getAttribute('offset')), `rgba(${channels.join()},${stopOpacity})`)
  }
  return gradient
}

function draw(context: CanvasRenderingContext2D, element: Element) {
  if (!(element instanceof SVGGraphicsElement) || element instanceof SVGDefsElement) return
  const style = getComputedStyle(element)
  const read = (name: string) => Number(element.getAttribute(name))
  context.save()
  const matrix = element.transform.baseVal.consolidate()?.matrix
  if (matrix) context.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f)

  if (element instanceof SVGTextElement) {
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillStyle = style.fill
    context.fillText(element.textContent ?? '', read('x'), read('y'))
  } else if (element instanceof SVGPathElement || element instanceof SVGRectElement) {
    const path = new Path2D(element.getAttribute('d') ?? '')
    if (element instanceof SVGRectElement) path.rect(read('x'), read('y'), read('width'), read('height'))
    const fill = paint(context, style.fill, style.fillOpacity, element)
    if (fill) {
      context.fillStyle = fill
      context.fill(path)
    }
    const stroke = paint(context, style.stroke, style.strokeOpacity, element)
    if (stroke) {
      context.strokeStyle = stroke
      context.lineWidth = parseFloat(style.strokeWidth)
      context.setLineDash((style.strokeDasharray.match(/[\d.]+/g) ?? []).map(Number))
      context.stroke(path)
    }
  } else {
    for (const child of element.children) draw(context, child)
  }
  context.restore()
}

/** A square picture of the hall, with the headline results above it. */
async function drawPicture(state: SavedState): Promise<Blob> {
  const { gpa, earned, honours } = overview(state)
  // A font that doesn't load is replaced by the next one in its list, so carry on.
  await Promise.allSettled(FONTS.map((font) => document.fonts.load(font)))

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const context = canvas.getContext('2d')!
  context.fillStyle = '#17256e'
  context.fillRect(0, 0, SIZE, SIZE)
  context.scale(SIZE / VIEW.size, SIZE / VIEW.size)
  context.translate(-VIEW.left, -VIEW.top)

  // Copied out of the page layout, which hides some labels on phones.
  const hall = document.querySelector('.vault')!.cloneNode(true) as SVGSVGElement
  hall.setAttribute('style', `position:fixed;left:-${SIZE * 2}px;top:0;width:${SIZE}px;visibility:hidden`)
  const write = (text: string, className: string, y: number) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'text')
    element.setAttribute('class', className)
    element.setAttribute('y', String(y))
    element.textContent = text
    hall.append(element)
  }
  write('Artificial Intelligence and Data Science', 'picture-title', -600)
  write(
    `${earned} of ${DEGREE_CREDITS} credits${honours?.name ? `, honours class so far: ${honours.name}` : ''}`,
    'picture-note',
    -545,
  )
  write('GPA', 'picture-label', -112)
  write(formatGpa(gpa), 'picture-gpa', -50)

  document.body.append(hall)
  try {
    for (const child of hall.children) draw(context, child)
  } finally {
    hall.remove()
  }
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
