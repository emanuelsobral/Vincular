"""New user-visible flows from the audit; inherited helpers, independent cases."""
import json,unittest
from test_project import ProjectTests,JSONResult,OUT,expect

class Improvements(ProjectTests):
    def tearDown(self):
        errors=list(self.errors)
        super().tearDown()
        self.assertEqual(errors,[],'O fluxo não deve gerar erros JavaScript')

    def test_new_article_metadata_and_stable_route(self):
        self.go('painel/blog')
        self.page.get_by_role('button',name='Criar artigo de exemplo').click()
        for name,value in {'title':'Artigo revisado fictício','category':'Teste','body':'Conteúdo fictício de teste.','author':'Autoria de teste','source':'Publicação de teste','sourceUrl':'https://example.com/original','publishedAt':'2025-01-01','postedAt':'2026-11-29'}.items():
            self.page.locator(f'#article-form [name="{name}"]').fill(value)
        self.page.locator('[name="reviewed"]').check()
        self.page.get_by_role('button',name='Publicar no piloto').click()
        expect(self.page.locator('#dialog')).not_to_be_visible()
        link=self.page.get_by_role('link',name='Artigo revisado fictício')
        route=link.get_attribute('href')[1:]
        self.page.evaluate('articles.reverse();render(false)')
        self.go(route)
        expect(self.page.locator('main')).to_contain_text('Autoria de teste')
        expect(self.page.locator('main')).to_contain_text('Publicado em 01/01/2025')
        expect(self.page.locator('main')).to_contain_text('Postado em 29/11/2026')
        expect(self.page.locator('main')).not_to_contain_text('Revisão profissional pendente')

    def test_new_concurrent_tab_write_does_not_overwrite(self):
        other=self.context.new_page()
        other.goto(self.page.url,wait_until='networkidle')
        self.create_task(title='Criada na primeira aba')
        expect(self.page.locator('#notice')).to_contain_text('Envio confirmado')
        result=other.evaluate("""async()=>{try{await savePilot();return 'unexpected success'}catch(e){return e.message}}""")
        self.assertIn('Outra aba',result)
        other.close()

    def test_new_settings_draft_preview_publish_restore(self):
        self.go('painel/editar/apresentacao')
        self.page.locator('[name="bio"]').fill('Apresentação fictícia revisada.')
        self.page.get_by_role('button',name='Guardar rascunho').click()
        self.go('sobre')
        expect(self.page.locator('main')).not_to_contain_text('Apresentação fictícia revisada.')
        self.go('painel/editar/apresentacao')
        self.page.get_by_role('button',name='Conferir prévia').click()
        expect(self.page.locator('#modal')).to_contain_text('Apresentação fictícia revisada.')
        self.page.keyboard.press('Escape')
        self.page.get_by_role('button',name='Publicar conteúdo',exact=True).click()
        self.page.get_by_role('button',name='Confirmar publicação').click()
        self.go('sobre')
        expect(self.page.locator('main')).to_contain_text('Apresentação fictícia revisada.')
        self.go('painel/editar/apresentacao')
        self.page.get_by_role('button',name='Restaurar versão anterior').click()
        self.page.get_by_role('button',name='Restaurar conteúdo',exact=True).click()
        self.go('sobre')
        expect(self.page.locator('main')).not_to_contain_text('Apresentação fictícia revisada.')

    def test_new_contact_updates_actual_whatsapp_link(self):
        self.go('painel/editar/contato')
        self.page.locator('[name="location"]').fill('Cidade de teste')
        self.page.get_by_role('button',name='Publicar conteúdo',exact=True).click()
        self.page.get_by_role('button',name='Confirmar publicação').click()
        self.go('contato')
        expect(self.page.locator('main')).to_contain_text('Cidade de teste')
        expect(self.page.locator('main a[href*="wa.me"]')).to_have_attribute('href', __import__('re').compile('https://wa.me/5513988807364'))

    def test_new_services_publish_escaped_text(self):
        self.go('painel/editar/atendimentos')
        self.page.locator('[name="body-0"]').fill('Texto fictício <img src=x onerror=alert(1)>')
        self.page.locator('[name="modalities-0"]').fill('Online — exemplo')
        self.page.get_by_role('button',name='Publicar conteúdo',exact=True).click()
        self.page.get_by_role('button',name='Confirmar publicação').click()
        self.go('atendimento/infancia')
        expect(self.page.locator('main')).to_contain_text('<img src=x onerror=alert(1)>')
        self.assertEqual(self.page.locator('main img[src="x"]').count(),0)
        expect(self.page.locator('main')).to_contain_text('Online — exemplo')

    def test_new_task_persists_after_reload(self):
        self.create_task(title='Persistência fictícia')
        expect(self.page.locator('#notice')).to_contain_text('Envio confirmado')
        self.page.reload(wait_until='networkidle')
        expect(self.page.locator('main')).to_contain_text('Persistência fictícia')

    def test_new_file_reply_persists_and_downloads(self):
        self.go('meu-espaco/caio/tarefas')
        self.page.get_by_role('button',name='Responder',exact=True).click()
        self.page.locator('[name="method"]').select_option('file')
        self.page.locator('[name="attachment"]').set_input_files({'name':'resposta.txt','mimeType':'text/plain','buffer':b'Conteudo persistido'})
        self.page.get_by_role('button',name='Entregar resposta').click()
        expect(self.page.locator('#notice')).to_contain_text('Resposta entregue')
        self.page.reload(wait_until='networkidle')
        self.page.get_by_role('button',name='Ver devolução').click()
        with self.page.expect_download() as download:
            self.page.get_by_role('button',name='Baixar arquivo').click()
        self.assertEqual(__import__('pathlib').Path(download.value.path()).read_bytes(),b'Conteudo persistido')

    def test_new_file_size_limit_preserves_input(self):
        self.go('meu-espaco/caio/tarefas')
        self.page.get_by_role('button',name='Responder',exact=True).click()
        self.page.locator('[name="method"]').select_option('file')
        self.page.locator('[name="attachment"]').set_input_files({'name':'grande.txt','mimeType':'text/plain','buffer':b'x'*(5*1024*1024+1)})
        self.page.get_by_role('button',name='Entregar resposta').click()
        expect(self.page.locator('#reply-form .error')).to_contain_text('5 MB')
        self.assertEqual(self.page.locator('[name="attachment"]').evaluate('(e)=>e.files.length'),1)

    def test_new_library_reuse_and_archive(self):
        self.go('painel/biblioteca')
        self.page.get_by_role('button',name='Guardar material na biblioteca').click()
        self.page.locator('[name="body"]').fill('Orientação reutilizável')
        self.page.get_by_role('button',name='Guardar material',exact=True).click()
        expect(self.page.locator('#dialog')).not_to_be_visible()
        self.page.get_by_role('button',name='Compartilhar',exact=True).click()
        self.page.locator('[name="owner"]').select_option('caio')
        self.page.get_by_role('button',name='Conferir envio').click()
        self.page.get_by_role('button',name='Confirmar envio').click()
        expect(self.page.locator('#dialog')).not_to_be_visible()
        self.go('meu-espaco/caio/materiais')
        expect(self.page.locator('main')).to_contain_text('Orientação reutilizável')
        self.go('painel/biblioteca')
        self.page.get_by_role('button',name='Arquivar',exact=True).click()
        self.page.get_by_role('button',name='Confirmar',exact=True).click()
        expect(self.page.locator('#dialog')).not_to_be_visible()
        self.page.reload(wait_until='networkidle')
        expect(self.page.locator('main')).to_contain_text('Nenhum material guardado')
        self.go('painel/dados')
        self.page.get_by_role('button',name='Reativar',exact=True).click()
        self.page.get_by_role('button',name='Confirmar',exact=True).click()
        expect(self.page.locator('#dialog')).not_to_be_visible()
        self.go('painel/biblioteca')
        expect(self.page.locator('main')).to_contain_text('Orientação reutilizável')

    def test_new_preview_enlarge_crop_and_keyboard(self):
        self.page.set_viewport_size({'width':390,'height':844})
        self.editor()
        self.page.get_by_role('button',name='Centralizar foto').click()
        expect(self.page.locator('#value-y')).to_have_text('50%')
        self.page.get_by_label('Computador',exact=True).check()
        self.page.get_by_role('button',name='Ampliar prévia').click()
        expect(self.page.locator('.enlarged-preview')).to_be_visible()
        self.assertEqual(self.page.locator('.enlarged-preview iframe').evaluate('(e)=>e.offsetWidth'),1200)
        self.page.keyboard.press('Escape')
        expect(self.page.get_by_role('button',name='Ampliar prévia')).to_be_focused()

    def test_new_backup_round_trip(self):
        self.create_task(title='Registro para restaurar')
        expect(self.page.locator('#notice')).to_contain_text('Envio confirmado')
        self.go('painel/dados')
        with self.page.expect_download() as download:
            self.page.get_by_role('button',name='Exportar cópia completa').click()
        backup=__import__('pathlib').Path(download.value.path()).read_bytes()
        self.create_task(title='Registro posterior')
        expect(self.page.locator('#notice')).to_contain_text('Envio confirmado')
        self.go('painel/dados')
        self.page.locator('[name="backup"]').set_input_files({'name':'copia.json','mimeType':'application/json','buffer':backup})
        self.page.get_by_role('button',name='Conferir restauração').click()
        self.page.get_by_role('button',name='Restaurar cópia',exact=True).click()
        expect(self.page.locator('#notice')).to_contain_text('Cópia restaurada')
        self.go('painel/tarefas')
        expect(self.page.locator('main')).to_contain_text('Registro para restaurar')
        expect(self.page.locator('main')).not_to_contain_text('Registro posterior')

    def test_new_filters_and_stable_task_ids(self):
        self.create_task(title='Atividade Helena')
        expect(self.page.locator('#notice')).to_contain_text('Envio confirmado')
        self.page.locator('[name="person"]').select_option('helena')
        expect(self.page.locator('[data-record]:visible')).to_have_count(1)
        self.page.evaluate('tasks.reverse();render(false)')
        self.page.get_by_role('button',name='Ver tarefa').first.click()
        expect(self.page.locator('#modal')).to_contain_text('Atividade Helena')

if __name__=='__main__':
    suite=unittest.TestSuite(Improvements(name) for name in unittest.defaultTestLoader.getTestCaseNames(Improvements) if name.startswith('test_new_'))
    result=unittest.TextTestRunner(verbosity=2,resultclass=JSONResult).run(suite)
    (OUT/'improvements-results.json').write_text(json.dumps({'tests':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),'results':result.records},ensure_ascii=False,indent=2),encoding='utf-8')
    raise SystemExit(not result.wasSuccessful())
