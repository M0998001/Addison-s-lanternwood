import pathlib
src=pathlib.Path('src')
t=(src/'template.html').read_text()
js='\n'.join((src/f).read_text() for f in ['util.js','math.js','reading.js','science.js','art.js','health.js','history.js','app.js','music.js','shop.js','settings.js','games.js'])
out=t.replace('/*CSS*/',(src/'styles.css').read_text()).replace('/*JS*/',js)
pathlib.Path('index.html').write_text(out)
print(len(out))
