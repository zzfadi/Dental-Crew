// Data is bundled at build time: no API calls, no storage, no permissions.
export interface Finding { tooth: string | null; tooth_universal?: string | null; finding: string; confidence: 'low' | 'medium' | 'high'; location_note?: string }

// Label like "#30 (FDI 46)"; FDI only if Universal is missing.
export function toothLabel(f: Finding): string {
  if (!f.tooth) return 'General'
  return f.tooth_universal ? `#${f.tooth_universal} (FDI ${f.tooth})` : `FDI ${f.tooth}`
}
export interface Result {
  image_path: string; image_type: string; findings: Finding[]
  notes_considered: string[]; follow_ups: string[]; disclaimer: string
}
export const DISCLAIMER = 'For dentist review only. Not a diagnosis. Not medical advice.'

const batch = import.meta.glob('../../reports/batch/*.json', { eager: true, import: 'default' }) as Record<string, Result>
const fixtures = import.meta.glob('../../reports/fixtures/*.json', { eager: true, import: 'default' }) as Record<string, Result>

// One case per image; a batch result wins over the smoke fixture.
const byImage = new Map<string, Result>()
for (const r of [...Object.values(fixtures), ...Object.values(batch)]) {
  byImage.set(r.image_path.replace(/^dental-crew\/reports\/fixtures\//, 'fixture/'), r)
}
export const cases: Result[] = [...byImage.values()].sort((a, b) => a.image_path.localeCompare(b.image_path))

export interface Sample { id: string; title: string; fields: { label: string; text: string }[]; svg: string }
const md = import.meta.glob('../../reports/halloween/*.md', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>
const svg = import.meta.glob('../../reports/halloween/*.svg', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>

function parse(id: string, src: string): Sample {
  const title = (src.match(/^#\s+(.+)$/m)?.[1] ?? id).trim()
  const fields: Sample['fields'] = []
  for (const m of src.matchAll(/\*\*([^*]+?):\*\*\s*([\s\S]*?)(?=\n\*\*[^*]+?:\*\*|$)/g)) {
    if (m[1] === 'Picture') continue
    fields.push({ label: m[1], text: m[2].replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`/g, '').trim() })
  }
  return { id, title, fields, svg: Object.entries(svg).find(([p]) => p.endsWith(`/${id}.svg`))?.[1] ?? '' }
}
export const samples: Sample[] = Object.entries(md)
  .filter(([p]) => !p.endsWith('SAMPLES.md'))
  .map(([p, s]) => parse(p.split('/').pop()!.replace('.md', ''), s))
