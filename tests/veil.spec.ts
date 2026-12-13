import { expect, test } from '@playwright/test';

test('uploads, protects, compares, cleans and downloads a synthetic image', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Your control.');
  await expect(page.getByText('DiffVax ready')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'media/screenshots/' + testInfo.project.name + '-home.png', fullPage: true });
  const workspace = page.locator('#workspace');
  const picker = page.locator('#image-picker');
  const chooser = page.waitForEvent('filechooser');
  await page.getByText('Choose image', { exact: true }).click();
  await (await chooser).setFiles({ name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken') });
  await expect(page.getByRole('alert')).toContainText('damaged');
  await picker.setInputFiles('public/lab/original.png');
  await expect(workspace.getByAltText('Original', { exact: true })).toBeVisible();
  await workspace.getByRole('button', { name: 'Run DiffVax experiment' }).click();
  await expect(workspace.getByText('Running DiffVax')).toBeVisible();
  await expect(workspace.getByText('SSIM')).toBeVisible();
  const slider = workspace.getByRole('slider');
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('51');
  await workspace.getByRole('button', { name: 'Side by side' }).click();
  await expect(slider).toBeHidden();
  await workspace.getByRole('button', { name: 'Actual size' }).click();
  await workspace.getByRole('button', { name: '2×' }).click();
  await workspace.getByRole('button', { name: 'Fit', exact: true }).click();
  await workspace.getByRole('button', { name: 'Show slider' }).click();
  await expect(slider).toBeVisible();
  await workspace.getByRole('button', { name: 'Show difference' }).click();
  await expect(workspace.getByRole('img', { name: 'Amplified RGB differences' })).toBeVisible();
  await workspace.getByRole('button', { name: 'Hide difference' }).click();
  await expect(slider).toBeVisible();
  await workspace.screenshot({ path: 'media/screenshots/' + testInfo.project.name + '-result.png' });
  const protectedDownload = page.waitForEvent('download');
  await workspace.getByRole('link', { name: 'Download PNG' }).click();
  expect((await protectedDownload).suggestedFilename()).toBe('original.veil.png');
  await workspace.getByText('Test in an AI editor', { exact: true }).click();
  const referenceDownload = page.waitForEvent('download');
  await workspace.getByRole('button', { name: 'Download control PNG' }).click();
  expect((await referenceDownload).suggestedFilename()).toBe('original.reference.png');
  await workspace.getByText('Review and clean metadata').click();
  await expect(workspace.getByText(/GPS coordinates/)).toBeVisible();
  const cleanDownload = page.waitForEvent('download');
  await workspace.getByRole('button', { name: 'Download clean copy' }).click();
  expect((await cleanDownload).suggestedFilename()).toBe('original.clean.png');
  const replacement = page.waitForEvent('filechooser');
  await workspace.getByText('Replace image').click();
  await (await replacement).setFiles('public/lab/original.png');
  await expect(workspace.getByRole('heading', { name: 'original.png' })).toBeVisible();
  await workspace.getByRole('button', { name: 'Remove' }).click();
  await expect(workspace.getByText('Choose image', { exact: true })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Protection Lab' }).click();
  await page.getByText('Compare the test images').click();
  await expect(page.locator('#lab').getByAltText('DiffVax output', { exact: true })).toBeVisible();
  await page.getByText('See the controlled inpainting result').click();
  await expect(page.getByText('Edit from DiffVax output', { exact: true })).toBeVisible();
  await expect((await page.request.get('/lab/editing.json')).ok()).toBe(true);
  await page.getByRole('navigation').getByRole('link', { name: 'Privacy' }).click();
  await expect(page).toHaveURL(/#privacy/);
  await page.getByRole('link', { name: 'Read how it works' }).click();
  await expect(page).toHaveURL(/#method/);
  await page.getByRole('link', { name: 'The Making of VEIL' }).click();
  await expect(page).toHaveURL(/#making/);
  const video = await page.request.get('/making-media/desktop-workspace.mp4', { headers: { Range: 'bytes=0-15' } });
  expect(video.status()).toBe(206);
  await expect(page.locator('#making video')).toBeVisible();
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page).toHaveURL(/#settings/);
  const largeType = page.getByRole('button', { name: 'Larger text' });
  await largeType.click();
  await expect(largeType).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await largeType.click();
  await page.getByRole('link', { name: 'VEIL home' }).click();
  await expect(page).toHaveURL(/#headline/);
  await page.getByRole('link', { name: 'Workspace' }).click();
  await expect(page).toHaveURL(/#workspace/);
  expect(errors).toEqual([]);
});

test('offers the install prompt and can dismiss it on mobile', async ({ page }, testInfo) => {
  await page.goto('/#settings');
  await expect(page.getByRole('button', { name: 'Larger text' })).toBeVisible();
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.defineProperty(event, 'prompt', { value: async () => {
      sessionStorage.setItem('veil-prompt-called', '1');
    }});
    window.dispatchEvent(event);
  });
  if (testInfo.project.name === 'mobile') {
    await expect(page.getByText('Keep VEIL on your home screen.')).toBeVisible();
    await page.getByRole('button', { name: 'Later' }).click();
    await expect(page.getByText('Keep VEIL on your home screen.')).toBeHidden();
  }
  await page.locator('#settings').getByRole('button', { name: 'Install VEIL' }).click();
  expect(await page.evaluate(() => sessionStorage.getItem('veil-prompt-called'))).toBe('1');
});

test('accepts a dropped image and surfaces processing errors', async ({ page }) => {
  const fixtureResponse = await page.request.get('/lab/original.png');
  const data = Array.from(await fixtureResponse.body());
  await page.goto('/');
  await page.locator('.image-stage').dispatchEvent('drop', {
    dataTransfer: await page.evaluateHandle(bytes => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array(bytes)], 'dropped.png', { type: 'image/png' }));
      return transfer;
    }, data),
  });
  await expect(page.getByRole('heading', { name: 'dropped.png' })).toBeVisible();
  await page.route('**/api/protect', route => route.fulfill({
    status: 503, json: { detail: 'Test fixture: model unavailable.' },
  }));
  await page.getByRole('button', { name: 'Run DiffVax experiment' }).click();
  await expect(page.getByRole('alert')).toHaveText('Test fixture: model unavailable.');
});

test('caches the app shell without caching image API requests', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const paths = await page.evaluate(async () => {
    const cache = (await caches.keys()).find(name => name.startsWith('veil-shell-'));
    return cache ? (await (await caches.open(cache)).keys()).map(request => new URL(request.url).pathname) : [];
  });
  expect(paths).toContain('/');
  expect(paths.some(path => path.startsWith('/api/'))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Your control.');
  await expect(page.getByText('Local host unavailable')).toBeVisible();
});
