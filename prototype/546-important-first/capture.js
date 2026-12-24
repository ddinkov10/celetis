async (page) => {
  const base = 'http://127.0.0.1:<port>';
  const out = '.celetis/scratch/captures';
  const sizes = [[1920, 1080], [1536, 864], [1366, 768], [768, 1024], [414, 896], [360, 800]];
  const jobs = [];
  for (const v of ['0', '1']) {
    for (const area of ['home', 'coordinator', 'throughput']) for (const size of sizes) jobs.push([v, area, size, 'busy']);
    jobs.push([v, 'home', [1536, 864], 'rest']);
  }
  for (const [v, area, [width, height], data] of jobs) {
    const t = await page.context().newPage();
    await t.setViewportSize({ width, height });
    await t.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await t.goto(base);
    await t.evaluate((name) => {
      localStorage.clear();
      localStorage.setItem('celetis:area', name);
    }, area);
    await t.goto('about:blank');
    await t.goto(base + '/?v=' + v + (data === 'rest' ? '&data=rest' : ''));
    await t.waitForTimeout(1800);
    await t.evaluate(() => {
      document.querySelector('.proto-picker').style.display = 'none';
    });
    await t.screenshot({ path: out + '/' + v + '-' + area + (data === 'rest' ? '-rest' : '') + '-' + width + 'x' + height + '.png' });
    await t.close();
  }
};
