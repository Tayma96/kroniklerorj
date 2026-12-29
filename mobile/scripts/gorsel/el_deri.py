"""Yakından görülen eller için ayrıntılı deri ve kaba dokuma (el_ortak.py üstüne): kiriş, damar, boğum kırışığı, gözenek, tırnak altı kiri, yaş lekesi; çocukta pürüzsüz ve pembe."""
from el_ortak import *
import el_ortak as _E
DERI=_E.OSL.split('shader deri(')[0]+"""
float cz(point p,point a,point b,output float t){ vector ab=b-a; t=clamp(dot(p-a,ab)/dot(ab,ab),0,1); return distance(p,a+ab*t); }
shader deri(vector Yer=0,vector Eklem=0,vector El=0,vector Bog=0,float Bog4=0,float Boy=90,float Sirt=0,float Tirnak=0,float Uc=1,float Parmak=0,color Doku=.5,float Yas=0,color Ten=.5,output color Renk=.5,output float Yuk=0,output float Puruz=.5,output float Sss=.1){
  point mm=(point)(Yer*1000); float gen=clamp(-Yas,0,1), yasli=clamp(Yas,0,1), sirt=smoothstep(-.10,.45,Sirt);
  float kes=smoothstep(.0112,.0120,Uc+.0004*noise("perlin",(point)(Yer*600))); kes=1-kes; float t=smoothstep(.62,.86,Tirnak)*kes, dip=clamp(4*t*(1-t)+cizgi(Uc*1000-12.0,.7)*step(.5,Tirnak),0,1);
  float eg=(noise("perlin",mm/3.0)*1.1+noise("perlin",mm/1.1)*.35); float h=0,kiz=0,cukur=0;
  // boğum: sırtta oval kırışık yumağı, içte tek derin çizgi
  for(int i=0;i<3;i++){ float x=Eklem[i]*1000+eg*(1+.5*i*.5), z=cizgi(x,i==0?7:4.4), ince=0;
    for(int n=-4;n<5;n++){ float o=n*1.0+noise("perlin",point(n*3.1,i*7.7,mm[0]*.25))*.55*(.6+.4*abs(n)); ince+=cizgi(x-o,.17+.05*yasli)*(1-.09*abs(n)); }
    float ic=cizgi(x-.5,.45)+.7*cizgi(x+1.5,.34), g=(i==0?.45:1)*mix(ic*1.2,ince*(.62+.38*yasli-.34*gen),sirt); h-=g*(1-.45*gen); cukur+=g; kiz+=z*mix(.35,.9,sirt); }
  // gözenek ve deri ağı
  float d1,d2; hucre(mm/mix(.62,.80,yasli),d1,d2); float goz=smoothstep(0,.32,d2-d1); float d3,d4; hucre(mm/mix(1.7,2.3,yasli)*vector(1,1,1)+.4*noise("perlin",mm/2),d3,d4); float ag=smoothstep(0,.16,d4-d3);
  float por=smoothstep(.62,.80,noise("noise",mm*1.9));
  h+=(goz-1)*mix(.24,.10,gen)+(ag-1)*(.20+.26*yasli)*(1-.75*gen)-por*.22*(1-gen)+noise("perlin",mm/.9)*.18;
  // elin sırtı: kirişler ve üstlerinden geçen damarlar. El: x serçeden işarete, y bilekten boğuma (mm)
  float x=El[0],y=El[1],sah=sirt*(1-smoothstep(.35,.75,Parmak)); float bx[4]={Bog[0],Bog[1],Bog[2],Bog4}; float kir=0,dam=0,ko=1000,tt;
  for(int i=0;i<4;i++){ float xx=mix(bx[i]*.30,bx[i],smoothstep(0,Boy,y)); kir+=exp(-pow((x-xx)/(1.7+.4*yasli),2))*smoothstep(8,Boy*.42,y)*(1-smoothstep(Boy*.95,Boy*1.05,y)); }
  point q=point(x+3.2*noise("perlin",y/16,3.3)+1.3*noise("perlin",y/6,x/9),y+3*noise("perlin",x/9,7.7),0); float B=Boy; 
  point V0[9]={point((bx[0]+bx[1])*.5,B*.93,0),point((bx[1]+bx[2])*.5,B*.90,0),point((bx[2]+bx[3])*.5,B*.93,0),point(bx[0]*.62,B*.62,0),point(bx[1]*.5,B*.52,0),point(bx[0]*.62,B*.62,0),point(bx[2]*.8,B*.60,0),point(bx[1]*.5,B*.52,0),point(bx[2]*1.1,B*.30,0)};
  point V1[9]={point(bx[0]*.62,B*.62,0),point(bx[0]*.62,B*.62,0),point(bx[2]*.8,B*.60,0),point(bx[1]*.5,B*.52,0),point(bx[2]*.8,B*.60,0),point(bx[0]*1.05,B*.10,0),point(bx[2]*1.1,B*.30,0),point(bx[0]*.2,B*-.05,0),point(bx[3]*.55,B*-.35,0)};
  for(int i=0;i<9;i++){ float d=cz(q,V0[i],V1[i],tt); dam=max(dam,exp(-pow(d/(1.55+.4*sin(i*2.1)),2))*(.75+.25*sin(i*1.7+1))*(i==5?.25:1)); }
  dam*=sah*smoothstep(.25,.75,Sirt)*smoothstep(-B*.5,-B*.2,y)*smoothstep(-.35,.25,noise("perlin",mm/11+5)); kir*=sah; h+=(kir*2.6*(1+.8*yasli)+dam*1.7*(1+.9*yasli))*(1-.88*gen);
  h-=yasli*sah*1.1*pow(abs(noise("perlin",point(x/7,y/2.2,1.7))),.6)*.9; // yaşlı derinin enine buruşuğu
  // renk: dokunun kendi lekeleri kalır, sarı-turuncusu alınır; kan boğumda ve uçta, damar soğuk
  float alaca=.5+.5*noise("perlin",mm/7.0)+.22*noise("perlin",mm/2.2), uc=1-smoothstep(.002,.013,Uc); float g=luminance(Doku); color c=Ten*mix(1,g/.36,.62)*mix(color(1),Doku/max(g,.02)*color(.36/.52,1,.36/.24)*color(1.42,1.0,.68),.18);
  kiz=clamp(kiz*.55+uc*.75,0,1)*(.55+.6*alaca)+dip*.45; c=mix(c,c*color(1.10,.74,.68),clamp(kiz*mix(.70,.95,gen),0,1)); c*=.84+.32*alaca;
  c=mix(c,c*color(.80,.90,.96),dam*.55*(1-gen)); c=mix(c,c*color(1.10,1.06,1.02),kir*.35*(1-gen)); c*=1-.16*(1-goz)*(1-.6*gen)-.10*por*(1-gen);
  float leke=smoothstep(.60,.72,noise("noise",mm/4.6+3))*smoothstep(.45,.6,noise("noise",mm/13.))*sirt*yasli; c=mix(c,c*color(.62,.50,.42),leke*.75);
  // kir: kırışığa ve ağa oturur, elin iç kenarında ve parmak ucunda çoğalır
  float kr=clamp(cukur*.55+(1-ag)*.35,0,1)*(.45+.55*smoothstep(.35,.7,noise("noise",mm/9.+11)))+.22*smoothstep(.52,.75,noise("noise",mm/6.+21))*(.4+.6*uc); c=mix(c,c*color(.42,.34,.28),clamp(kr*mix(.80,.62,gen),0,.85));
  color tr=mix(Ten*color(1.12,.94,.90),color(.52,.36,.30),.38)*(1-.10*noise("perlin",mm/.5)); float ay=smoothstep(.0094,.0100,Uc), kn=1-smoothstep(.0018,.0032,Uc+.0005*noise("perlin",mm/2)); // tırnak ayı; serbest kenarın altı kirli
  tr=mix(tr,color(.58,.44,.37),ay*.40); tr=mix(tr,color(.17,.12,.09),kn*(.72+.2*noise("perlin",mm/.8)));
  Renk=mix(c,tr,t); Renk=mix(Renk,Renk*color(.50,.38,.33),dip*.75); Yuk=mix(h,.10*noise("perlin",mm*vector(1,1,1)/1.4)+.5,t)*(1-dip*.3)-dip*1.1;
  Puruz=mix(.56+.10*alaca+.08*kr-.05*uc+.05*yasli,.38,t); Sss=mix(mix(.13,.22,gen),.05,t);
}"""
DOKUMA2="""
shader dokuma(vector Uv=0,color Boya=.5,output color Renk=.5,output float Yuk=0){   // kaba yün bezayağı: Uv mm; ağızda çift dikiş ve tiftik
  float x=Uv[0]+.45*noise("perlin",Uv[0]*.2,Uv[1]*.5), y=Uv[1]+.45*noise("perlin",Uv[1]*.2+9,Uv[0]*.5), a=1.55; float i=floor(x/a),j=floor(y/a);
  float uu=abs(sin(M_PI*x/a)),vv=abs(sin(M_PI*y/a)), ust=mod(i+j,2); float kal=.6+.8*cellnoise(ust>.5?i:j+77); float lif=noise("perlin",ust>.5?point(x*5,y*1.1,0):point(x*1.1,y*5,4));
  Yuk=((ust>.5?pow(uu,.6)*(.5+.5*vv):pow(vv,.6)*(.5+.5*uu))*kal+.22*lif)*1.0; float bi=cellnoise(ust>.5?i:j+177), lek=noise("perlin",Uv/11),yip=noise("perlin",Uv/37);
  float dik=0; for(int k=0;k<2;k++) dik+=exp(-pow((Uv[2]-(6+4*k))/.5,2))*step(.38,mod(Uv[1]*0+Uv[0]/3.4+.3*k,1)); float kiv=exp(-pow((Uv[2]-11.5)/1.1,2)); Yuk+=dik*1.3-kiv*1.4;
  Renk=Boya*(.50+.60*Yuk)*(.70+.60*bi)*(1+.5*dik)*(.88+.30*lek)*(.92+.22*yip)*(1-.35*kiv); float kir=exp(-max(0,Uv[2])/9)*smoothstep(-.3,.4,noise("perlin",Uv/5)); Renk=mix(Renk,Renk*color(.62,.54,.46),kir*step(Uv[2],90)*.8);
}"""
_E.DOKUMA=DOKUMA2; YAS={'yetiskin':0,'yasli':1,'cocuk':-1}; TEN={'yetiskin':(.36,.215,.145),'yasli':(.37,.245,.180),'cocuk':(.46,.285,.205)}
tx=bpy.data.texts.new('deri2.osl'); tx.write(DERI)
def deri(ad,el):
    _E.deri(ad,el); b,r=bpy.data.objects[ad],bpy.data.objects[ad+'_rig']; me=b.data; g={v.index:v.name for v in b.vertex_groups}; T=b.matrix_world.inverted()@r.matrix_world; n=len(me.vertices); ol=b.matrix_world.to_scale()[0]*1000
    bs=lambda ad_,u='head_local': T@getattr(r.data.bones[ad_],u); bg=[bs(f'{f}_01_{el}') for f in F]; bl=bs('hand_'+el); orta=(bg[1]+bg[2])/2; d=(orta-bl).normalized(); X=bg[0]-bg[3]; X=(X-d*X.dot(d)).normalized()
    E=np.array([((v.co-bl).dot(X)*ol,(v.co-bl).dot(d)*ol,0) for v in me.vertices],'f4'); pr=np.array([min(1,sum(x.weight for x in v.groups if g[x.group][-4:-2] in ('01','02','03') and g[x.group][-1]==el)) for v in me.vertices],'f4')
    me.attributes.new('d_el','FLOAT_VECTOR','POINT').data.foreach_set('vector',E.ravel()); me.attributes.new('d_pr','FLOAT','POINT').data.foreach_set('value',pr); m=me.materials[0]; N,L=m.node_tree.nodes,m.node_tree.links; es=next(q for q in N if q.type=='SCRIPT'); o=N.new('ShaderNodeScript'); o.mode='INTERNAL'; o.script=tx
    for s in list(es.inputs):
        if s.name in o.inputs and s.links: L.new(s.links[0].from_socket,o.inputs[s.name])
    for s in list(es.outputs):
        for l in list(s.links): L.new(o.outputs[s.name],l.to_socket)
    N.remove(es)
    for a_,k_,s_ in (('d_el','El','Vector'),('d_pr','Parmak','Fac')): q=N.new('ShaderNodeAttribute'); q.attribute_name=a_; L.new(q.outputs[s_],o.inputs[k_])
    bx=[(p-bl).dot(X)*ol for p in bg]; o.inputs['Bog'].default_value=bx[:3]; o.inputs['Bog4'].default_value=bx[3]; o.inputs['Boy'].default_value=(orta-bl).length*ol; o.inputs['Yas'].default_value=YAS[ad]; o.inputs['Ten'].default_value=(*TEN[ad],1); print(ad,'el boyu',round((orta-bl).length*ol),'bogum',[round(q) for q in bx])
    bp=next(q for q in N if q.type=='BUMP'); bp.inputs['Distance'].default_value=float(os.environ.get('KABART','.00042'))*(.6 if ad=='cocuk' else 1); p=N['Principled BSDF']; p.inputs['Subsurface Scale'].default_value=.0011; p.inputs['Subsurface Radius'].default_value=(1,.38,.22); p.inputs['Specular IOR Level'].default_value=.38; p.inputs['Sheen Weight'].default_value=.05
def kisalt(ad,el,pay=.34):                                # yenin içinde kalan kol silinir: kumaştan dışarı taşmaz
    import bmesh
    b,r=bpy.data.objects[ad],bpy.data.objects[ad+'_rig']; T=b.matrix_world.inverted()@r.matrix_world; h=T@r.data.bones['hand_'+el].head_local; k=T@r.data.bones['lowerarm_'+el].head_local; e=(k-h); L=e.length; e.normalize()
    bm=bmesh.new(); bm.from_mesh(b.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if (v.co-h).dot(e)>pay*L],context='VERTS'); bm.to_mesh(b.data); bm.free()
