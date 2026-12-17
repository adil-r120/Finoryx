import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, '../../docs/frontend/screenshots/phase-7-1');

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(overflow).toBe(false);
}

test.describe('Phase 7.1 Visual & Functional Verification', () => {
  test('verifies login, register, themes, 9 viewports, RBAC, and captures screenshots', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Expected 401/403 from intentional negative tests log network errors in Chromium console
        if (!text.includes('401') && !text.includes('403') && !text.includes('status of 401')) {
          consoleErrors.push(text);
        }
      }
    });

    // 1. Login desktop light & dark
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-desktop-light.png'), fullPage: true });

    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-desktop-dark.png'), fullPage: true });

    // Switch back to light for consistent light screenshots first
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // 2. Check all 9 viewports on /login
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertNoHorizontalOverflow(page);
    }

    // Mobile login screenshot
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-mobile.png'), fullPage: true });

    // 3. Password visibility toggle & validation
    await page.setViewportSize({ width: 1280, height: 720 });
    const pwdInput = page.getByLabel(/^password$/i);
    await expect(pwdInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: /show password/i }).click();
    await expect(pwdInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: /hide password/i }).click();

    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/username or email is required/i)).toBeVisible();

    // Invalid login test
    await page.getByLabel(/username or email/i).fill('nonexistent_e2e_user');
    await pwdInput.fill('WrongPass!123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByRole('alert')).toBeVisible();

    // 4. Register page desktop & mobile
    await page.getByRole('link', { name: /create account/i }).click();
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'register-desktop.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'register-mobile.png'), fullPage: true });

    await page.setViewportSize({ width: 1280, height: 720 });
    const uniqueUser = `e2e_cust_${Date.now().toString().slice(-6)}`;
    const custPass = process.env.E2E_CUST_PASS || 'SynthCust!12345';
    await page.getByLabel(/^username$/i).fill(uniqueUser);
    await page.getByLabel(/email address/i).fill(`${uniqueUser}@example.com`);
    await page.getByLabel(/^password$/i).fill(custPass);
    await page.getByLabel(/confirm password/i).fill(custPass);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/your customer account has been created/i)).toBeVisible();

    // 5. Login as registered CUSTOMER
    await page.getByLabel(/username or email/i).fill(uniqueUser);
    await page.getByLabel(/^password$/i).fill(custPass);
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/customer/);
    await expect(page.getByText(`Welcome, ${uniqueUser}`)).toBeVisible();
    await expect(page.getByText('$0.00')).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // Verify JWT is NOT in localStorage or sessionStorage
    const storageCheck = await page.evaluate(() => ({
      localKeys: Object.keys(localStorage),
      sessionKeys: Object.keys(sessionStorage),
      localValues: Object.values(localStorage),
    }));
    expect(storageCheck.sessionKeys.length).toBe(0);
    expect(storageCheck.localValues.some((v) => v.includes('eyJ'))).toBe(false);

    // Customer dashboard light & dark screenshots
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-dashboard-light.png'), fullPage: true });
    await page.getByRole('button', { name: /switch to dark mode/i }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'customer-dashboard-dark.png'), fullPage: true });
    await page.getByRole('button', { name: /switch to light mode/i }).click();

    // Sidebar collapse & screenshot
    await page.getByRole('button', { name: /collapse sidebar/i }).click();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'sidebar-collapsed.png'), fullPage: true });
    await page.getByRole('button', { name: /expand sidebar/i }).click();

    // Tablet dashboard screenshot (768x1024)
    await page.setViewportSize({ width: 768, height: 1024 });
    await assertNoHorizontalOverflow(page);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'tablet-dashboard.png'), fullPage: true });

    // Mobile navigation drawer screenshot (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await assertNoHorizontalOverflow(page);
    await page.getByRole('button', { name: /open navigation menu/i }).click();
    await expect(page.getByRole('dialog', { name: /mobile navigation/i })).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-navigation.png'), fullPage: true });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: /mobile navigation/i })).toBeHidden();

    // Unauthorized route access check as CUSTOMER (client-side navigation preserves in-memory JWT)
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page.getByRole('heading', { name: /access denied/i })).toBeVisible();
    await page.getByRole('button', { name: /go to my workspace/i }).click();
    await expect(page).toHaveURL(/\/customer/);

    // Account dropdown & logout
    await page.getByRole('button', { name: new RegExp(uniqueUser, 'i') }).click();
    await page.getByRole('menuitem', { name: /sign out/i }).click();
    await expect(page).toHaveURL(/\/login/);

    // 6. Error routes: /session-expired and /404
    await page.goto('/session-expired');
    await expect(page.getByRole('heading', { name: /session expired/i })).toBeVisible();
    await page.goto('/does-not-exist');
    await expect(page.getByRole('heading', { name: /page not found/i })).toBeVisible();

    // 7. Admin & Analyst dashboards (when demo passwords are supplied by test runner)
    const adminPass = process.env.E2E_DEMO_ADMIN_PASS;
    const analystPass = process.env.E2E_DEMO_ANALYST_PASS;

    if (adminPass) {
      await page.goto('/login');
      await page.getByLabel(/username or email/i).fill('demo_admin');
      await page.getByLabel(/^password$/i).fill(adminPass);
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/admin/);
      await expect(page.getByText('User Management', { exact: true })).toBeVisible();
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-dashboard.png'), fullPage: true });
      await page.getByRole('button', { name: /sign out/i }).first().click();
      await expect(page).toHaveURL(/\/login/);
    }

    if (analystPass) {
      await page.goto('/login');
      await page.getByLabel(/username or email/i).fill('demo_analyst');
      await page.getByLabel(/^password$/i).fill(analystPass);
      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page).toHaveURL(/\/analyst/);
      await expect(page.getByText('Customer Segments', { exact: true })).toBeVisible();
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'analyst-dashboard.png'), fullPage: true });
      await page.getByRole('button', { name: /sign out/i }).first().click();
      await expect(page).toHaveURL(/\/login/);
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
