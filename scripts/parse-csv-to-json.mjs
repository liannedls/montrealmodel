import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const inputPath = path.resolve(__dirname, '../public/StandardizingMeasuresRound1 - Round1Tentative.csv')
const outputPath = path.resolve(__dirname, '../src/data/standardizingMeasures.json')

function parseCsv(text) {
  const rows = []
  let currentRow = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]

    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        currentField += '"'
        i += 1
      } else {
        inQuotes = !inQuotes
      }
      continue
    }

    if (char === ',' && !inQuotes) {
      currentRow.push(currentField)
      currentField = ''
      continue
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && text[i + 1] === '\n') {
        i += 1
      }
      currentRow.push(currentField)
      if (currentRow.some((value) => value.trim())) {
        rows.push(currentRow)
      }
      currentRow = []
      currentField = ''
      continue
    }

    currentField += char
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField)
    if (currentRow.some((value) => value.trim())) {
      rows.push(currentRow)
    }
  }

  return rows.map((row) => row.map((value) => value.trim()))
}

function toNumber(value) {
  const parsed = Number.parseInt(value, 10)
  return Number.isNaN(parsed) ? 0 : parsed
}

const rawText = readFileSync(inputPath, 'utf8')
const rows = parseCsv(rawText)

const headerIndex = rows.findIndex((row) => row[0]?.includes('Preliminary Category'))
if (headerIndex === -1) {
  throw new Error('Could not find the header row in the CSV file.')
}

const headers = rows[headerIndex].map((header) => header.replace(/\s+/g, ' ').trim())
const dataRows = rows.slice(headerIndex + 1)

const categories = []
const categoryMap = new Map()

for (const row of dataRows) {
  if (row.every((value) => value === '')) {
    continue
  }

  const [category, subcategory, item, clinicalPurposes, academicPurposes, econPurposes, totalUniqueExperts, tentativeCoreClassification] = row

  if (!category && !subcategory && !item) {
    continue
  }

  const normalizedCategory = category?.trim() ?? ''
  const normalizedSubcategory = subcategory?.trim() ?? ''
  const normalizedItem = item?.trim() ?? ''

  if (!normalizedCategory || !normalizedSubcategory || !normalizedItem) {
    continue
  }

  let categoryEntry = categoryMap.get(normalizedCategory)
  if (!categoryEntry) {
    categoryEntry = { name: normalizedCategory, subcategories: [] }
    categoryMap.set(normalizedCategory, categoryEntry)
    categories.push(categoryEntry)
  }

  let subcategoryEntry = categoryEntry.subcategories.find((entry) => entry.name === normalizedSubcategory)
  if (!subcategoryEntry) {
    subcategoryEntry = { name: normalizedSubcategory, items: [] }
    categoryEntry.subcategories.push(subcategoryEntry)
  }

  subcategoryEntry.items.push({
    name: normalizedItem,
    clinicalPurposes: toNumber(clinicalPurposes),
    academicPurposes: toNumber(academicPurposes),
    econPurposes: toNumber(econPurposes),
    totalUniqueExperts: toNumber(totalUniqueExperts),
    classification: tentativeCoreClassification?.trim() ?? 'Supplementary',
  })
}

const output = {
  source: 'StandardizingMeasuresRound1 - Round1Tentative.csv',
  generatedFrom: 'public CSV',
  categories,
}

writeFileSync(outputPath, JSON.stringify(output, null, 2))
console.log(`Wrote ${categories.length} categories to ${path.relative(process.cwd(), outputPath)}`)
