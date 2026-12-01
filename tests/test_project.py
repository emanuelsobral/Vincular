"""Browser regression tests for the real HTML, with isolated fictional data."""
import base64
import json
import os
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
BASE = os.getenv("VINCULAR_BASE_URL", (ROOT / "index.html").as_uri())
OUT = ROOT / "audit"
SERVICES = ["infancia", "adolescencia", "vida-adulta", "familia", "orientacao-parental"]
ROUTES = ["inicio", "atendimentos", "sobre", "contato", "conteudos", "leitura/0", "leitura/1",
          *["atendimento/" + s for s in SERVICES], "paciente", "profissional",
          *["painel/" + s for s in ["materiais", "tarefas", "devolucoes", "blog", "biblioteca", "dados", "editar", "editar/pagina-inicial", "editar/apresentacao", "editar/atendimentos", "editar/contato"]],
          "painel/blog/leitura/0", "meu-espaco/caio/materiais", "meu-espaco/caio/tarefas",
          "meu-espaco/helena/materiais", "meu-espaco/helena/tarefas", "meu-espaco/helena/materiais/leitura/1"]


class ProjectTests(unittest.TestCase):
    def test_saved_cover_clears_pending_changes(self):
        self.editor()
        self.page.locator('[name="title"]').fill('Uma nova frase para a capa')
        self.assertTrue(self.page.evaluate('Boolean(coverWorkingCopy)'))
        self.page.get_by_role('button', name='Guardar rascunho').click()
        self.assertFalse(self.page.evaluate('Boolean(coverWorkingCopy)'))
        self.go('painel/materiais')
        self.editor()
        expect(self.page.locator('[name="title"]')).to_have_value('Uma nova frase para a capa')

    def test_reply_method_switch_preserves_file(self):
        self.go('meu-espaco/caio/tarefas')
        self.page.get_by_role('button', name='Responder', exact=True).click()
        self.page.locator('[name="method"]').select_option('file')
        self.page.locator('[name="attachment"]').set_input_files({
            'name': 'resposta.txt', 'mimeType': 'text/plain', 'buffer': b'Resposta ficticia'})
        self.page.locator('[name="method"]').select_option('text')
        self.page.locator('[name="method"]').select_option('file')
        self.assertEqual(self.page.locator('[name="attachment"]').evaluate('(el)=>el.files[0].name'), 'resposta.txt')
        self.page.get_by_role('button', name='Entregar resposta').click()
        expect(self.page.locator('#modal')).to_contain_text('resposta.txt')

    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        executable = os.getenv("BROWSER_EXECUTABLE")
        cls.browser = cls.pw.chromium.launch(headless=True, **(
            {"executable_path": executable} if executable else ({} if os.getenv('BROWSER_CHANNEL')=='chromium' else {"channel": "chrome"})))
        OUT.mkdir(exist_ok=True)
        (OUT / "screenshots").mkdir(exist_ok=True)
        protocol = "http" if BASE.startswith("http") else "file"
        (OUT / f"environment-{protocol}.json").write_text(json.dumps({
            "browser": cls.browser.version, "base": BASE,
            "viewports": [320, 390, 620, 780, 1024, 1440], "routes": len(ROUTES)
        }, indent=2), encoding="utf-8")

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.context = self.browser.new_context(viewport={"width": 1440, "height": 1000},
                                                reduced_motion="reduce", accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.set_default_timeout(4000)
        self.page.goto(BASE + "#inicio", wait_until="networkidle")

    def tearDown(self):
        if self.errors:
            (OUT / (self._testMethodName + "-console.json")).write_text(
                json.dumps(self.errors, ensure_ascii=False, indent=2), encoding="utf-8")
        self.context.close()

    def go(self, route):
        self.page.evaluate("route => location.hash = route", route)
        self.page.wait_for_function("!document.querySelector('main').dataset.leave")
        # hashchange is queued; wait for the next browser task before assertions.
        self.page.wait_for_timeout(30)

    def editor(self):
        self.go("painel/editar/pagina-inicial")
        expect(self.page.locator("#cover-form")).to_be_visible()
        expect(self.page.frame_locator("iframe").locator(".hero")).to_be_visible()

    def publish(self):
        self.page.get_by_role("button", name="Publicar alterações", exact=True).click()
        self.page.get_by_role("button", name="Confirmar publicação", exact=True).click()
        expect(self.page.locator("#notice")).to_contain_text("Capa publicada")

    def create_task(self, owner="helena", title="Tarefa de teste", body="Orientação fictícia"):
        self.go("painel/tarefas")
        self.page.get_by_role("button", name="Criar tarefa", exact=True).click()
        self.page.locator('#task-form [name="owner"]').select_option(owner)
        self.page.locator('#task-form [name="title"]').fill(title)
        self.page.locator('#task-form [name="body"]').fill(body)
        self.page.get_by_role("button", name="Conferir envio", exact=True).click()
        expect(self.page.locator(".dispatch-review")).to_contain_text("Helena Costa" if owner == "helena" else "Caio Almeida")
        self.page.get_by_role("button", name="Confirmar envio", exact=True).click()

    def reply(self, text="Resposta fictícia"):
        self.go("meu-espaco/caio/tarefas")
        self.page.get_by_role("button", name="Responder", exact=True).click()
        self.page.locator('[name="answer"]').fill(text)
        self.page.get_by_role("button", name="Entregar resposta", exact=True).click()

    def test_responsive_routes(self):
        for width in [320, 390, 620, 780, 1024, 1440]:
            self.page.set_viewport_size({"width": width, "height": 1000})
            for route in ROUTES:
                with self.subTest(width=width, route=route):
                    self.go(route)
                    expect(self.page.locator("main h1")).to_have_count(1)
                    self.assertFalse(self.page.evaluate("document.documentElement.scrollWidth > innerWidth + 1"))
                    self.assertEqual(self.errors, [])

    def test_whatsapp_destinations_and_messages(self):
        messages = set()
        for slug in SERVICES:
            self.go("atendimento/" + slug)
            link = self.page.locator('main a[href^="https://wa.me/"]')
            uri = urlparse(link.get_attribute("href"))
            self.assertEqual(uri.netloc, "wa.me")
            self.assertEqual(uri.path, "/5513988807364")
            messages.add(parse_qs(uri.query)["text"][0])
            self.assertIn("noopener", link.get_attribute("rel"))
        self.assertEqual(len(messages), 5)

    def test_family_is_distinct_from_parental(self):
        self.page.locator('.care-card[href="#atendimento/familia"]').click()
        expect(self.page.locator("h1")).to_have_text("Atendimento familiar")
        self.go("atendimento/orientacao-parental")
        expect(self.page.locator("h1")).to_have_text("Orientação parental")

    def test_keyboard_menu_and_skip(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.keyboard.press("Tab")
        expect(self.page.locator(".skip")).to_be_focused()
        self.page.keyboard.press("Enter")
        expect(self.page.locator("main")).to_be_focused()
        menu = self.page.locator('[aria-controls="mobile-menu"]')
        menu.focus()
        self.page.keyboard.press("Enter")
        expect(menu).to_have_attribute("aria-expanded", "true")
        self.page.keyboard.press("Escape")
        expect(menu).to_have_attribute("aria-expanded", "false")
        expect(menu).to_be_focused()

    def test_dialog_escape_and_focus_return(self):
        self.go("painel/tarefas")
        button = self.page.get_by_role("button", name="Criar tarefa", exact=True)
        button.click()
        expect(self.page.locator("#modal-heading")).to_be_focused()
        self.page.keyboard.press("Escape")
        expect(self.page.locator("dialog")).not_to_be_visible()
        expect(button).to_be_focused()

    def test_preview_device_sizes_and_live_content(self):
        self.editor()
        for width in [1440, 390, 320, 1024]:
            self.page.set_viewport_size({"width": width, "height": 1000})
            for device in [1200, 390, 1200]:
                self.page.locator(f'input[name="screen"][value="{device}"]').check()
                self.page.wait_for_function("""width=>{
                    const f=document.querySelector('.preview-shell iframe');
                    return f.contentWindow.innerWidth===width &&
                      Math.abs(f.getBoundingClientRect().height-f.parentElement.clientHeight)<=2;
                }""", arg=device)
                data = self.page.locator(".preview-shell").evaluate("""s=>{
                    const f=s.querySelector('iframe'), d=f.contentDocument;
                    return {width:f.contentWindow.innerWidth,height:s.clientHeight,
                      frame:f.getBoundingClientRect().height,scene:d.querySelector('.cover-scene').getBoundingClientRect().height,
                      innerHeight:parseFloat(f.style.height),image:d.querySelector('img').naturalWidth};} """)
                self.assertEqual(data["width"], device)
                self.assertLessEqual(abs(data["height"] - data["frame"]), 2)
                self.assertGreaterEqual(data["innerHeight"], data["scene"])
                self.assertGreater(data["image"], 0)
        self.page.locator('[name="title"]').fill("Prévia de teste")
        self.page.locator('[name="caption"]').fill("Legenda de teste")
        expect(self.page.frame_locator("iframe").locator("h1")).to_have_text("Prévia de teste")
        expect(self.page.frame_locator("iframe").locator("figcaption")).to_have_text("Legenda de teste")

    def test_draft_reload_publish_restore(self):
        self.editor()
        self.page.locator('[name="title"]').fill("Capa de teste")
        self.page.get_by_role("button", name="Guardar rascunho").click()
        self.page.reload(wait_until="networkidle")
        expect(self.page.locator('[name="title"]')).to_have_value("Capa de teste")
        self.go("inicio")
        expect(self.page.locator("h1")).to_contain_text("Cada história")
        self.editor()
        self.publish()
        self.page.reload(wait_until="networkidle")
        self.go("inicio")
        expect(self.page.locator("h1")).to_have_text("Capa de teste")
        self.editor()
        self.page.get_by_role("button", name="Restaurar versão anterior").click()
        self.page.get_by_role("button", name="Restaurar capa", exact=True).click()
        self.go("inicio")
        expect(self.page.locator("h1")).to_contain_text("Cada história")

    def test_photo_publish_restore(self):
        self.editor()
        png = self.page.evaluate("""()=>{const c=document.createElement('canvas');c.width=80;c.height=60;
            const x=c.getContext('2d');x.fillStyle='#405437';x.fillRect(0,0,80,60);return c.toDataURL().split(',')[1]}""")
        self.page.locator('[name="photo"]').set_input_files({"name": "teste.png", "mimeType": "image/png", "buffer": base64.b64decode(png)})
        expect(self.page.locator("#cover-status")).to_contain_text("Foto pronta")
        self.page.locator('[name="alt"]').fill("Retângulo verde de teste")
        self.publish()
        self.go("inicio")
        expect(self.page.locator(".hero-art img")).to_have_attribute("alt", "Retângulo verde de teste")
        self.assertTrue(self.page.locator(".hero-art img").get_attribute("src").startswith("data:image/jpeg;"))
        self.editor()
        self.page.get_by_role("button", name="Restaurar versão anterior").click()
        self.page.get_by_role("button", name="Restaurar capa", exact=True).click()
        self.go("inicio")
        self.assertTrue(self.page.locator(".hero-art img").get_attribute("src").startswith("data:image/webp;"))

    def test_invalid_photo_keeps_existing_content(self):
        self.editor()
        self.page.locator('[name="title"]').fill("Texto preservado")
        self.page.locator('[name="photo"]').set_input_files({"name": "invalid.png", "mimeType": "image/png", "buffer": b"not an image"})
        expect(self.page.locator("#cover-form .error")).to_contain_text("Não foi possível abrir")
        expect(self.page.locator('[name="title"]')).to_have_value("Texto preservado")

    def test_storage_quota_failure_keeps_edits(self):
        self.editor()
        self.page.locator('[name="title"]').fill("Não perder")
        self.page.evaluate("()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}}")
        self.page.get_by_role("button", name="Guardar rascunho").click()
        expect(self.page.locator("#cover-form .error")).to_contain_text("Não foi possível salvar")
        expect(self.page.locator('[name="title"]')).to_have_value("Não perder")

    def test_conflicting_revision_is_rejected(self):
        self.editor()
        self.page.get_by_role("button", name="Guardar rascunho").click()
        self.page.locator('[name="title"]').fill("Conflito")
        self.page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('vincular.cover.v1'));
            s.revision++;localStorage.setItem('vincular.cover.v1',JSON.stringify(s))}""")
        self.page.get_by_role("button", name="Guardar rascunho").click()
        expect(self.page.locator("#cover-form .error")).to_contain_text("outra aba")

    def test_corrupt_json_falls_back_safely(self):
        self.page.evaluate("localStorage.setItem('vincular.cover.v1','{invalid')")
        self.page.reload(wait_until="networkidle")
        expect(self.page.locator("h1")).to_contain_text("Cada história")
        self.assertEqual(self.errors, [])

    def test_task_delivery_review_replacement(self):
        self.create_task()
        self.go("meu-espaco/caio/tarefas")
        expect(self.page.locator("main")).not_to_contain_text("Tarefa de teste")
        self.go("meu-espaco/helena/tarefas")
        self.page.get_by_role("button", name="Responder", exact=True).click()
        self.page.locator('[name="answer"]').fill("Resposta da Helena")
        self.page.get_by_role("button", name="Entregar resposta").click()
        expect(self.page.locator("dialog")).to_contain_text("Resposta da Helena")
        self.go("painel/devolucoes")
        self.page.get_by_role("button", name="Revisar", exact=True).click()
        self.page.get_by_role("button", name="Marcar como revisada").click()
        expect(self.page.locator("dialog")).to_contain_text("Danielle revisou a resposta")
        self.go("meu-espaco/helena/tarefas")
        self.page.get_by_role("button", name="Ver devolução").click()
        self.page.get_by_role("button", name="Substituir devolução").click()
        self.page.locator('[name="answer"]').fill("Resposta substituída")
        self.page.get_by_role("button", name="Entregar resposta").click()
        expect(self.page.locator(".task-history")).to_contain_text("substituiu a resposta")
        expect(self.page.locator("dialog .type")).to_contain_text("Aguardando revisão")

    def test_article_share_preserves_private_guidance(self):
        self.go("painel/materiais")
        self.page.get_by_role("button", name="Compartilhar material").click()
        self.page.locator('[name="owner"]').select_option("helena")
        self.page.locator('[name="articleId"]').select_option("0")
        self.page.locator('#material-form [name="body"]').fill("Orientação exclusiva de teste")
        self.page.get_by_role("button", name="Conferir envio").click()
        self.page.get_by_role("button", name="Confirmar envio").click()
        self.go("meu-espaco/helena/materiais")
        expect(self.page.locator("main")).to_contain_text("Orientação exclusiva de teste")
        self.go("meu-espaco/caio/materiais")
        expect(self.page.locator("main")).not_to_contain_text("Orientação exclusiva de teste")
        self.go("leitura/0")
        expect(self.page.locator("main")).not_to_contain_text("Orientação exclusiva de teste")

    def test_unassigned_article_deep_link_blocked_in_selected_profile(self):
        self.go("meu-espaco/caio/materiais/leitura/1")
        expect(self.page.locator("main")).to_contain_text("indisponível")

    def test_drive_rejects_lookalike_host(self):
        self.go("meu-espaco/caio/tarefas")
        self.page.get_by_role("button", name="Responder", exact=True).click()
        self.page.locator('[name="method"]').select_option("drive")
        for url in ["https://drive.google.com.evil.example/file", "https://drive.google.com@evil.example/file", "http://drive.google.com/file"]:
            self.page.locator('[name="drive"]').fill(url)
            self.page.get_by_role("button", name="Entregar resposta").click()
            expect(self.page.locator("#reply-form .error")).to_contain_text("Use um link HTTPS")
        self.page.locator('[name="drive"]').fill("https://drive.google.com/file/d/ficticio/view")
        self.page.get_by_role("button", name="Entregar resposta").click()
        expect(self.page.locator("dialog")).to_contain_text("Abrir link do Drive")

    def test_file_reply_can_be_downloaded(self):
        self.go("meu-espaco/caio/tarefas")
        self.page.get_by_role("button", name="Responder", exact=True).click()
        self.page.locator('[name="method"]').select_option("file")
        self.page.locator('[name="attachment"]').set_input_files({"name": "resposta.txt", "mimeType": "text/plain", "buffer": b"Resposta ficticia"})
        self.page.get_by_role("button", name="Entregar resposta").click()
        with self.page.expect_download() as info:
            self.page.get_by_role("button", name="Baixar arquivo").click()
        download = info.value
        self.assertEqual(download.suggested_filename, "resposta.txt")
        self.assertEqual(Path(download.path()).read_bytes(), b"Resposta ficticia")

    def test_html_input_rendered_as_text(self):
        payload = '<img src=x onerror="window.injected=1">'
        self.reply(payload)
        expect(self.page.locator("dialog .reply-text")).to_have_text(payload)
        self.assertIsNone(self.page.evaluate("window.injected"))
        self.assertEqual(self.page.locator("dialog img").count(), 0)

    def test_blog_publish_and_read(self):
        self.go("painel/blog")
        self.page.get_by_role("button", name="Criar artigo de exemplo").click()
        self.page.locator('[name="title"]').fill("Artigo de teste")
        self.page.locator('[name="category"]').fill("Categoria de teste")
        self.page.locator('[name="body"]').fill("Primeiro parágrafo.\nSegundo parágrafo.")
        self.page.get_by_role("button", name="Publicar no piloto").click()
        self.go("conteudos")
        self.page.get_by_role("link", name="Artigo de teste Categoria de teste").click()
        expect(self.page.locator("h1")).to_have_text("Artigo de teste")
        expect(self.page.locator("article")).to_contain_text("Segundo parágrafo.")

    def test_long_content_does_not_overflow(self):
        self.create_task(title="T" * 120, body="L" * 1500)
        self.page.set_viewport_size({"width": 320, "height": 900})
        for route in ["painel/tarefas", "meu-espaco/helena/tarefas"]:
            self.go(route)
            self.assertFalse(self.page.evaluate("document.documentElement.scrollWidth > innerWidth + 1"))

    def test_reduced_motion_has_no_running_animation(self):
        self.assertEqual(self.page.evaluate("document.getAnimations().filter(a=>a.playState==='running').length"), 0)
        self.go("atendimento/infancia")
        self.assertEqual(self.page.evaluate("document.getAnimations().filter(a=>a.playState==='running').length"), 0)

    # Requirements below deliberately remain failing when a product defect is present.
    # Do not turn them into expectedFailure or weaken them to match broken behavior.
    def test_unsaved_cover_survives_navigation_or_warns(self):
        self.editor()
        self.page.locator('[name="title"]').fill("Edição ainda não salva")
        prompts = []
        self.page.on("dialog", lambda d: (prompts.append(d.message), d.dismiss()))
        self.page.locator('.side a[href="#painel/materiais"]').click()
        self.editor()
        preserved = self.page.locator('[name="title"]').input_value() == "Edição ainda não salva"
        self.assertTrue(prompts or preserved, "Edição descartada ao navegar, sem aviso nem recuperação")

    def test_reply_method_switch_preserves_text(self):
        self.go("meu-espaco/caio/tarefas")
        self.page.get_by_role("button", name="Responder", exact=True).click()
        self.page.locator('[name="answer"]').fill("Minha resposta em andamento")
        self.page.locator('[name="method"]').select_option("drive")
        self.page.locator('[name="method"]').select_option("text")
        expect(self.page.locator('[name="answer"]')).to_have_value("Minha resposta em andamento")

    def test_invalid_profile_does_not_select_another_person(self):
        self.go("meu-espaco/inexistente/materiais")
        expect(self.page.locator("main")).not_to_contain_text("Caio Almeida")

    def test_invalid_article_has_unavailable_state(self):
        self.go("leitura/99999")
        expect(self.page.locator("main")).to_contain_text("indisponível")

    def test_corrupt_draft_date_does_not_crash_editor(self):
        self.editor()
        self.page.get_by_role("button", name="Guardar rascunho").click()
        self.page.evaluate("""()=>{const s=JSON.parse(localStorage.getItem('vincular.cover.v1'));
            s.draftAt='invalid-date';localStorage.setItem('vincular.cover.v1',JSON.stringify(s))}""")
        self.page.reload(wait_until="networkidle")
        self.assertEqual(self.errors, [], "Data inválida salva não deve derrubar a tela")
        expect(self.page.locator("#cover-form")).to_be_visible()

    def test_successful_save_restores_keyboard_focus(self):
        self.editor()
        self.page.locator('[name="title"]').fill("Rascunho de teclado")
        self.page.get_by_role("button", name="Guardar rascunho").click()
        self.assertNotEqual(self.page.evaluate("document.activeElement.tagName"), "BODY",
                            "Salvar recria o formulário e perde o foco do teclado")

    def test_error_focus_points_to_invalid_field(self):
        self.go("meu-espaco/caio/tarefas")
        self.page.get_by_role("button", name="Responder", exact=True).click()
        self.page.locator('[name="method"]').select_option("drive")
        self.page.locator('[name="drive"]').fill("https://example.com/arquivo")
        self.page.get_by_role("button", name="Entregar resposta").click()
        expect(self.page.locator('[name="drive"]')).to_be_focused()


class JSONResult(unittest.TextTestResult):
    records = []

    def addSuccess(self, test):
        super().addSuccess(test)
        self.records.append({"test": test.id(), "status": "passed"})

    def addFailure(self, test, err):
        super().addFailure(test, err)
        self.records.append({"test": test.id(), "status": "failed", "detail": self._exc_info_to_string(err, test)})

    def addError(self, test, err):
        super().addError(test, err)
        self.records.append({"test": test.id(), "status": "error", "detail": self._exc_info_to_string(err, test)})

    def addSubTest(self, test, subtest, err):
        super().addSubTest(test, subtest, err)
        if err:
            self.records.append({"test": str(subtest), "status": "failed", "detail": self._exc_info_to_string(err, test)})


if __name__ == "__main__":
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(ProjectTests)
    result = unittest.TextTestRunner(verbosity=2, resultclass=JSONResult).run(suite)
    (OUT / "test-results.json").write_text(json.dumps({
        "tests": result.testsRun, "failures": len(result.failures), "errors": len(result.errors),
        "results": result.records
    }, ensure_ascii=False, indent=2), encoding="utf-8")
    raise SystemExit(0 if result.wasSuccessful() else 1)
