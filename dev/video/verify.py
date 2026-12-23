import ctypes as c,subprocess
z=c.CDLL("libzbar.so.0")
P=c.c_void_p;I=c.c_int
def func(n,r,*a):
 f=getattr(z,'zbar_'+n);f.restype=r;f.argtypes=a
 return f
s=func("image_scanner_create",P)();im=func('image_create',P)()
import sys
p=sys.argv[1] if len(sys.argv)>1 else 'out/Return-to-Rapture-V10-en.mp4'
buf=subprocess.check_output(['ffmpeg','-v','error','-ss','86','-i',p,'-frames:v','1','-pix_fmt','gray','-f','rawvideo','-'])
func('image_set_format',None,P,c.c_ulong)(im,int.from_bytes(b'Y800','little'))
func('image_set_size',None,P,I,I)(im,1920,1080)
func('image_set_data',None,P,c.c_char_p,c.c_ulong,P)(im,buf,len(buf),None)
assert func('scan_image',I,P,P)(s,im)>0
q=func('image_first_symbol',P,P)(im)
url=func('symbol_get_data',c.c_char_p,P)(q)
print(url)
assert url==b'https://github.com/Trenza1ore/Bioshock-3D-in-Browser'
