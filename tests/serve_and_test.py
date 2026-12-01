"""Portable local HTTP runner; the server is always stopped after the tests."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import argparse,os,subprocess,sys,threading
ROOT=Path(__file__).resolve().parents[1]
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
parser=argparse.ArgumentParser();parser.add_argument('--public',action='store_true');args=parser.parse_args()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(QuietHandler,directory=str(ROOT/'dist' if args.public else ROOT)))
thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
env=os.environ.copy();base='http://127.0.0.1:'+str(server.server_port)
env['VINCULAR_PUBLIC_URL' if args.public else 'VINCULAR_BASE_URL']=base if args.public else base+'/index.html'
try:
    result=subprocess.run([sys.executable,str(ROOT/'tests'/('test_publish.py' if args.public else 'run_http_smoke.py'))],env=env,cwd=ROOT)
finally:
    server.shutdown();server.server_close();thread.join()
raise SystemExit(result.returncode)
