import { expect, test } from '@playwright/test'

test('demo onboarding and responsive transaction flow', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Take control of your everyday finances/i })).toBeVisible()
  await page.getByRole('button', { name: /Explore demo/i }).click()
  await expect(page).toHaveURL(/\/app/)
  await expect(page.getByText('Demo mode', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.goto('/transactions/new?type=expense')
  await page.getByLabel('Description').fill('Test expense')
  await page.getByRole('button', { name: /Save transaction/i }).click()
  await expect(page).toHaveURL(/\/transactions/)
  await expect(page.getByText('Test expense')).toBeVisible()
  await page.getByText('Test expense').click()
  await page.getByRole('button', { name: /Edit/i }).click()
  await page.getByLabel('Description').fill('Updated expense')
  await page.getByRole('button', { name: /Save changes/i }).click()
  await expect(page.getByRole('heading', { name: 'Updated expense' })).toBeVisible()
  await page.goto('/budgets')
  await page.getByRole('button', { name: /Add budget/i }).click()
  await page.getByLabel('Category').fill('Healthcare')
  await page.getByLabel('Monthly limit').fill('2000')
  await page.getByRole('button', { name: /Save budget/i }).click()
  await expect(page.getByText('Healthcare')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('account routes are protected and login exposes registration', async ({ page }) => {
  await page.goto('/connect')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  await page.getByRole('tab', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Create your SpendSync account' })).toBeVisible()
  await expect(page.getByLabel('Full name')).toBeVisible()
  await expect(page.getByLabel('Email address')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
})

test('mobile shell keeps profile settings accessible and every main route within the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /Explore demo/i }).click()
  await expect(page).toHaveURL(/\/app/)

  const bottomNavigation = page.getByRole('navigation', { name: 'Mobile navigation' })
  await expect(bottomNavigation.getByRole('link', { name: 'Settings' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Open profile and settings' }).click()
  await expect(page.locator('.mobile-drawer').getByRole('link', { name: 'Settings' })).toBeVisible()
  await expect(page.locator('.mobile-drawer').getByRole('button', { name: /Install SpendSync|SpendSync installed/ })).toBeVisible()
  await page.locator('.mobile-drawer').getByRole('button', { name: 'Close navigation' }).click()

  for (const route of ['/app', '/transactions', '/transactions/new?type=expense', '/budgets', '/analytics', '/calendar', '/investments', '/sheets', '/settings']) {
    await page.goto(route)
    await expect(page.locator('.page-content')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), route).toBe(true)
  }
})
