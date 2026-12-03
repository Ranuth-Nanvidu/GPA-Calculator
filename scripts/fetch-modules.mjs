// Reads the RGU course catalogue and writes src/data/modules.json.
// Run with `npm run fetch-modules` when RGU updates the course.
import { mkdir, writeFile } from 'node:fs/promises'
import { load } from 'cheerio'

const BASE = 'https://rgu.akarisoftware.com/index.cfm/page'
const COURSE_URL = `${BASE}/course/cuid/cmide6rve5xgcx3o1cjktp1oz`
const OUTPUT = new URL('../src/data/modules.json', import.meta.url)

// The course page says these credits do not contribute to any award.
const NON_AWARD_CODES = new Set(['CM1607'])
const EXPECTED_MODULES = 23
const CREDITS_PER_STAGE = 120
const GRID_GRADES = ['A', 'B', 'C', 'D', 'E', 'F']

const clean = (text) => text.replace(/\s+/g, ' ').trim()

async function fetchPage(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  // Without this, text on either side of a line break runs together.
  const html = (await response.text()).replace(/<(br|[/](?:p|li|em|strong))[\s/]*>/gi, '$& ')
  return load(html)
}

function parseStageHeading(text) {
  const match = clean(text).match(/^Stage (\d) \/ Semester (\d)$/)
  return match && { stage: Number(match[1]), semester: Number(match[2]) }
}

// Walks stage headings and links in page order, so each link belongs to the
// most recent heading above it.
function readSchedule($) {
  const modules = []
  const groups = []
  let current = null
  $('h4, a[href*="/moduleId/"], a[href*="/groupId/"]').each((_, el) => {
    if (el.tagName === 'h4') {
      current = parseStageHeading($(el).text()) ?? current
      return
    }
    if (!current) return
    const [, kind, id] = $(el).attr('href').match(/\/(moduleId|groupId)\/(\d+)/)
    ;(kind === 'moduleId' ? modules : groups).push({ id, ...current })
  })
  return { modules, groups }
}

function readModule($, { id, stage, semester, electiveGroup }) {
  const field = (label) =>
    clean($('th').filter((_, th) => clean($(th).text()) === label).first().next('td').text())

  const tableHeaded = (heading) =>
    $('table.borders').filter((_, t) => clean($(t).find('th, td').first().text()) === heading).first()

  // Free-text sections are a bold title followed by sibling content.
  const section = (title) => {
    const heading = $('b').filter((_, b) => clean($(b).text()) === title).first()
    return heading.nextUntil('b, table.borders, div.noPageBreak')
  }

  const assessments = $('table#viewmoduleassessmentsextrainfotable')
    .map((_, table) => {
      const category = clean($(table).closest('table#viewmoduleassessmentscategoriestable').find('th').first().text())
      const value = (label) =>
        clean($(table).find('td').filter((_, td) => clean($(td).text()) === label).first().next('td').text())
      const description = $(table).find('td[colspan="4"]').first().clone()
      description.find('b').remove()
      return {
        category,
        type: value('Assessment Type'),
        weighting: Number(value('% Indicative Weighting')),
        outcomes: value('Learning Outcomes'),
        description: clean(description.text()),
      }
    })
    .get()

  const workload = $('th')
    .filter((_, th) => clean($(th).text()) === 'Contact Type')
    .closest('table')
    .find('tr')
    .map((_, tr) => {
      const cells = $(tr).find('td').map((_, td) => clean($(td).text())).get()
      return cells.length === 3 ? { type: cells[0], hours: Number(cells[2]) } : null
    })
    .get()

  const descriptor = section('Module Performance Descriptor')
  const gradingRule = clean(descriptor.text()).match(/The calculation of the overall grade.*?pass (?:the|this) module/)

  // Modules with two assessments publish a grid that combines both grades.
  // The layout differs between pages, so reduce it to axis names and results.
  const rows = descriptor
    .find('tr')
    .map((_, tr) => [
      $(tr)
        .find('th, td')
        .map((_, cell) => ({
          text: clean($(cell).text()),
          colSpan: Number($(cell).attr('colspan') ?? 1),
          rowSpan: Number($(cell).attr('rowspan') ?? 1),
        }))
        .get(),
    ])
    .get()
  const axisName = (cell) => cell.text.replace(/\s*\d+%$|:$/, '')
  const columnAxis = rows.find((row) => !row[0].text && row.at(-1).colSpan >= 7)?.at(-1)
  const rowAxis = rows.flat().find((cell) => cell.rowSpan >= 7)
  const gradingGrid =
    columnAxis && rowAxis
      ? {
          columns: axisName(columnAxis),
          rows: axisName(rowAxis),
          results: rows
            .map((row) => row.filter((cell) => cell !== rowAxis).map((cell) => cell.text))
            .filter((row) => GRID_GRADES.includes(row[0]))
            .map((row) => row.slice(1, 7)),
        }
      : null
  const gridIsValid =
    gradingGrid?.results.length === 6 &&
    gradingGrid.results.every((row) => row.length === 6 && row.every((grade) => GRID_GRADES.includes(grade)))
  if (gradingGrid && !gridIsValid) throw new Error(`${field('Module Code:')}: could not read the grading grid`)

  const reading = $('table.wrapTextInTable li')
    .map((_, li) => {
      const item = $(li).clone()
      const href = item.find('a').attr('href')
      item.find('.info').remove()
      const url = href && /^https?:\/\//.test(href) && !/\s/.test(href) ? href : null
      return { text: clean(item.text()).replace(/,$/, ''), url }
    })
    .get()

  const requisites = clean(tableHeaded('Requisites').find('td').text())
  const code = field('Module Code:')
  return {
    code,
    title: field('Title:'),
    stage,
    semester,
    electiveGroup: electiveGroup ?? null,
    credits: Number(field('SCQF Credit Points:')),
    countsTowardsAward: !NON_AWARD_CODES.has(code),
    level: field('SCQF Level:'),
    aim: field('Module Aim:'),
    outcomes: tableHeaded('Learning Outcomes')
      .find('tr')
      .map((_, tr) => {
        const cells = $(tr).find('td')
        return cells.length === 2 ? clean(cells.eq(1).text()) : null
      })
      .get(),
    requisites: requisites === 'No requisites' ? '' : requisites.replace(/^Prerequisite:?\s*/, ''),
    content: clean(section('Indicative Content').text()),
    assessments,
    gradingRule: gradingRule ? `${gradingRule[0]}.` : '',
    gradingGrid,
    workload,
    reading,
    url: `${BASE}/module/moduleId/${id}`,
  }
}

function check(modules) {
  const problems = []
  if (modules.length !== EXPECTED_MODULES) problems.push(`expected ${EXPECTED_MODULES} modules, found ${modules.length}`)
  for (const m of modules) {
    for (const key of ['code', 'title', 'credits', 'level', 'aim', 'content', 'gradingRule']) {
      if (!m[key]) problems.push(`${m.code || m.url}: missing ${key}`)
    }
    for (const key of ['outcomes', 'workload']) {
      if (!m[key].length) problems.push(`${m.code}: missing ${key}`)
    }
    if (m.assessments.length > 1 && !m.gradingGrid) problems.push(`${m.code}: missing grading grid`)
    const weighting = m.assessments.reduce((sum, a) => sum + a.weighting, 0)
    if (weighting !== 100) problems.push(`${m.code}: assessment weightings add up to ${weighting}`)
  }
  for (const stage of [1, 2, 3, 4]) {
    const groupsSeen = new Set()
    let credits = 0
    for (const m of modules.filter((m) => m.stage === stage && m.countsTowardsAward)) {
      if (m.electiveGroup && groupsSeen.has(m.electiveGroup)) continue
      if (m.electiveGroup) groupsSeen.add(m.electiveGroup)
      credits += m.credits
    }
    if (credits !== CREDITS_PER_STAGE) problems.push(`stage ${stage} has ${credits} credits, expected ${CREDITS_PER_STAGE}`)
  }
  if (problems.length) throw new Error(`Data check failed:\n- ${problems.join('\n- ')}`)
}

const schedule = readSchedule(await fetchPage(COURSE_URL))
const entries = [...schedule.modules]
for (const group of schedule.groups) {
  const $ = await fetchPage(`${BASE}/group/groupId/${group.id}`)
  for (const { id } of readSchedule($).modules) entries.push({ ...group, id, electiveGroup: group.id })
}

const modules = []
for (const entry of entries) modules.push(readModule(await fetchPage(`${BASE}/module/moduleId/${entry.id}`), entry))
modules.sort(
  (a, b) =>
    a.stage - b.stage ||
    Number(a.electiveGroup !== null) - Number(b.electiveGroup !== null) ||
    a.semester - b.semester ||
    a.code.localeCompare(b.code),
)
check(modules)

const data = { courseUrl: COURSE_URL, fetchedOn: new Date().toISOString().slice(0, 10), modules }
await mkdir(new URL('.', OUTPUT), { recursive: true })
await writeFile(OUTPUT, JSON.stringify(data, null, 2) + '\n')
console.log(`Wrote ${modules.length} modules`)
