import numpy as np, wave
SR=48000; DUR=22.0; N=int(SR*DUR)
L=np.zeros(N); R=np.zeros(N)
t_all=np.arange(N)/SR
def nf(m): return 440*2**((m-69)/12)
NOTE={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s): return NOTE[s[0]]+12*(int(s[1:])+1)
def add(sig,start,gain=1.0,pan=0.0):
    i=int(round(start*SR)); 
    if i>=N: return
    s=sig[:N-i]*gain
    L[i:i+len(s)]+=s*np.sqrt((1-pan)/2)*1.414/1.414*np.cos((pan+1)*np.pi/4)/0.7071
    R[i:i+len(s)]+=s*np.sin((pan+1)*np.pi/4)/0.7071
def fft_filt(x,lo=0,hi=24000):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR)
    g=np.ones_like(f)
    if hi<24000: g*=1/np.sqrt(1+(f/hi)**4)
    if lo>0: g*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**4)
    return np.fft.irfft(X*g,len(x))
rng=np.random.default_rng(7)
def env(n,a,d):  # attack secs, exp decay tau
    tt=np.arange(n)/SR; return np.minimum(1,tt/max(a,1e-4))*np.exp(-tt/d)
def pluck(freq,dur=0.6,tau=0.18,bright=4):
    n=int(dur*SR); tt=np.arange(n)/SR
    s=sum((1/k**1.3)*np.sin(2*np.pi*freq*k*tt)*np.exp(-tt*k*bright) for k in range(1,6))
    return s*env(n,0.004,tau)
def saw_pad(freqs,dur,detune=0.004,h=9):
    n=int(dur*SR); tt=np.arange(n)/SR; outL=np.zeros(n); outR=np.zeros(n)
    for f in freqs:
        for d,o in ((1-detune,outL),(1+detune,outR)):
            o+=sum((1/k)*np.sin(2*np.pi*f*d*k*tt+k) for k in range(1,h))
    a=np.minimum(1,tt/0.25)*np.minimum(1,(dur-tt)/0.3)
    return outL*a, outR*a
def kick():
    n=int(0.35*SR); tt=np.arange(n)/SR
    f=48+90*np.exp(-tt/0.035); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-tt/0.12)*1.0 + 0.15*fft_filt(rng.standard_normal(n),2000,8000)*np.exp(-tt/0.004)
def hat(n_s=0.06):
    n=int(n_s*SR); return fft_filt(rng.standard_normal(n),7000)*env(n,0.001,0.018)
def clap():
    n=int(0.25*SR); tt=np.arange(n)/SR
    nz=fft_filt(rng.standard_normal(n),900,5000)
    e=np.exp(-tt/0.06)*(1+0.6*np.exp(-((tt-0.012)/0.004)**2))
    return nz*e*0.7+0.3*np.sin(2*np.pi*190*tt)*np.exp(-tt/0.04)
def whoosh(end,length=0.45,gain=0.10):
    n=int(length*SR); tt=np.arange(n)/SR
    nz=rng.standard_normal(n); x=np.linspace(0,1,n)
    lo=fft_filt(nz,300,1500); hi=fft_filt(nz,1500,7000)
    s=(lo*(1-x)+hi*x)*(x**2)*np.minimum(1,(length-tt)/0.03)
    add(s,end-length,gain,-0.3); add(s[::-1]*0,end,0)
BPM=120; B=60/BPM
# ---------------- chords ----------------
BARS=[(3,'F'),(5,'C'),(7,'G'),(9,'A'),(11,'F'),(13,'C'),(15,'G'),(17,'A')]
CH={'F':['F3','A3','C4'],'C':['C3','E3','G3'],'G':['G2','B2','D3'],'A':['A2','C3','E3']}
ROOT={'F':'F1','C':'C2','G':'G1','A':'A1'}
ARP={'F':['F4','A4','C5','A4','F5','C5','A4','C5'],'C':['E4','G4','C5','G4','E5','C5','G4','C5'],'G':['D4','G4','B4','G4','D5','B4','G4','B4'],'A':['E4','A4','C5','A4','E5','C5','A4','C5']}
# duck envelope from kicks
kick_times=[3+i*B for i in range(int((19-3)/B))]+[19.0]
duck=np.ones(N)
for kt in kick_times:
    i=int(kt*SR); n=int(0.3*SR); tt=np.arange(min(n,N-i))/SR
    duck[i:i+len(tt)]=np.minimum(duck[i:i+len(tt)],1-0.55*np.exp(-tt/0.11))
musL=np.zeros(N); musR=np.zeros(N)
def madd(sig,start,gain,pan=0.0,sigR=None):
    i=int(round(start*SR)); 
    if i>=N: return
    a=sig[:N-i]*gain; b=(sigR if sigR is not None else sig)[:N-i]*gain
    musL[i:i+len(a)]+=a*np.cos((pan+1)*np.pi/4)*1.414; musR[i:i+len(b)]+=b*np.sin((pan+1)*np.pi/4)*1.414
# hook pad (Am) 0-3, quiet, lowpassed
pl,pr=saw_pad([nf(m(x)) for x in ['A2','E3','C4']],3.05,h=6)
madd(fft_filt(pl,0,900),0,0.035,0,fft_filt(pr,0,900))
# pads groove
for st,c in BARS:
    pl,pr=saw_pad([nf(m(x)) for x in CH[c]],2.0,h=8)
    madd(fft_filt(pl,0,1800),st,0.03,0,fft_filt(pr,0,1800))
    # bass 8ths
    for k in range(4):
        f=nf(m(ROOT[c])); n=int(0.24*SR); tt=np.arange(n)/SR
        s=(np.sin(2*np.pi*f*tt)+0.35*np.sin(2*np.pi*2*f*tt)+0.12*np.sin(2*np.pi*3*f*tt))*env(n,0.005,0.16)
        for j,off in enumerate((0,B/2)):
            madd(s,st+k*B+off,0.22 if j else 0.26,0)
    # arp 8ths
    for k,nn in enumerate(ARP[c]):
        p=pluck(nf(m(nn)),0.5,0.16,5)
        madd(p,st+k*B/2,0.075,0.25 if k%2 else -0.25)
        madd(fft_filt(p,0,3000),st+k*B/2+3*B/4,0.025,0.6)  # dotted-8th echo
musL*=duck; musR*=duck
# outro chord C major ring 19-22
pl,pr=saw_pad([nf(m(x)) for x in ['C3','G3','E4','C5']],3.0,h=8)
fade=np.linspace(1,0,len(pl))**1.5
madd(fft_filt(pl,0,2200)*fade,19,0.045,0,fft_filt(pr,0,2200)*fade)
madd(np.sin(2*np.pi*nf(m('C2'))*np.arange(int(2.5*SR))/SR)*env(int(2.5*SR),0.005,0.7),19,0.3)
for k,nn in enumerate(['C5','E5','G5','C6']):
    madd(pluck(nf(m(nn)),1.4,0.5,3),19+k*B/2,0.07,(-0.3,0.3)[k%2])
L+=musL; R+=musR
# ---------------- drums ----------------
K=kick(); H=hat(); C=clap()
for kt in kick_times: add(K,kt,0.42)
for i in range(int((19-3)/B)):
    add(H,3+i*B+B/2,0.10,0.35)
    if i%2==1: add(C,3+i*B,0.16,-0.1)
# ---------------- hook ----------------
PING=['E5','A5','C6','G5','E6','A5','C6','E5','G5','A5']
for i,nn in enumerate(PING):
    p=pluck(nf(m(nn)),0.4,0.09,6)+0.4*pluck(nf(m(nn))*2,0.4,0.05,8)
    add(p,i*0.25,0.11,(-0.4,0.4)[i%2])
n=int(1.6*SR); tt=np.arange(n)/SR
add(np.sin(2*np.pi*55*tt)*env(n,0.004,0.45)+0.2*np.sin(2*np.pi*110*tt)*env(n,0.004,0.2),1.0,0.45)  # slam boom
# riser 2.0 -> 3.0
n=int(1.0*SR); x=np.linspace(0,1,n)
nz=fft_filt(rng.standard_normal(n),800,6000)*x**2.5
sweep=np.sin(2*np.pi*np.cumsum(220+660*x**2)/SR)*x**3
add(nz*0.06+sweep*0.03,2.0)
# ---------------- sfx ----------------
def tap(at,note='E6',g=0.07):
    p=pluck(nf(m(note)),0.12,0.025,10); add(p,at,g,0.2)
for at,nn in [(6.5,'E6'),(7.0,'C6'),(7.5,'A5'),(8.75,'E6'),(9.75,'C6'),(17.5,'D6')]: tap(at,nn)
# shutter 8.25
n=int(0.12*SR); s=fft_filt(rng.standard_normal(n),1500,9000)*env(n,0.001,0.012)
add(s,8.25,0.22,0.1); add(s,8.25+0.045,0.15,0.1)
# success chime 10.0 (Am bar)
for k,nn in enumerate(['A5','C6','E6']): add(pluck(nf(m(nn)),0.9,0.3,3),10.0+k*0.125,0.09,(-0.2,0,0.2)[k])
# alert blip 12.5 (F bar): C6 -> A5
for k,nn in enumerate(['C6','A5']): add(pluck(nf(m(nn)),0.35,0.08,4)+0.3*np.sign(pluck(nf(m(nn)),0.35,0.08,4))*0.02,12.5+k*0.125,0.10,0.15)
# count-up ticks 15.5-16.5 (16ths, G bar)
for k in range(8):
    nn=['G5','B5','D6','G6'][k%4]; add(pluck(nf(m(nn)),0.08,0.015,12),15.5+k*0.125,0.035+0.004*k,(-0.2,0.2)[k%2])
# highlight ding 16.5
for nn in ['G5','D6']: add(pluck(nf(m(nn)),1.0,0.35,3),16.5,0.08)
# whooshes into cuts
for c in (6.0,11.5,15.0,19.0): whoosh(c,0.45,0.05)
# outro crash-ish
n=int(2.5*SR); add(fft_filt(rng.standard_normal(n),3000,12000)*env(n,0.002,0.6),19.0,0.04,0.2)
# master
fo=np.ones(N); i0=int(21.0*SR); fo[i0:]=np.linspace(1,0,N-i0)**1.3
L*=fo; R*=fo
mx=np.stack([L,R],1)
mx=np.tanh(mx*1.2)/np.tanh(1.2)
mx*=0.89/np.max(np.abs(mx))
pcm=(mx*32767).astype(np.int16)
with wave.open('/home/user/MyPlace/brag-output/work/audio.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', pcm.shape)
