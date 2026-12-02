"""Serve dist/ over HTTP before running: public content works without JavaScript."""
import os,json,unittest
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
BASE=os.getenv('VINCULAR_PUBLIC_URL','http://127.0.0.1:18747')
class Publication(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw=sync_playwright().start()
        cls.browser=cls.pw.chromium.launch(headless=True,**({} if os.getenv('BROWSER_CHANNEL')=='chromium' else {'channel':'chrome'}))
    @classmethod
    def tearDownClass(cls):cls.browser.close();cls.pw.stop()
    def test_static_pages_work_without_javascript(self):
        context=self.browser.new_context(java_script_enabled=False)
        page=context.new_page()
        for route,title in [('/','Cada história'),('/sobre/','Danielle Faria'),('/atendimento/orientacao-parental/','Orientação parental'),('/contato/','Contato')]:
            page.goto(BASE+route)
            expect(page.locator('main h1')).to_contain_text(title)
            self.assertGreater(page.locator('main').inner_text().__len__(),80)
            self.assertEqual(page.locator('a[href="#profissional"],a[href="#paciente"]').count(),0)
        context.close()
    def test_public_build_rejects_demo_routes_and_preserves_navigation(self):
        page=self.browser.new_page()
        page.goto(BASE+'/sobre/',wait_until='networkidle')
        expect(page.locator('main h1')).to_have_text('Danielle Faria')
        expect(page.locator('header .navigation a').first).to_have_attribute('href','/atendimentos/')
        page.goto(BASE+'/#painel/editar/pagina-inicial',wait_until='networkidle')
        expect(page.locator('main')).to_contain_text('Acesso indisponível')
        expect(page.locator('#cover-form')).to_have_count(0)
        page.close()
    def test_assets_and_deploy_scope(self):
        files=[p.relative_to(ROOT/'dist').as_posix() for p in (ROOT/'dist').rglob('*') if p.is_file()]
        self.assertTrue(all(not p.startswith(('tests/','audit/','src/','.venv/')) for p in files))
        html=(ROOT/'dist/index.html').read_text(encoding='utf-8')
        self.assertNotIn('data:image/webp;base64,',html)
        self.assertIn('property="og:title"',html)
        page=self.browser.new_page();page.goto(BASE+'/',wait_until='networkidle')
        self.assertTrue(page.locator('.hero img').evaluate('(e)=>e.complete&&e.naturalWidth>0'))
        page.close()
if __name__=='__main__':
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(Publication))
    (ROOT/'audit/publication-results.json').write_text(json.dumps({'tests':result.testsRun,'failures':len(result.failures),'errors':len(result.errors)},indent=2))
    raise SystemExit(not result.wasSuccessful())
