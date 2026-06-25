export function buildRecommendations(measureData, filters = {}) {
  const {
    purpose = 'clinical',
    minExperts = 0,
    includeSupplementary = false,
    category = 'all',
    guideline = 'all',
    verdict = 'all',
  } = filters

  const normalizedPurpose = purpose.toLowerCase()
  const normalizedCategory = category.toLowerCase()
  const normalizedGuideline = guideline.toLowerCase()
  const normalizedVerdict = verdict.toLowerCase()

  const allItems = measureData.categories.flatMap((categoryEntry) =>
    categoryEntry.subcategories.flatMap((subcategoryEntry) =>
      subcategoryEntry.items.map((item) => ({
        category: categoryEntry.name,
        subcategory: subcategoryEntry.name,
        item,
      })),
    ),
  )

  const filtered = allItems.filter(({ category: categoryName, item }) => {
    const meetsExperts = item.totalUniqueExperts >= minExperts
    const meetsSupplementary = includeSupplementary || item.classification !== 'Supplementary'
    const matchesCategory =
      normalizedCategory === 'all' || categoryName.toLowerCase().includes(normalizedCategory)
    const matchesGuideline =
      normalizedGuideline === 'all' ||
      item.guidelineTags?.some((tag) => tag.toLowerCase().includes(normalizedGuideline)) ||
      false
    const matchesVerdict =
      normalizedVerdict === 'all' ||
      item.revisedVerdict?.toLowerCase() === normalizedVerdict ||
      item.classification?.toLowerCase() === normalizedVerdict ||
      false

    return meetsExperts && meetsSupplementary && matchesCategory && matchesGuideline && matchesVerdict
  })

  return filtered
    .map(({ category, subcategory, item }) => {
      const score = computeScore(item, normalizedPurpose, category, subcategory)
      return { category, subcategory, item, score }
    })
    .sort((a, b) => b.score - a.score)
}

function computeScore(item, purpose, category, subcategory) {
  let score = 0

  score += item.totalUniqueExperts * 0.05

  if (purpose === 'clinical') {
    score += item.clinicalPurposes * 0.6
  } else if (purpose === 'academic') {
    score += item.academicPurposes * 0.6
  } else if (purpose === 'economic') {
    score += item.econPurposes * 0.6
  }

  if (item.classification.includes('Clinical')) {
    score += 8
  }
  if (item.classification.includes('Academic')) {
    score += 8
  }
  if (item.classification.includes('Economic')) {
    score += 8
  }
  if (item.classification === 'All Purposes') {
    score += 10
  }

  const categoryBoost = category.toLowerCase().includes('intervention') ? 2 : 0
  const subcategoryBoost = subcategory.toLowerCase().includes('intervention') ? 1 : 0
  score += categoryBoost + subcategoryBoost

  return score
}
