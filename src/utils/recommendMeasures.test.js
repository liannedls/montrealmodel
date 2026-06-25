import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildRecommendations } from './recommendMeasures.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const measureData = JSON.parse(readFileSync(path.resolve(__dirname, '../data/standardizingMeasures.json'), 'utf8'))

test('excludes supplementary items by default and returns ranked results', () => {
  const results = buildRecommendations(measureData, {
    purpose: 'clinical',
    minExperts: 10,
    includeSupplementary: false,
    category: 'all',
  })

  assert.ok(results.length > 0)
  assert.ok(results.every(({ item }) => item.classification !== 'Supplementary'))
  assert.ok(results[0].score >= results[results.length - 1].score)
})

test('includes supplementary items when requested', () => {
  const results = buildRecommendations(measureData, {
    purpose: 'economic',
    minExperts: 1,
    includeSupplementary: true,
    category: 'all',
  })

  assert.ok(results.some(({ item }) => item.classification === 'Supplementary'))
})

test('supports guideline and verdict filtering', () => {
  const syntheticData = {
    categories: [
      {
        name: 'Intervention characteristics',
        subcategories: [
          {
            name: 'Target population',
            items: [
              {
                name: 'Primary indication',
                clinicalPurposes: 10,
                academicPurposes: 6,
                econPurposes: 4,
                totalUniqueExperts: 15,
                classification: 'Academic',
                guidelineTags: ['CONSORT (incl. NPT, SPI)'],
                revisedVerdict: 'Academic',
              },
              {
                name: 'Consent process',
                clinicalPurposes: 2,
                academicPurposes: 1,
                econPurposes: 1,
                totalUniqueExperts: 4,
                classification: 'Supplementary',
                guidelineTags: ['GCP/FDA'],
                revisedVerdict: 'Supplementary Only',
              },
            ],
          },
        ],
      },
    ],
  }

  const results = buildRecommendations(syntheticData, {
    purpose: 'academic',
    minExperts: 10,
    includeSupplementary: false,
    category: 'all',
    guideline: 'CONSORT (incl. NPT, SPI)',
    verdict: 'Academic',
  })

  assert.equal(results.length, 1)
  assert.equal(results[0].item.name, 'Primary indication')
})
