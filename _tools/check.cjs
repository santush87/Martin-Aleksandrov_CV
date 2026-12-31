// Run against _tools/preview.py. The optional browser tooling stays off the site.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright-core');

const site = 'http://127.0.0.1:8751/Martin-Aleksandrov_CV/';
const pdf = 'Martin-Aleksandrov-CV.pdf';
const pdfPath = path.join(__dirname, '..', pdf);
const destinations = ['experience', 'portfolio', 'skill', 'education', 'contact'];

async function checkDestination(page, id) {
  await page.waitForURL(site + '#' + id);
  await page.waitForFunction(name => {
    const header = document.querySelector('header').getBoundingClientRect();
    const heading = document.querySelector('#' + name + ' h2').getBoundingClientRect();
    const active = document.querySelectorAll('nav a[aria-current="location"]');
    return header.top === 0 && heading.top >= header.bottom && heading.bottom <= innerHeight
      && active.length === 1 && active[0].hash === '#' + name;
  }, id, { timeout: 3000 });
}

async function checkNavigation(page) {
  const menu = page.locator('#menu-toggle');
  const mobile = await menu.isVisible();
  const links = page.locator('nav a');
  assert.deepEqual(await links.evaluateAll(items => items.map(item => item.hash.slice(1))), destinations);
  if (mobile) {
    await menu.press('Enter');
    await page.keyboard.press('Tab');
    assert(await links.first().evaluate(item => item === document.activeElement));
    await page.keyboard.press('Escape');
    assert(await menu.evaluate(item => item === document.activeElement));
    assert(await links.first().isHidden());
  }
  for (const id of destinations) {
    if (mobile) {
      const y = await page.evaluate(() => scrollY);
      await menu.click();
      assert.equal(await page.evaluate(() => scrollY), y);
    }
    await page.locator('nav a[href="#' + id + '"]').click();
    await checkDestination(page, id);
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.evaluate(() => document.activeElement.id), id);
  }
  await page.goBack();
  await checkDestination(page, 'education');
  await page.goForward();
  await checkDestination(page, 'contact');
  await page.locator('.monogram').press('Enter');
  await page.waitForURL(site + '#top');
  await page.waitForFunction(() => scrollY === 0 && !document.querySelector('nav [aria-current]'));
}

async function exportCV(browser) {
  const page = await browser.newPage();
  const response = await page.goto(site);
  assert.equal(response.status(), 200);
  assert.equal(await response.text(), await fs.readFile(path.join(__dirname, '..', 'index.html'), 'utf8'));
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('.portfolio-link').getAttribute('href'),
    'https://santush87.github.io/Martin-Aleksandrov_CV/');
  await page.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: true, tagged: true });
  await page.close();
}

async function checkProjectSources(page) {
  const projects = page.locator('#portfolio > div > article');
  const repos = ['configuration_management_service', 'EV-ChargingStationAPI'];
  assert.equal(await projects.count(), repos.length);
  for (const [index, repo] of repos.entries()) {
    const project = projects.nth(index);
    const base = 'https://github.com/santush87/' + repo;
    assert.equal(await project.locator('h4 a').getAttribute('href'), base);
    const links = await project.locator('a:not(h4 a)').evaluateAll(items => items.map(a => a.href));
    const revisions = new Set();
    for (const url of links) {
      assert(url.startsWith(base + '/'), 'Unexpected source repository: ' + url);
      const source = url.slice(base.length + 1);
      assert.match(source, /^(?:tree|blob)\/[0-9a-f]{40}\/.+/);
      revisions.add(source.split('/')[1]);
    }
    assert.equal(revisions.size, 1, 'Mixed source revisions in ' + repo);
    assert(links.some(url => url.includes('/src/test/')), 'Missing test link in ' + repo);
  }

  const tooling = page.locator('#portfolio .project-group').first();
  assert.match(await tooling.locator('h3').innerText(), /in development/i);
  const sdlc = tooling.getByRole('link', { name: 'AI-Native SDLC', exact: true });
  assert.equal(await sdlc.count(), 1);
  assert.equal(await sdlc.getAttribute('href'), 'https://github.com/santush87/ai-native-sdlc');
}

async function check(page, width) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });

  await page.goto(site);
  await checkProjectSources(page);
  const theme = page.locator('#theme');
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await page.waitForFunction(dark =>
      document.querySelector('#theme').getAttribute('aria-pressed') === String(dark),
      colorScheme === 'dark');
    await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  }
  await theme.press('Space');
  await page.reload();
  assert.equal(await theme.getAttribute('aria-pressed'), 'false');

  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto');
  for (const id of ['top', 'about', ...destinations]) {
    await page.goto('about:blank');
    await page.goto(site + '#' + id);
    if (destinations.includes(id)) await checkDestination(page, id);
    else assert.equal(await page.evaluate(() => scrollY), 0);
  }
  assert(await page.locator('a[href^="https:"]').evaluateAll(links => links.every(link =>
    link.target === '_blank' && link.relList.contains('noopener') && link.relList.contains('noreferrer')
    && document.getElementById(link.getAttribute('aria-describedby'))?.textContent.includes('new tab'))));

  await checkNavigation(page);
  const roles = page.locator('.timeline details');
  const implementation = page.locator('.implementation');
  assert.deepEqual(await roles.evaluateAll(items => items.map(item => item.open)), [true, false, false]);
  assert.equal(await implementation.getAttribute('open'), null);
  for (const entry of [...(await roles.all()), implementation]) {
    const summary = entry.locator('summary');
    const body = entry.locator(':scope > :nth-child(2)');
    const initiallyOpen = await body.isVisible();
    for (const key of ['Enter', 'Space']) {
      await summary.press(key);
      const expanded = key === 'Enter' ? !initiallyOpen : initiallyOpen;
      assert.equal(await body.isVisible(), expanded);
      assert.equal(await entry.evaluate(item => item.open), expanded);
      assert.equal(await page.locator('header').evaluate(el => el.getBoundingClientRect().top), 0);
      assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
      if (await entry.locator('ul').count()) {
        assert(await summary.locator('.task').isVisible());
        assert.equal(await entry.locator('li').count(), 2);
      }
    }
  }

  await page.locator('.primary').press('Enter');
  await page.waitForURL(site + '#portfolio');
  assert((await page.locator('#work').textContent()).includes('Selected projects'));
  const sticky = await page.locator('#work').evaluate(el => getComputedStyle(el).position === 'sticky');
  assert.equal(sticky, width > 960);
  await page.locator('input:checked').focus();
  for (const [key, result] of [['ArrowLeft', '0 stations'], ['ArrowRight', '1 station'], ['ArrowRight', '2 stations']]) {
    await page.keyboard.press(key);
    assert.equal(await page.locator('output').innerText(), 'Expected ' + result);
  }

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('a[download]').click()]);
  assert.equal(download.suggestedFilename(), pdf);
  assert.deepEqual(await fs.readFile(await download.path()), await fs.readFile(pdfPath));
  assert.deepEqual(errors, []);
  console.log(width, 'OK');
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    if (process.argv.includes('--export-pdf')) await exportCV(browser);
    for (const width of [360, 390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' });
      await check(page, width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
