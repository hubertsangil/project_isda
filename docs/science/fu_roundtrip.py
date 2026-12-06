import math
# Novoa et al. 2013 Table 4: CIE XYZ (illuminant E) of FU1..FU21
FU_XYZ=[(0.23721,0.20691,0.79546),(0.21040,0.21137,0.63576),(0.19016,0.21722,0.49808),(0.17832,0.22699,0.38190),
(0.17715,0.24157,0.30178),(0.18353,0.25932,0.24652),(0.20457,0.28951,0.20942),(0.23290,0.32496,0.18064),
(0.27374,0.37540,0.16397),(0.33820,0.44347,0.14930),(0.39397,0.49637,0.12981),(0.35345,0.42256,0.10231),
(0.30720,0.34959,0.08124),(0.25746,0.27786,0.06157),(0.22907,0.23520,0.04971),(0.19695,0.19217,0.03847),
(0.17039,0.15808,0.03000),(0.15126,0.13398,0.02429),(0.13130,0.11077,0.01880),(0.11808,0.09532,0.01566),(0.10452,0.08079,0.01255)]
# Novoa 2013 Table 6 transition angles
T=[227.168,220.977,209.994,190.779,163.084,132.999,109.054,94.037,83.346,74.572,67.957,62.186,56.435,50.665,45.129,39.769,34.906,30.439,26.337,22.741]
M=[[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]]
B=[[0.8951,0.2664,-0.1614],[-0.7502,1.7135,0.0367],[0.0389,-0.0685,1.0296]]
def mv(A,v): return [sum(A[i][j]*v[j] for j in range(3)) for i in range(3)]
def mm(A,C): return [[sum(A[i][k]*C[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
def inv(A):
    a,b,c=A[0];d,e,f=A[1];g,h,i=A[2]
    det=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g)
    return [[(e*i-f*h)/det,(c*h-b*i)/det,(b*f-c*e)/det],[(f*g-d*i)/det,(a*i-c*g)/det,(c*d-a*f)/det],[(d*h-e*g)/det,(b*g-a*h)/det,(a*e-b*d)/det]]
def cat(ws,wd):
    bs=mv(B,ws); bd=mv(B,wd); D=[[bd[0]/bs[0],0,0],[0,bd[1]/bs[1],0],[0,0,bd[2]/bs[2]]]
    return mm(inv(B),mm(D,B))
D65=[0.95047,1.0,1.08883]; E=[1.0,1.0,1.0]
def fu_of(a):
    for i,t in enumerate(T):
        if a>t: return i+1
    return 21
def hue(X):
    s=sum(X); x=X[0]/s; y=X[1]/s
    return math.degrees(math.atan2(y-1/3,x-1/3))%360, math.hypot(x-1/3,y-1/3)
def enc(c):  # IEC 61966-2-1 encode
    c=min(max(c,0),1); return 12.92*c if c<=0.0031308 else 1.055*c**(1/2.4)-0.055
def dec_iec(s): return s/12.92 if s<=0.04045 else ((s+0.055)/1.055)**2.4
def dec_wacodi(s): return s if s<=0.04045 else ((s+0.055)/1.055)**2.2
Mi=inv(M); E2D=cat(E,D65); D2E=cat(D65,E)
print('FU  ref_hue  FU(ref) | 8bit sRGB | hue_IEC FU | hue_WACODI(g2.2) FU')
for k,X in enumerate(FU_XYZ):
    h0,_=hue(X)
    Xd=mv(E2D,X); sc=0.5/Xd[1]; Xd=[v*sc for v in Xd]   # scale to mid luminance
    lin=mv(Mi,Xd); rgb=[round(enc(c)*255) for c in lin]
    out=[]
    for dec in (dec_iec,dec_wacodi):
        L=[dec(c/255) for c in rgb]; Xp=mv(M,L); Xe=mv(D2E,Xp); h,_=hue(Xe); out.append((h,fu_of(h)))
    print(f'{k+1:2d} {h0:7.2f} {fu_of(h0):3d} | {rgb} | {out[0][0]:7.2f} {out[0][1]:3d} | {out[1][0]:7.2f} {out[1][1]:3d}')
