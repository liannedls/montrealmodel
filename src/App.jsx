import { useMemo, useState } from 'react'
import './App.css'
import measureData from './data/standardizingMeasures.json'
import { buildRecommendations } from './utils/recommendMeasures'

const questions = [
  {
    key: 'purpose',
    title: 'What are you using these guidelines for?',
    description: 'This is the most important question for tailoring the core dataset.',
    options: [
      { value: 'clinical', label: 'Clinical care' },
      { value: 'academic', label: 'Academic research' },
      { value: 'economic', label: 'Economic / health economics' },
      { value: 'multiple', label: 'Multiple purposes' },
    ],
  },
  {
    key: 'studyType',
    title: 'What type of study are you conducting?',
    options: [
      { value: 'rct', label: 'Randomized Controlled Trial (RCT)' },
      { value: 'observational', label: 'Observational Study' },
      { value: 'registry', label: 'Registry' },
      { value: 'naturalistic', label: 'Naturalistic Study' },
      { value: 'case-series', label: 'Case Series' },
      { value: 'other', label: 'Other' },
    ],
  },
  {
    key: 'treatmentModel',
    title: 'What treatment model are you using?',
    options: [
      { value: 'individual', label: 'Individual therapy' },
      { value: 'group', label: 'Group therapy' },
      { value: 'both', label: 'Both' },
      { value: 'medication', label: 'Medication only' },
      { value: 'other', label: 'Other' },
    ],
  },
  {
    key: 'population',
    title: 'Who is the participant population?',
    options: [
      { value: 'adults', label: 'Adults' },
      { value: 'adolescents', label: 'Adolescents' },
      { value: 'older-adults', label: 'Older adults' },
      { value: 'healthy-volunteers', label: 'Healthy volunteers' },
      { value: 'clinical-population', label: 'Clinical population' },
    ],
  },
]

function App() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState({
    purpose: 'clinical',
    studyType: '',
    treatmentModel: '',
    population: '',
  })
  const [search, setSearch] = useState('')
  const [showSupplementary, setShowSupplementary] = useState(false)
  const [showResults, setShowResults] = useState(false)

  const handleSelect = (value) => {
    const currentKey = questions[step].key
    setAnswers((current) => ({ ...current, [currentKey]: value }))
    if (step < questions.length - 1) {
      setStep((current) => current + 1)
    } else {
      setShowResults(true)
    }
  }

  const handleBack = () => {
    setStep((current) => Math.max(0, current - 1))
  }

  const handleStartOver = () => {
    setStep(0)
    setAnswers({
      purpose: 'clinical',
      studyType: '',
      treatmentModel: '',
      population: '',
    })
    setSearch('')
    setShowSupplementary(false)
    setShowResults(false)
  }

  const filters = useMemo(() => {
    const purpose = answers.purpose === 'multiple' ? 'clinical' : answers.purpose
    return {
      purpose,
      minExperts: 8,
      includeSupplementary: false,
      category: 'all',
      guideline: 'all',
      verdict: 'all',
    }
  }, [answers])

  const recommendations = useMemo(() => {
    return buildRecommendations(measureData, filters)
  }, [filters])

  const filteredRecommendations = useMemo(() => {
    const query = search.toLowerCase().trim()
    if (!query) {
      return recommendations
    }
    return recommendations.filter((entry) => {
      return [entry.item.name, entry.subcategory, entry.category, entry.item.classification]
        .join(' ')
        .toLowerCase()
        .includes(query)
    })
  }, [recommendations, search])

  const groupedRecommendations = useMemo(() => {
    const core = filteredRecommendations.filter((entry) => entry.item.classification !== 'Supplementary')
    const supplementary = filteredRecommendations.filter((entry) => entry.item.classification === 'Supplementary')

    return {
      core,
      supplementary,
    }
  }, [filteredRecommendations])

  const currentQuestion = questions[step]
  const isComplete = showResults || (step === questions.length - 1 && Boolean(answers[currentQuestion.key]))

  const exportChecklist = (format) => {
    const lines = [
      'Recommended checklist',
      `Purpose: ${answers.purpose}`,
      `Study type: ${answers.studyType || 'Not specified'}`,
      `Treatment model: ${answers.treatmentModel || 'Not specified'}`,
      `Population: ${answers.population || 'Not specified'}`,
      '',
      ...groupedRecommendations.core.map((entry) => `- ${entry.item.name} (${entry.category} / ${entry.subcategory})`),
    ]

    if (format === 'pdf') {
      window.print()
      return
    }

    if (format === 'copy') {
      navigator.clipboard.writeText(lines.join('\n'))
    }
  }

  return (
    <main className="app-shell">
      <section className="card">
        <div className="card-header">
          <p className="eyebrow">Decision engine</p>
          <h1>Tell us about your project</h1>
          <p className="subtitle">
            Answer a few short questions and we will generate a tailored core dataset recommendation from the uploaded knowledge base.
          </p>
        </div>

        <div className="progress-bar" aria-label="Wizard progress">
          {questions.map((question, index) => (
            <span key={question.key} className={index <= step ? 'dot active' : 'dot'} />
          ))}
        </div>

        <section className="wizard-panel">
          <div className="wizard-header">
            <div>
              <h2>{currentQuestion.title}</h2>
              {currentQuestion.description ? <p>{currentQuestion.description}</p> : null}
            </div>
            {step > 0 ? (
              <button type="button" className="secondary-button" onClick={handleBack}>
                Back
              </button>
            ) : null}
          </div>
          <div className="option-list">
            {currentQuestion.options.map((option) => (
              <button
                key={option.value}
                type="button"
                className={answers[currentQuestion.key] === option.value ? 'option-card active' : 'option-card'}
                onClick={() => handleSelect(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </section>

        {isComplete ? (
          <section className="result" aria-live="polite">
            <div className="result-header">
              <div>
                <p className="eyebrow">Recommended core dataset</p>
                <h2>{groupedRecommendations.core[0]?.item?.name ?? 'No core results yet'}</h2>
              </div>
              <button type="button" className="primary-button" onClick={handleStartOver}>
                Start Over
              </button>
            </div>
            <div className="result-footer">
              <p>
                {groupedRecommendations.core[0]
                  ? `${groupedRecommendations.core[0].subcategory} • ${groupedRecommendations.core[0].category}`
                  : 'Adjust your selections to see a more tailored recommendation.'}
              </p>
              <div className="action-row">
                <button type="button" className="secondary-button" onClick={() => exportChecklist('pdf')}>
                  Download PDF
                </button>
                <button type="button" className="secondary-button" onClick={() => exportChecklist('copy')}>
                  Copy Checklist
                </button>
              </div>
            </div>
          </section>
        ) : null}

        <section className="data-panel">
          <div className="panel-toolbar">
            <h2>Suggested core domains</h2>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search items"
            />
          </div>

          <div className="summary-grid">
            <div className="summary-card">
              <strong>{groupedRecommendations.core.length}</strong>
              <span>Core items</span>
            </div>
            <div className="summary-card">
              <strong>{groupedRecommendations.supplementary.length}</strong>
              <span>Supplementary items</span>
            </div>
            <div className="summary-card">
              <strong>{answers.purpose}</strong>
              <span>Primary purpose</span>
            </div>
          </div>

          <div className="data-list">
            {groupedRecommendations.core.slice(0, 12).map((entry) => (
              <div key={`${entry.category}-${entry.subcategory}-${entry.item.name}`} className="data-card">
                <div className="card-topline">
                  <strong>{entry.item.name}</strong>
                  <span className="badge core">Core</span>
                </div>
                <p>
                  {entry.subcategory} • {entry.category} • {entry.item.classification}
                </p>
                <small>Score: {entry.score.toFixed(1)}</small>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => setShowSupplementary((current) => !current)}
          >
            {showSupplementary ? 'Hide' : 'Show'} supplementary domains
          </button>

          {showSupplementary ? (
            <div className="data-list supplementary-list">
              {groupedRecommendations.supplementary.slice(0, 8).map((entry) => (
                <div key={`${entry.category}-${entry.subcategory}-${entry.item.name}`} className="data-card">
                  <div className="card-topline">
                    <strong>{entry.item.name}</strong>
                    <span className="badge secondary">Supplementary</span>
                  </div>
                  <p>
                    {entry.subcategory} • {entry.category} • {entry.item.classification}
                  </p>
                  <small>Score: {entry.score.toFixed(1)}</small>
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </section>
    </main>
  )
}

export default App
