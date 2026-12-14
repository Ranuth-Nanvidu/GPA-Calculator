import { columnsFor, letterAt, scaleFor, SHORT } from './chart'
import { download } from './download'
import { DEGREE_CREDITS, gpa, isPass, STAGE_CREDITS } from './gpa'
import { stages } from './modules'
import { formatGpa, overview } from './overview'
import type { SavedState } from './storage'

// The picture is painted shape by shape. Browsers differ in how well they turn part of a page into an image.

const SIZE = 1080
const MARGIN = 64
const FAMILY = '"Gabarito Variable", system-ui, sans-serif'
const COVER = '#f6b81a'
const COVER_SOFT = '#573a04'
const PAPER = '#ffffff'
const PAPER_SOFT = '#58554f'
const GREEN = '#0d4a3a'
const GRID = 'rgba(13, 74, 58, 0.16)'
const INK = '#1e1b15'
const RED = '#b4312b'
/** Squares across one year, at 15 credits each. */
const ACROSS = 8
const MARK = 'M1 37H27V61H49V37H73V13H99V39H75V63H51V87H25V63H1Z'

function paint(context: CanvasRenderingContext2D, state: SavedState) {
  const { counted, grades, earned, gpa: overall, honours } = overview(state)
  const { top, rows } = scaleFor(state.points)

  const write = (
    text: string,
    x: number,
    y: number,
    { size = 34, weight = 400, colour = INK, align = 'left' as CanvasTextAlign } = {},
  ) => {
    context.font = `${weight} ${size}px ${FAMILY}`
    context.fillStyle = colour
    context.textAlign = align
    context.fillText(text, x, y)
  }

  context.fillStyle = COVER
  context.fillRect(0, 0, SIZE, SIZE)

  context.save()
  context.translate(MARGIN, 58)
  context.scale(0.62, 0.62)
  context.fillStyle = GREEN
  context.fill(new Path2D(MARK))
  context.restore()
  write('Artificial Intelligence and Data Science', MARGIN + 80, 104, { size: 40, weight: 800 })

  const figure = formatGpa(overall)
  write(figure, MARGIN - 8, 430, { size: 330, weight: 800 })
  const beside = MARGIN + context.measureText(figure).width + 20
  write('GPA', beside, 428, { size: Math.min(60, (SIZE - MARGIN - beside) / 1.85), weight: 800 })
  write(
    `${earned} of ${DEGREE_CREDITS} credits${honours?.name ? `, honours class so far: ${honours.name}` : ''}`,
    MARGIN,
    520,
    { size: 38, weight: 600, colour: COVER_SOFT },
  )

  // The same chart as on the page, with the four years side by side.
  const sheet = { x: 40, y: 584, width: SIZE - 80, height: SIZE - 584 - 40 }
  context.fillStyle = PAPER
  context.fillRect(sheet.x, sheet.y, sheet.width, sheet.height)

  const year = 232
  const left = (SIZE - year * stages.length) / 2
  const floor = sheet.y + 64 + year * 1.2
  const height = year * 1.2
  const level = (value: number) => floor - (value / top) * height

  stages.forEach((stage, index) => {
    const start = left + index * year
    let x = start
    for (const { module, credits } of columnsFor(stage, counted)) {
      const width = (credits / STAGE_CREDITS) * year
      const grade = module && grades[module.code]
      if (grade) {
        const passed = isPass(grade)
        const y = Math.min(level(state.points[grade]), floor - 8)
        context.fillStyle = passed ? COVER : RED
        context.fillRect(x, y, width, floor - y)
        context.strokeStyle = passed ? GREEN : RED
        context.lineWidth = 2
        context.strokeRect(x, y, width, floor - y)
        const block = (state.points[grade] / top) * 100
        const letter = floor - (letterAt(block, overall && (overall / top) * 100) / 100) * height
        write(grade, x + width / 2, passed && block >= SHORT ? letter + 30 : y - 10, {
          size: grade.length > 1 ? 18 : 24,
          weight: 800,
          colour: passed ? INK : RED,
          align: 'center',
        })
      }
      x += width
    }

    context.beginPath()
    for (let column = 1; column < ACROSS; column++) {
      context.moveTo(start + (column * year) / ACROSS, floor - height)
      context.lineTo(start + (column * year) / ACROSS, floor)
    }
    for (let row = 1; row < rows * 2; row++) {
      context.moveTo(start, floor - (row * height) / (rows * 2))
      context.lineTo(start + year, floor - (row * height) / (rows * 2))
    }
    context.strokeStyle = GRID
    context.lineWidth = 1.5
    context.stroke()
    context.strokeStyle = GREEN
    context.lineWidth = 2.5
    context.strokeRect(start, floor - height, year, height)

    const average = gpa(
      counted.filter((m) => m.stage === stage),
      grades,
      state.points,
    )
    write(`Year ${stage}`, start + 4, floor + 40, { size: 26, weight: 800 })
    write(formatGpa(average), start + year - 6, floor + 40, { size: 26, colour: PAPER_SOFT, align: 'right' })
  })

  if (overall !== null) {
    const y = level(overall)
    context.fillStyle = PAPER
    context.fillRect(left, y - 6, year * stages.length, 12)
    context.fillStyle = GREEN
    context.fillRect(left, y - 4, year * stages.length, 8)
  }
}

async function drawPicture(state: SavedState): Promise<Blob> {
  // A font that doesn't load is replaced by the next one in its list, so carry on.
  await Promise.allSettled([400, 600, 800].map((weight) => document.fonts.load(`${weight} 16px ${FAMILY}`)))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  paint(canvas.getContext('2d')!, state)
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
