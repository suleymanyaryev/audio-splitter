import { expect, test, type Page } from '@playwright/test'

/*
The track list in a real browser, where hover exists: the 40 s fixture (three tone bursts, two 2 s
silences) split into three tracks by "Find splits (2)", the splits at 9.5 s and 30.5 s.
*/
async function openSplitFile(page: Page) {
  await page.goto('/')
  await page.locator('input[type="file"]').setInputFiles('e2e/fixtures/bursts.m4a')
  await page.getByRole('button', { name: 'Find splits (2)' }).click()
  await expect(page.getByRole('button', { name: /^Select track 3/ })).toBeVisible()
}

const row = (page: Page, trackNumber: number) =>
  page.locator('tbody tr').filter({ has: page.getByLabel(`Name of track ${trackNumber}`) })

test('hovering a row shows its Delete split, which is hidden at rest', async ({ page }) => {
  await openSplitFile(page)
  const button = page.getByRole('button', { name: 'Delete split 2' })

  await expect(button).toHaveCSS('opacity', '0')

  await row(page, 3).hover()

  await expect(button).toHaveCSS('opacity', '1')
})

test('unchecking a track leaves it out of the export', async ({ page }) => {
  await openSplitFile(page)
  const box = page.getByRole('checkbox', { name: 'Include track 2' })
  await expect(page.getByText('3 of 3 included')).toBeVisible()

  await box.click()

  await expect(box).not.toBeChecked()
  await expect(page.getByText('2 of 3 included')).toBeVisible()
})

test('clicking a Start time selects the split there, in the Split view', async ({ page }) => {
  await openSplitFile(page)

  await page.getByRole('button', { name: 'Select split 2 at 0:00:30.50' }).click()

  await expect(page.getByRole('radio', { name: 'Split' })).toBeChecked()
  await expect(page.getByRole('heading', { name: '0:00:30.50' })).toBeVisible()
})
