"""Local-only preview with byte ranges for long audio on desktop and iOS Safari."""
import argparse,functools,http.server,re
from pathlib import Path
class RangeHandler(http.server.SimpleHTTPRequestHandler):
 def end_headers(self):
  self.send_header('Accept-Ranges','bytes');super().end_headers()
 def send_head(self):
  self.byte_range=None;value=self.headers.get('Range');path=Path(self.translate_path(self.path))
  if not value or not path.is_file():return super().send_head()
  size=path.stat().st_size;match=re.fullmatch(r'bytes=(\d*)-(\d*)',value.strip())
  if match:
   a,b=match.groups()
   if a:start=int(a);end=min(int(b) if b else size-1,size-1)
   elif b:start=max(0,size-int(b));end=size-1
   else:start,end=size,0
  else:start,end=size,0
  if start>=size or start>end:
   self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.send_header('Content-Length','0');self.end_headers();return None
  f=path.open('rb');f.seek(start);self.byte_range=(start,end);self.send_response(206);self.send_header('Content-Type',self.guess_type(str(path)));self.send_header('Content-Range',f'bytes {start}-{end}/{size}');self.send_header('Content-Length',str(end-start+1));self.send_header('Last-Modified',self.date_time_string(path.stat().st_mtime));self.end_headers();return f
 def copyfile(self,source,outputfile):
  if self.byte_range is None:return super().copyfile(source,outputfile)
  remaining=self.byte_range[1]-self.byte_range[0]+1
  while remaining:
   data=source.read(min(65536,remaining))
   if not data:break
   outputfile.write(data);remaining-=len(data)
 def do_GET(self):
  try:super().do_GET()
  except (BrokenPipeError,ConnectionResetError):pass
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=4184);args=parser.parse_args();directory=Path(__file__).resolve().parents[1]/'dist';handler=functools.partial(RangeHandler,directory=str(directory));server=http.server.ThreadingHTTPServer(('127.0.0.1',args.port),handler);print(f'Local preview: http://127.0.0.1:{args.port}/full-city/',flush=True)
 try:server.serve_forever()
 except KeyboardInterrupt:server.server_close()
