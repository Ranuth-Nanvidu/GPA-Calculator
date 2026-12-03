import { GRADES } from '../lib/gpa'
import type { Module } from '../lib/modules'
import { Dialog } from './Dialog'

const GRID_GRADES = GRADES.filter((grade) => grade !== 'NS')

export function ModuleDetails({ module, onClose }: { module: Module; onClose: () => void }) {
  const { gradingGrid: grid } = module
  return (
    <Dialog title={module.title} onClose={onClose}>
      <p className="note">
        {module.code}, {module.credits} credits, starts in year {module.stage} semester {module.semester}, SCQF{' '}
        {module.level.toLowerCase()}
      </p>
      <p>{module.aim}</p>

      <h3>Assessment</h3>
      <ul className="assessments">
        {module.assessments.map((assessment, index) => (
          <li key={index}>
            <strong>{assessment.weighting}%</strong>
            <div>
              {assessment.type} <span className="note">({assessment.category.toLowerCase()})</span>
              <p className="note">{assessment.description}</p>
            </div>
          </li>
        ))}
      </ul>

      <h3>How it's graded</h3>
      <p>{module.gradingRule}</p>
      {grid && (
        <div className="table-scroll">
          <table>
            <caption>
              Your module grade, from {grid.rows} (down) and {grid.columns} (across)
            </caption>
            <thead>
              <tr>
                <td />
                {GRID_GRADES.map((grade) => (
                  <th key={grade} scope="col">
                    {grade}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.results.map((results, index) => (
                <tr key={GRID_GRADES[index]}>
                  <th scope="row">{GRID_GRADES[index]}</th>
                  {results.map((result, column) => (
                    <td key={column}>{result}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>What you'll learn</h3>
      <ul>
        {module.outcomes.map((outcome) => (
          <li key={outcome}>{outcome}</li>
        ))}
      </ul>

      <h3>Content</h3>
      <p>{module.content}</p>

      <h3>Before you take it</h3>
      <p>{module.requisites || 'No prerequisites.'}</p>

      <h3>Study hours</h3>
      <ul>
        {module.workload.map(({ type, hours }) => (
          <li key={type}>
            {type}: {hours}
          </li>
        ))}
      </ul>

      {module.reading.length > 0 && (
        <>
          <h3>Reading</h3>
          <ul>
            {module.reading.map(({ text, url }, index) => (
              <li key={index}>{url ? <a href={url}>{text}</a> : text}</li>
            ))}
          </ul>
        </>
      )}

      <p>
        <a href={module.url}>View this module on RGU's site</a>
      </p>
    </Dialog>
  )
}
