import { expect, Locator, Page } from '@playwright/test';
import { HOME_PATH } from 'consts/urls';

export class WidgetPage {
  readonly page: Page;
  readonly title: Locator;
  readonly stakeFormButton: Locator;
  readonly totalStaked: Locator;
  readonly stakers: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = this.page.locator('h1', { hasText: 'Liquid staking' });
    this.stakeFormButton = this.page.locator('main button', {
      hasText: /^(Connect wallet|Switch to .+)$/,
    });
    this.totalStaked = this.page.getByTestId('totalStaked');
    this.stakers = this.page.getByTestId('stakers');
  }

  async goto() {
    await this.page.goto(HOME_PATH);
    await expect(this.title).toBeVisible();
  }
}
