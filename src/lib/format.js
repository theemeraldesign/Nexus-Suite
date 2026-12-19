import { TOOLS, CATEGORIES } from '../data/tools.js'

export const displayName = (t) => t.name.replace(/\s*\(alias\)\s*/i, '').trim()
export const displayBlurb = (t) => t.blurb.replace(/\s*\([^)]*\)(\.?)\s*$/, '$1').trim()
export const categoryLabel = (id) => (CATEGORIES.find((c) => c.id === id) || {}).label || id

export const RUN_LABEL = {
  video: 'Get video',
  image: 'Get image',
  audio: 'Get audio',
  links: 'Get links',
  text: 'Get text',
  json: 'Run tool'
}

// Real tools only: no aliases and no sub-routes, so counts and lists never show duplicates.
export const LISTED = TOOLS.filter((t) => !/\(alias\)/i.test(t.name) && !t.slug.includes('/'))
