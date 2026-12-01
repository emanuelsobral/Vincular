"""Generate the double-clickable index.html and an isolated deployment directory."""
from pathlib import Path
import base64,re,argparse,json,shutil,os,html as html_tools
ROOT=Path(__file__).resolve().parents[1]
def assemble(external=False):
    css=(ROOT/'src/styles.css').read_text(encoding='utf-8')
    app='\n'.join(p.read_text(encoding='utf-8') for p in sorted((ROOT/'src').glob('*.js')))
    html=(ROOT/'src/template.html').read_text(encoding='utf-8').replace('{{CSS}}',css).replace('{{JS}}',app)
    def asset(m):
        p=ROOT/'assets'/m[1]
        if external:return '/assets/'+p.name
        mime={'.ico':'image/x-icon','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'}[p.suffix]
        return 'data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode()
    return re.sub(r'\{\{ASSET:([^}]+)\}\}',asset,html)
def main():
    parser=argparse.ArgumentParser();parser.add_argument('--publish',action='store_true');parser.add_argument('--content',type=Path);parser.add_argument('--domain',default=os.getenv('SITE_URL',''));args=parser.parse_args()
    (ROOT/'index.html').write_text(assemble(),encoding='utf-8')
    if args.publish:
        out=ROOT/'dist';out.mkdir(exist_ok=True)
        shutil.copytree(ROOT/'assets',out/'assets',dirs_exist_ok=True)
        content=json.loads(args.content.read_text(encoding='utf-8')) if args.content else None
        if content and content.get('version')!=1:raise ValueError('Unsupported content version')
        config='window.VINCULAR_PUBLIC=true;window.VINCULAR_CONTENT='+json.dumps(content,ensure_ascii=False).replace('<','\\u003c')+';'
        html=assemble(True).replace('<head>','<head><script>'+config+'</script>',1)
        generate_pages(out,html,config,content,args.domain)
    print('Built index.html'+(' and dist/' if args.publish else ''))
def generate_pages(out,html,config,content,domain):
    from playwright.sync_api import sync_playwright
    from urllib.parse import urlparse
    if domain and (urlparse(domain).scheme!='https' or not urlparse(domain).netloc):raise ValueError('Use an HTTPS site domain')
    domain=domain.rstrip('/')
    source=out/'render-source.html'
    source.write_text(assemble().replace('<head>','<head><script>'+config+'</script>',1),encoding='utf-8')
    routes=['inicio','atendimentos','sobre','conteudos','contato']+['atendimento/'+s for s in ['infancia','adolescencia','vida-adulta','familia','orientacao-parental']]
    routes+=['leitura/'+a['id'] for a in (content or {}).get('articles',[]) if a.get('reviewed') and not a.get('archived')]
    if any(not re.fullmatch(r'[a-zA-Z0-9/-]+',r) or '..' in r for r in routes):raise ValueError('Unsafe route')
    def path(route):return '/' if route=='inicio' else '/'+route+'/'
    with sync_playwright() as pw:
        channel=os.getenv('BROWSER_CHANNEL','chrome')
        browser=pw.chromium.launch(headless=True,**({'channel':channel} if channel!='chromium' else {}))
        page=browser.new_page(viewport={'width':1200,'height':800},reduced_motion='reduce')
        page.goto(source.as_uri(),wait_until='networkidle')
        if content:
            page.evaluate('(c)=>{validateSite(c.site);validateCoverState({published:c.cover,revision:0});}',content)
        for route in routes:
            page.evaluate('(r)=>location.hash=r',route)
            page.wait_for_timeout(50)
            page.wait_for_function('!document.querySelector("main").dataset.leave')
            title=page.title()
            parts=page.evaluate('''()=>Object.fromEntries(['header','principal','footer'].map(id=>[id,document.getElementById(id).innerHTML]))''')
            rendered=html
            for id,body in parts.items():
                # Replace embedded assets with cacheable URLs in the static markup.
                for asset in (ROOT/'assets').iterdir():
                    encoded=base64.b64encode(asset.read_bytes()).decode()
                    body=re.sub(r'data:image/[^;]+;base64,'+re.escape(encoded),'/assets/'+asset.name,body)
                body=re.sub(r'href="#([^" ]+)"',lambda m:'href="'+(path(m[1]) if m[1] in routes else '#'+m[1])+'"',body)
                tag={'header':'header','principal':'main','footer':'footer'}[id]
                rendered=re.sub(r'(<'+tag+r'[^>]*id="'+id+r'"[^>]*>).*?(</'+tag+'>)',lambda m:m[1]+body+m[2],rendered,count=1,flags=re.S)
            rendered=re.sub(r'<title>.*?</title>','<title>'+html_tools.escape(title)+'</title>',rendered,count=1)
            description='Conheça '+title.replace(' · Vincular','')+' e converse com Danielle sobre os atendimentos da Vincular.'
            rendered=re.sub(r'<meta name="description"[^>]*>','<meta name="description" content="'+html_tools.escape(description,quote=True)+'">',rendered,count=1)
            meta='<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:title" content="'+html_tools.escape(title,quote=True)+'"><meta property="og:description" content="'+html_tools.escape(description,quote=True)+'">'
            if domain:meta+='<link rel="canonical" href="'+html_tools.escape(domain+path(route),quote=True)+'"><meta property="og:url" content="'+html_tools.escape(domain+path(route),quote=True)+'"><meta property="og:image" content="'+html_tools.escape(domain+'/assets/social.png',quote=True)+'">'
            rendered=rendered.replace('</head>',meta+'<script>window.VINCULAR_ROUTE='+json.dumps(route)+'</script></head>',1)
            target=out/path(route).strip('/') if route!='inicio' else out
            target.mkdir(parents=True,exist_ok=True)
            (target/'index.html').write_text(rendered,encoding='utf-8')
        page.evaluate("location.hash='inicio'");page.wait_for_timeout(100);page.evaluate('document.fonts.ready');page.screenshot(path=str(out/'assets/social.png'),clip={'x':0,'y':0,'width':1200,'height':630})
        browser.close()
    source.unlink()
    (out/'404.html').write_text(html.replace('<head>','<head><meta name="robots" content="noindex"><script>window.VINCULAR_ROUTE="indisponivel"</script>',1),encoding='utf-8')
    portal_tpl=ROOT/'src/portal.html'
    if portal_tpl.exists():
        import hashlib
        (out/'portal').mkdir(exist_ok=True)
        css=(ROOT/'src/styles.css').read_text(encoding='utf-8')
        portal_html=portal_tpl.read_text(encoding='utf-8').replace('{{CSS}}',css)
        for js_name in ('identity-client.js','portal-app.js'):
            js_path=ROOT/'assets'/js_name
            if js_path.exists():
                ver=hashlib.sha256(js_path.read_bytes()).hexdigest()[:10]
                portal_html=portal_html.replace('/assets/'+js_name,'/assets/'+js_name+'?v='+ver)
        (out/'portal/index.html').write_text(portal_html,encoding='utf-8')
    if domain:
        (out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+html_tools.escape(domain+path(r))+'</loc></url>' for r in routes)+'</urlset>',encoding='utf-8')
    (out/'robots.txt').write_text('User-agent: *\nAllow: /\n'+('Sitemap: '+domain+'/sitemap.xml\n' if domain else ''),encoding='utf-8')
    (out/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/assets/*\n  Cache-Control: public, max-age=86400\n',encoding='utf-8')
if __name__=='__main__':main()
