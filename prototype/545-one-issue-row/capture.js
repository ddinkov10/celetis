async (page) => {
  const base = 'http://127.0.0.1:<port>';
  const out = '.celetis/scratch/captures';
  const sizes = [[1920, 1080], [1536, 864], [1366, 768], [768, 1024], [414, 896], [360, 800]];
  for (const v of ['0', '1'])
    for (const tab of ['queue', 'history'])
      for (const [width, height] of sizes) {
        const t = await page.context().newPage();
        await t.setViewportSize({ width, height });
        await t.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
        await t.goto(base);
        await t.evaluate((name) => {
          localStorage.setItem('celetis:area', 'board');
          localStorage.setItem('celetis:tab', name);
        }, tab);
        await t.goto('about:blank');
        await t.goto(`${base}/?v=${v}`);
        await t.waitForTimeout(2000);
        await t.evaluate(() => {
          document.querySelector('.proto-picker').style.display = 'none';
        });
        await t.screenshot({ path: `${out}/${v}-${tab}-${width}x${height}.png` });
        await t.close();
      }
};
