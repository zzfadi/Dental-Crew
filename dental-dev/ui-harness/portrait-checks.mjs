// Drive the booth on a mock page or the real app backend with a scripted agent turn.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

export async function checkPortrait(page, photoPath = fileURLToPath(new URL('../../dental-crew/ui/src/art/pumpkin-parlour.jpg', import.meta.url))) {
  const booth = page.getByRole('region', { name: 'Portrait booth' })
  const start = booth.getByRole('button', { name: 'Make portrait with Kiro' })
  assert(await start.isDisabled())
  // 0.6.2: the file input's name starts with its visible words (Choose file), then the slot title.
  await booth.getByLabel('Choose file, Face photo', {exact: true}).setInputFiles(photoPath)
  await booth.getByRole('img', {name: 'Face photo preview'}).waitFor()
  assert(await start.isDisabled())
  await booth.getByLabel('Choose file, X-ray (optional)', {exact: true}).setInputFiles(fileURLToPath(new URL('../../test-data/practice/mock-images/commons_basic_panoramic_radiograph.jpg', import.meta.url)))
  await booth.getByRole('img', {name: 'X-ray (optional) preview'}).waitFor()
  await booth.getByRole('radio', {name:'Moonlit phantom'}).check()
  await booth.getByRole('checkbox').check()
  const existing = new Set(await page.locator('[data-print-id]').evaluateAll(nodes => nodes.map(n => n.dataset.printId)))
  await start.click()
  await page.waitForFunction(ids => Array.from(document.querySelectorAll('[data-print-id]')).some(n => !ids.includes(n.dataset.printId)), [...existing], { timeout: 18000 })
  const id = (await page.locator('[data-print-id]').evaluateAll(nodes => nodes.map(n => n.dataset.printId))).find(id => !existing.has(id))
  const print = page.locator(`[data-print-id="${id}"]`)
  await print.waitFor({timeout:18000})
  const download = page.waitForEvent('download')
  await print.getByRole('link').click()
  assert.equal((await download).suggestedFilename(),'pumpkin-parlour.jpg')
  await print.getByRole('button',{name:'Keep',exact:true}).click()
  await print.getByText('Kept print').waitFor()
}
