"""Capture reproducible design evidence and axe findings; no user data is used."""
import hashlib
import json
import os
import re
from pathlib import Path
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "audit"
CACHE = ROOT / ".audit-cache"
AXE_URL = "https://cdn.jsdelivr.net/npm/axe-core@4.10.3/axe.min.js"
AXE_SHA256 = "880970c081707360e64f34cea25ff91892f5bc95675b0776925b9709dd8a68bb"
BASE = os.getenv("VINCULAR_BASE_URL", (ROOT / "index.html").as_uri())


def main():
    OUT.mkdir(exist_ok=True)
    CACHE.mkdir(exist_ok=True)
    (OUT / "screenshots").mkdir(exist_ok=True)
    axe = CACHE / "axe.min.js"
    if not axe.exists():
        with urlopen(AXE_URL, timeout=30) as response:
            axe.write_bytes(response.read())
    if hashlib.sha256(axe.read_bytes()).hexdigest() != AXE_SHA256:
        raise RuntimeError("axe-core checksum mismatch")
    source = (ROOT / "index.html").read_text(encoding="utf-8")
    embedded = re.findall(r"data:image/[^;]+;base64,([A-Za-z0-9+/=]+)", source)
    facts = {"html_bytes": (ROOT / "index.html").stat().st_size, "lines": len(source.splitlines()),
             "embedded_image_characters": sum(map(len, embedded)),
             "embedded_images": len(embedded), "favicon_bytes": (ROOT / "favicon.ico").stat().st_size}
    scans = []
    with sync_playwright() as pw:
        executable = os.getenv("BROWSER_EXECUTABLE")
        browser = pw.chromium.launch(headless=True, **({"executable_path": executable} if executable else ({} if os.getenv('BROWSER_CHANNEL')=='chromium' else {"channel": "chrome"})))
        context = browser.new_context(reduced_motion="reduce")
        page = context.new_page()
        page.goto(BASE, wait_until="networkidle")
        for width in [390, 1440]:
            page.set_viewport_size({"width": width, "height": 1000})
            for route in ["inicio", "atendimentos", "atendimento/infancia", "sobre", "leitura/0", "paciente",
                          "profissional", "painel/materiais", "painel/editar/pagina-inicial", "meu-espaco/caio/tarefas", "contato", "painel/biblioteca", "painel/dados", "painel/editar/apresentacao", "painel/editar/atendimentos", "painel/editar/contato"]:
                page.evaluate("route=>location.hash=route", route)
                page.wait_for_timeout(150)
                await_fonts = "document.fonts.ready.then(()=>true)"
                page.evaluate(await_fonts)
                page.add_script_tag(path=str(axe))
                result = page.evaluate("""async()=>{
                  const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}});
                  return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,
                    helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary,html:n.html}))})),
                    incomplete:r.incomplete.map(v=>({id:v.id,nodes:v.nodes.length})),passes:r.passes.length};} """)
                result.update({"width": width, "route": route})
                scans.append(result)
                if route in ["inicio", "atendimento/infancia", "sobre", "painel/materiais", "painel/editar/pagina-inicial", "meu-espaco/caio/tarefas"]:
                    page.screenshot(path=str(OUT / "screenshots" / f"{width}-{route.replace('/', '-')}.png"), full_page=True)
                print(width, route, [v["id"] for v in result["violations"]], flush=True)
        page.evaluate("location.hash='painel/tarefas'")
        page.wait_for_timeout(100)
        page.get_by_role("button", name="Criar tarefa", exact=True).click()
        modal = page.evaluate("""async()=>{const r=await axe.run(document);return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))}""")
        scans.append({"route": "dialog/criar-tarefa", "width": 1440, "violations": modal})
        page.keyboard.press("Escape")
        page.evaluate("location.hash='painel/editar/pagina-inicial'")
        page.wait_for_timeout(100)
        page.locator('input[value="1200"]').check()
        page.wait_for_timeout(200)
        page.screenshot(path=str(OUT / "screenshots" / "1440-editor-desktop-preview.png"), full_page=True)
        # A 640 CSS-pixel viewport represents layout reflow at 200% zoom on a 1280px window;
        # this does not claim to test the browser's actual zoom or a real mobile device.
        page.set_viewport_size({"width": 640, "height": 500})
        facts["reflow_640_editor_overflow"] = page.evaluate("document.documentElement.scrollWidth>innerWidth+1")
        context.close()
        motion = browser.new_context(reduced_motion="no-preference", viewport={"width": 390, "height": 844})
        mp = motion.new_page()
        mp.goto(BASE, wait_until="networkidle")
        mp.wait_for_timeout(5500)
        facts["ongoing_motion_after_5_seconds"] = mp.evaluate("""document.getAnimations().filter(a=>a.playState==='running').map(a=>({target:a.effect.target.getAttribute('class'),iterations:String(a.effect.getTiming().iterations)}))""")
        mp.emulate_media(reduced_motion="reduce")
        facts["running_after_reduced_motion"] = mp.evaluate("document.getAnimations().filter(a=>a.playState==='running').length")
        motion.close()
        # Exercise offline font fallback rather than assuming Google Fonts is available.
        offline = browser.new_context(reduced_motion="reduce", offline=True, viewport={"width": 390, "height": 844})
        op = offline.new_page()
        if BASE.startswith("file:"):
            op.goto(BASE, wait_until="load")
            facts["offline_home_visible"] = op.locator("h1").is_visible()
            facts["offline_home_overflow"] = op.evaluate("document.documentElement.scrollWidth>innerWidth+1")
            op.screenshot(path=str(OUT / "screenshots" / "390-offline-home.png"), full_page=True)
        offline.close()
        browser.close()
    (OUT / "accessibility-results.json").write_text(json.dumps(scans, ensure_ascii=False, indent=2), encoding="utf-8")
    (OUT / "project-facts.json").write_text(json.dumps(facts, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(facts, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
