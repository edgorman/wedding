import { expect, test } from '@playwright/test'

test('the page loads with the RSVP form', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Katie & Edward' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send RSVP' })).toBeAttached()
})

test('/robots.txt and /sitemap.xml answer', async ({ page, request }) => {
  expect((await request.get('/robots.txt')).ok()).toBe(true)

  const response = await request.get('/sitemap.xml')
  expect(response.ok()).toBe(true)
  const xml = await response.text()
  const root = await page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, 'application/xml')
    return doc.querySelector('parsererror') ? null : doc.documentElement.localName
  }, xml)
  expect(root).toBe('urlset')
  expect(xml).toContain('<loc>')
})

// An iPhone opens its calendar only for this type, and a missing file would answer with the page.
test('/wedding.ics is served as a calendar', async ({ request }) => {
  const response = await request.get('/wedding.ics')
  expect(response.headers()['content-type']).toContain('text/calendar')
})

test('the deployment is marked noindex outside production', async ({ request }) => {
  const response = await request.get('/')
  expect(response.ok()).toBe(true)
  expect(response.headers()['x-robots-tag']).toBe('noindex')
})

test('/api reaches the private backend through the Worker', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.ok()).toBe(true)
  expect(await response.json()).toMatchObject({ status: 'ok' })
})
