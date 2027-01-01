"""Verify extracted same-origin WebP assets match the original embedded Git blob bytes."""
import hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
EXPECTED={
 'assets/sports-art/realcourt-original.webp':'f944095ae29f009a9ae048b777f9da5b3d73484d',
 'assets/sports-art/realball-original.webp':'510f57a8b13d6e8a57e4166d2837d64e58ecc9f6',
 'assets/sports-art/historic-original.webp':'39c44d1f5e3e3325da2060559a67f1d46eaf3a40',
 'assets/sports-art/crowd-original.webp':'993064934986fe849cab6c2bb56d13d40fd1e01f'
}
css=(ROOT/'sports.css').read_text()
for path,digest in EXPECTED.items():
 data=(ROOT/path).read_bytes()
 assert data[:4]==b'RIFF' and data[8:12]==b'WEBP',path
 actual=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
 assert actual==digest,(path,actual,digest)
 assert './'+path in css,path
 print('Original WebP bytes verified:',path,len(data),digest)
assert 'data:image/webp;base64,' not in css,'Unexpected re-embedded WebP data'
