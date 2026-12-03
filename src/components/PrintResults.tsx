import { DEGREE_CREDITS, gpa } from '../lib/gpa'
import { modules, stages } from '../lib/modules'
import { formatGpa, overview } from '../lib/overview'
import type { SavedState } from '../lib/storage'

/** Hidden on screen. This is the whole page when printed. */
export function PrintResults({ state }: { state: SavedState }) {
  const { counted, grades, earned, gpa: overall, honours } = overview(state)
  return (
    <div className="print">
      <h1>Unofficial results</h1>
      <p>BSc (Hons) Artificial Intelligence and Data Science, IIT</p>
      <p>
        <strong>GPA {formatGpa(overall)}</strong>, {earned} of {DEGREE_CREDITS} credits
        {honours?.name && `, honours class so far: ${honours.name}`}
      </p>
      {stages.map((stage) => {
        const inStage = counted.filter((m) => m.stage === stage)
        // English has a grade worth showing, even though it doesn't count.
        const shown = modules.filter((m) => m.stage === stage && (inStage.includes(m) || !m.countsTowardsAward))
        return (
          <table key={stage}>
            <thead>
              <tr>
                <th scope="col">Year {stage}</th>
                <th scope="col">Credits</th>
                <th scope="col">Grade</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ code, title, credits, countsTowardsAward }) => (
                <tr key={code}>
                  <td>
                    {code} {title}
                    {!countsTowardsAward && ' (not counted)'}
                  </td>
                  <td>{credits}</td>
                  <td>
                    {grades[code] ?? '–'}
                    {state.resits[code] && ' (resit)'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>
                  Year {stage} GPA
                </th>
                <td>{formatGpa(gpa(inStage, grades, state.points))}</td>
              </tr>
            </tfoot>
          </table>
        )
      })}
      <p>Worked out from grades the student entered. This isn't an RGU or IIT document.</p>
    </div>
  )
}
