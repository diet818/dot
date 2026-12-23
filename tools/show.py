"""Generate the Sphere's original loop with NumPy and ffmpeg."""
import numpy as np,subprocess
w,h=768,384
p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-s',f'{w}x{h}','-r','24','-i','-','-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','game/show.mp4'],stdin=subprocess.PIPE)
y,x=np.mgrid[-1:1:h*1j,-2:2:w*1j].astype('f')
x*=np.pi
r=np.hypot(np.sin(x/2)*1.24,y)
a=np.arctan2(y,np.sin(x/2)*1.24)
sin,cos=np.sin,np.cos
for frame in range(288):
    t=frame*np.pi/48
    if frame<96:
        v=sin(2*x+t+4*y)+cos(9*y+sin(2*x-t)*2+t)+sin(4*x+6*y-t)
        k=(.5+.5*cos(4*v))**6
        rgb=[144+122*cos(v+t)+100*k,65+62*cos(v+t-2)+120*k,170+84*cos(v+t+2)+85*k]
    elif frame<192:
        d=r+.03*sin(7*a+2*t)+.02*sin(21*a-t)
        k=(.5+.5*cos(37*d-4*t))**7
        rgb=[30+225*k+122*cos(d*9+t),80+k*180+68*sin(d*12+t),158+97*cos(d*14+2*t)]
    else:
        d=np.hypot(sin(x/2)*1.35-.12*sin(t),y)
        v=(.5+.5*sin(a*101+sin(d*20+t)*3))*102+60*cos(32*a+t)
        k=(d<.23)*.97
        spark=((d>.25)&(d<.28))*95
        rgb=[np.where(d<.55,32+v*.36,249),np.where(d<.55,125+v,115+60*sin(14*y+t)),np.where(d<.55,184+v,34)]
        rgb=[c*(1-k)+spark+230*np.exp(-500*((sin(x/2)+.14)**2+(y+.18)**2)) for c in rgb]
    p.stdin.write(np.clip(np.stack(rgb,axis=-1),0,255).astype('uint8').tobytes())
p.stdin.close()
assert p.wait()==0
