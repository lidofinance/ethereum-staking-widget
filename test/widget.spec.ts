// example.spec.ts
import { test, expect } from '@playwright/test';
import { WidgetPage } from './pages/widget.page.js';

test('widget page should contain info', async ({ page }) => {
  const widgetPage = new WidgetPage(page);
  await widgetPage.goto();
  await expect(widgetPage.stakeFormButton).toBeVisible();
  // the stats show N/A for a missing value: a digit means real data
  await expect(widgetPage.totalStaked).toHaveText(/\d/);
  await expect(widgetPage.stakers).toHaveText(/\d/);
});
