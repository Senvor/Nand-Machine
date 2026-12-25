{
const N=self.NAND,T=self.THREE,$=i=>document.getElementById(i),doc=document.documentElement,PI=Math.PI;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,fmt=n=>Math.round(n).toLocaleString('en');
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// icons drawn in dots, nine to a row, like the machine's own screen
const DOTS={
pad:'...###...|...###...|...###...|#########|####.####|#########|...###...|...###...|...###...',
chip:'..#.#.#..|.#######.|##.....##|.#.###.#.|##.###.##|.#.###.#.|##.....##|.#######.|..#.#.#..',
code:'.........|..#...#..|.##...##.|##.....##|#.......#|##.....##|.##...##.|..#...#..|.........',
snake:'##.##.##.|##.##.##.|.........|......##.|......##.|.........|oo....##.|oo....##.|.........',
mandelbrot:'.....#...|.....##..|...#####.|.#.######|########.|.#.######|...#####.|.....##..|.....#...',
fire:'....#....|...##....|...###.#.|.#.#####.|.########|###.#####|##...####|##....##.|.##..##..',
life:'...##....|...##....|.........|......##.|......##.|.........|##.##.##.|##.##.##.|.........',
loud:'.........|...#...#.|..##.#..#|####..#.#|####..#.#|####..#.#|..##.#..#|...#...#.|.........',
quiet:'.........|...#.....|..##.....|####.#.#.|####..#..|####.#.#.|..##.....|...#.....|.........',
again:'..####.#.|.##..###.|##...###.|#........|#.......#|#.......#|##.....##|.##...##.|..#####..',
bolt:'....###..|...###...|..###....|.######..|....##...|...##....|..##.....|.##......|.#.......',
heal:'.##...##.|.##...##.|.#######.|..#####..|...###...|...###...|...###...|...###...|...###...',
run:'.##......|.####....|.######..|.#######.|.########|.#######.|.######..|.####....|.##......',
halt:'.........|.###.###.|.###.###.|.###.###.|.###.###.|.###.###.|.###.###.|.###.###.|.........',
step:'##.....##|####...##|#####..##|######.##|######.##|######.##|#####..##|####...##|##.....##'};
const ico=n=>{const d={'#':'',o:''};DOTS[n].split('|').forEach((q,y)=>{for(const m of q.matchAll(/#+|o+/g))d[m[0][0]]+=`M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`});return`<svg class="px" viewBox="0 0 9 9" aria-hidden="true"><path d="${d['#']}"/>${d.o&&`<path class="o" d="${d.o}"/>`}</svg>`};
const face=(b,i,t)=>{if(b.dataset.face!==i+t){b.dataset.face=i+t;b.innerHTML=ico(i)+t}};
for(const b of document.querySelectorAll('[data-i]'))b.insertAdjacentHTML('afterbegin',b.dataset.i.split(' ').map(ico).join(''));

// ================================================================ floorplan of the chip
// Four colours, one per job: control, registers, maths, and the bus that carries answers.
const CTRL='#ff7480',REG='#3fd8d0',MATH='#ffb52e',BUS='#dcbcff';
const BLOCK={
pc:['Program counter',CTRL,'Remembers which instruction comes next.'],
decode:['Decoder',CTRL,'Switches on one of 16 instructions.'],
branch:['Branch',CTRL,'Compares two numbers to decide on a jump.'],
regs:['Registers',REG,'Seven 16-bit numbers to work with.'],
read:['Register read',REG,'Picks the two registers to use.'],
write:['Register write',REG,'Steers the answer into one register.'],
add:['Adder',MATH,'Adds or subtracts, carrying bit to bit.'],
logic:['Logic',MATH,'AND, OR and XOR on 16 bits at once.'],
shift:['Shifter',MATH,'Slides bits left or right.'],
result:['Result bus',BUS,'Chooses which answer gets used.'],
mul:['Multiplier',MATH,'Adds up 16 shifted rows.']};
const USES=[['add'],['add'],['logic'],['logic'],['logic'],['shift'],['shift'],['shift'],['mul'],['add'],['add'],['branch','logic'],['branch','logic'],['branch','add'],['branch'],['pc']];
const PX=1.7,cells=[],blocks=[],by={},at=new Map(),byId=[];let W=92,H=0;
const ins=c=>c.id>=N.G?[N.dD0[c.id-N.G]]:N.A0[c.id]===N.B0[c.id]?[N.A0[c.id]]:[N.A0[c.id],N.B0[c.id]];
N.info.forEach((g,i)=>(by[g.mod]??=[]).push({id:i,net:N.GB+i,mod:g.mod,lv:g.level}));
N.dffs.forEach((d,i)=>(by[d.mod]??=[]).push({id:N.G+i,net:d.q,mod:d.mod,lv:0}));
for(const shelf of[['pc','decode','branch','regs'],['read','write'],['add','logic','shift','result'],['mul']]){
  const n=shelf.reduce((s,k)=>s+by[k].length,0),h=Math.ceil(n*PX/(W-shelf.length*3.6));let x=0;
  for(const k of shelf){const L=by[k].sort((a,b)=>a.lv-b.lv||a.id-b.id),cols=Math.ceil(L.length/h);
    for(let q=0;q<cols;q++){const col=L.slice(q*h,q*h+h);
      for(const c of col){const ys=ins(c).map(i=>at.get(i)).filter(Boolean).map(s=>s.y);c.k=ys.length?ys.reduce((a,b)=>a+b)/ys.length:H+h/2}
      col.sort((a,b)=>a.k-b.k).forEach((c,r)=>{c.x=x+q*PX+.85;c.y=H+r+.5;at.set(c.net,c);cells.push(c);byId[c.id]=c})}
    blocks.push({k,x,y:H,w:cols*PX,h,n:L.length});x+=cols*PX+3.6}
  H+=h+4.6}
H-=4.6;const wide=Math.max(...blocks.map(b=>b.x+b.w));W=wide;
for(const o of[...cells,...blocks]){o.x-=W/2;o.y=H/2-o.y}
const gateName=c=>c.id>=N.G?'Flip-flop, '+N.dffs[c.id-N.G].name:'NAND gate, '+N.info[c.id].tag;

// ================================================================ talking to the computer (it runs in a worker)
let snap=null,eng=null,link=()=>{},cur='snake',base='snake',isSnake=true,source=N.programs.snake,lines=[],count=0,auto=true,hzI=3,paused=false,mode='play',sel=null,selB=null,toast=null;
const HZ=[.4,6,2000,0],fried=new Map();let V3=null;
const recv=o=>{
  if(o.t==='snap')snap=o;
  else if(o.t==='loaded'){cur=o.name;count=o.count;lines=o.lines;isSnake=o.snake;$('err').textContent='';marks();tell()}
  else if(o.t==='err')$('err').textContent=o.msg;
  else if(o.t==='fried'){if(o.v===null){fried.delete(o.id);toast=null}else{fried.set(o.id,o.v);const c=byId[o.id];toast={until:performance.now()+5000,a:'Fried: '+BLOCK[c.mod][0].toLowerCase(),b:'Tap Repair to undo.'};V3?.boom(c);zap();if(o.random&&mode==='chip')pick(c)}V3?.repaint();marks()}
  else if(o.t==='repaired'){fried.clear();toast=null;V3?.repaint();marks()}
};
const boot=()=>{link({t:'load',name:cur,src:source});link({t:'hz',hz:HZ[hzI]});link({t:'auto',on:auto});link({t:'warm'})};
const local=()=>{eng=N.createEngine(recv);link=o=>eng.handle(o);boot()};
const connect=()=>{try{const w=new Worker('cpu.js?v=3');let ok=false;w.onmessage=e=>{ok=true;recv(e.data)};w.onerror=()=>{if(!ok){w.terminate();local()}};link=o=>w.postMessage(o);boot()}catch(e){local()}};

// ================================================================ the 3D board
const RGB=new Uint8Array(65536*3),LUM=new Uint8Array(65536);
for(let i=0;i<65536;i++){const r=(i>>11)*255/31,g=(i>>5&63)*255/63,b=(i&31)*255/31;RGB[3*i]=r;RGB[3*i+1]=g;RGB[3*i+2]=b;LUM[i]=clamp((r*.34+g*.52+b*.14-9)*1.12,0,255)}
const PADS=[['Up',1,0,1],['Right',2,1,0],['Down',3,0,-1],['Left',4,-1,0],['Auto',0,0,0]];

const onSide=r=>r.top<2&&r.width<innerWidth-80; // is the panel beside the board, or below it?
const build3d=()=>{
T.ColorManagement.legacyMode=false;
const cv=$('gl'),R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
if(!R.capabilities.isWebGL2)throw new Error('WebGL 2 is off');
R.outputEncoding=T.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;
let dpr=Math.min(devicePixelRatio||1,2);R.setPixelRatio(dpr);
const S=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,100);cam.up.set(0,0,1);
const V=(x,y,z)=>new T.Vector3(x,y,z);
// ---- sizes, in board units
const Y0=-12.7,Y1=4.4,CY=-1.25,PK=5.8,DZ=.34,DS=4.5/(W+5),DH=(H+5)*DS,DX=0,SX=-2.55,SY=-9.42,FX=2.6,FY=-9.42,PY=-5.75;
const PROG=[['snake','Snake','#35c957'],['mandelbrot','Fractal','#b455ff'],['fire','Fire','#ff6f1c'],['life','Life','#1fb6e6']];
// copper that runs from the joystick (left) and Fry (right) up the edges of the board into the chip
const WIRES=[];for(const q of[-1,1])for(let i=0;i<3;i++){const e=4.84-i*.13,y=-8.52+i*.24,t=-3.62-i*.14;WIRES.push({side:q<0?0:1,p:[[3.95,y],[e,y+e-3.95],[e,t-.35],[e-.35,t],[2.9,t]].map(([a,b])=>[a*q,b])})}
// ---- shapes
const rr=(w,h,r,P=T.Shape)=>{const s=new P(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,PI/2,PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,PI,PI*1.5);return s};
const disc=r=>{const s=new T.Shape();s.absarc(0,0,r,0,2*PI);return s};
const poly=p=>new T.Shape(p.map(q=>new T.Vector2(...q)));
const ext=(s,d,b=0,n=2,c=8)=>{const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:n,curveSegments:c});g.translate(0,0,b);return g};
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.5,...o});
const put=(g,m,x=0,y=0,z=0,p=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const many=(g,m,list)=>{const o=new T.InstancedMesh(g,m,list.length);list.forEach((q,i)=>o.setMatrixAt(i,q));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;S.add(o);return o};
const side=(s,along,out,z)=>{const o=[[1,0],[0,1],[-1,0],[0,-1]][s],m=new T.Matrix4().makeBasis(V(o[0],o[1],0),V(-o[1],o[0],0),V(0,0,1));m.setPosition(o[0]*out-o[1]*along,CY+o[1]*out+o[0]*along,z);return m};
const gold=mat('#ffbd45',{metalness:1,roughness:.28}),dark=mat('#1b0a26',{roughness:.42}),silver=mat('#dfe3ec',{metalness:1,roughness:.3}),ceramic=mat('#fbf3ea',{roughness:.36}),purple=mat('#4d1f78',{roughness:.42});
// ---- circuit board, printed on canvas: colour in one, metal and roughness in the other
const FONT='Dosis,"Arial Rounded MT Bold",sans-serif';
const print=pal=>{const K=112,c=document.createElement('canvas');c.width=10*K;c.height=(Y1-Y0)*K;const g=c.getContext('2d');g.setTransform(K,0,0,-K,5*K,Y1*K);
  g.fillStyle=pal.mask;g.fillRect(-5,Y0,10,Y1-Y0);g.lineJoin=g.lineCap='round';
  const line=(p,w,s)=>{g.strokeStyle=s;g.lineWidth=w;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()};
  const dot=(x,y,r,s)=>{g.fillStyle=s;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  const txt=(s,x,y,size,o={})=>{g.save();g.translate(x,y);g.rotate(o.a||0);g.scale(.01,-.01);g.font=`${o.w||700} ${size*100}px ${FONT}`;const w=g.measureText(s).width;if(o.fit&&w>o.fit*100)g.scale(o.fit*100/w,o.fit*100/w);g.textAlign=o.al||'left';g.textBaseline='middle';g.fillStyle=pal.silk;g.fillText(s,0,0);g.restore()};
  const pin=i=>(i-6.5)*.36,e=PK/2;
  for(let i=0;i<14;i++){const t=pin(i);
    if(i>0&&i<13)line([[-e-.5,CY+t],[-4.2,CY+t]],.07,pal.trace);
    line([[t,CY-e-.4],[t,PY]],.07,pal.trace);
    if(i%2)line([[e+.5,CY+t],[3.62+(i%4)*.05,CY+t],[4.2,CY+t+.5]],.07,pal.trace);
    line([[t,CY+e+.4],[t,2.4+i*.05],[t*1.2,2.6+i*.05+Math.abs(t*.2)],[t*1.2,4.0]],.07,pal.trace);
    for(let s=0;s<4;s++){g.save();g.translate(0,CY);g.rotate(s*PI/2);g.fillStyle=pal.gold;g.fillRect(e+.24,t-.11,.44,.22);g.restore()}}
  for(const w of WIRES)line(w.p,.08,pal.trace);
  for(const x of[-4.45,4.45])for(const y of[Y0+1.02,Y1-.55]){dot(x,y,.33,pal.gold)}
  for(let i=0;i<24;i++){g.fillStyle=pal.gold;g.fillRect(-4.05+i*.345,Y0,.23,.42)}
  for(const x of[-3.06,3.06])for(const y of[-3.06,3.06])line([[x-Math.sign(x)*.42,CY+y],[x,CY+y],[x,CY+y-Math.sign(y)*.42]],.045,pal.silk);
  for(let i=0;i<24;i++){g.fillStyle=pal.silk;g.beginPath();g.arc(FX,FY,1.98,i*PI/12,i*PI/12+PI/24);g.arc(FX,FY,1.72,i*PI/12+PI/24+.1,i*PI/12+.1,true);g.fill()}
  PROG.forEach(([,n],i)=>txt(n,(i-1.5)*2.2,PY-1.02,.46,{al:'center'}));
  txt('Nand machine',0,-11.84,.98,{al:'center',fit:4.1});
  txt('program counter',-4.72,CY,.27,{a:PI/2,al:'center',w:600});txt('score',4.15,1.42,.27,{al:'center',w:600});txt(fmt(N.G)+' gates',4.74,CY-.2,.27,{a:-PI/2,al:'center',w:600});
  return c};
const tx=c=>{const t=new T.CanvasTexture(c);t.anisotropy=8;t.repeat.set(.1,1/(Y1-Y0));t.offset.set(.5,.5);return t};
const col=tx(print({mask:'#4a1c75',trace:'#6a37a0',gold:'#ffc04a',silk:'#fff6e8'}));col.encoding=T.sRGBEncoding;
const orm=tx(print({mask:'rgb(0,108,0)',trace:'rgb(0,96,0)',gold:'rgb(0,72,255)',silk:'rgb(0,220,0)'}));
{const s=rr(10,Y1-Y0,.55);s.getPoints();const b=ext(s,.3,0,1,12);b.translate(0,(Y0+Y1)/2,0);
 put(b,[new T.MeshStandardMaterial({map:col,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1}),mat('#e3bd72',{roughness:.7})],0,0,-.3)}
for(const x of[-4.45,4.45])for(const y of[Y0+1.02,Y1-.55])put(ext(disc(.24),.12,.04),silver,x,y,0);
const deskShadow=put(new T.PlaneGeometry(90,90),new T.ShadowMaterial({color:'#6b2f00',opacity:.34}),0,0,-1.7);deskShadow.castShadow=false;
// ---- chip package: white ceramic, gold cavity, gull-wing leads, bond wires
{const s=rr(PK,PK,.2);s.holes.push(rr(5.08,DH+.6,.1,T.Path));put(ext(s,.52,.05),ceramic,0,CY,.07);
 const l=rr(5.12,DH+.64,.1);l.holes.push(rr(4.74,DH+.24,.05,T.Path));put(ext(l,.22),ceramic,0,CY,.12);
 put(new T.PlaneGeometry(5.2,DH+.7),gold,0,CY,.13)}
{const g=ext(poly([[0,.36],[.2,.36],[.3,.3],[.36,.1],[.62,.1],[.62,.02],[.3,.02],[.22,.26],[0,.28]].reverse()),.17);g.rotateX(PI/2);g.translate(0,.085,0);const L=[],F=[],B=[],hx=2.25,hy=DH/2;
 const bw=new T.TubeGeometry(new T.CubicBezierCurve3(V(0,0,0),V(.03,0,.24),V(.2,0,.22),V(.27,0,0)),9,.013,5);
 for(let s=0;s<4;s++)for(let i=0;i<14;i++){const d=s%2?hy:hx;L.push(side(s,(i-6.5)*.36,PK/2-.02,0));F.push(side(s,(i-6.5)*.3,d+.19,.345));B.push(side(s,(i-6.5)*.3,d-.07,DZ+.012))}
 many(g,gold,L);many(new T.BoxGeometry(.13,.17,.02),gold,F);many(bw,gold,B)}
// ---- parts
const caps=[[3.95,-2.95],[4.5,-2.95],[3.95,-3.35],[4.5,-3.35]];
{const m=(x,y,z)=>new T.Matrix4().setPosition(x,y,z);many(new T.BoxGeometry(.24,.2,.17),mat('#c98b52',{roughness:.6}),caps.map(([x,y])=>m(x,y,.085)));many(new T.BoxGeometry(.08,.21,.18),silver,caps.flatMap(([x,y])=>[m(x-.15,y,.09),m(x+.15,y,.09)]))}
put(ext(rr(.66,1.66,.33),.44,.07,3),silver,4.2,-1.45,0);
put(ext(disc(1),.32,.05,3,24),silver,-1.9,3.35,.05);put(ext(rr(2.3,.5,.08),.2,.03),dark,-1.9,3.35,0);
// ---- program counter lights
const led=new T.InstancedMesh(ext(rr(.24,.22,.05),.16,.03),new T.MeshBasicMaterial(),12);for(let i=0;i<12;i++){led.setMatrixAt(i,new T.Matrix4().setPosition(-4.2,CY+(5.5-i)*.36,0));led.setColorAt(i,new T.Color('#3a1233'))}led.frustumCulled=false;S.add(led);let ledPc=-1;
// ---- score display
put(ext(rr(1.36,1.22,.1),.36,.05),dark,4.15,.6,0);const sg=document.createElement('canvas');sg.width=128;sg.height=112;const sgT=new T.CanvasTexture(sg);sgT.encoding=T.sRGBEncoding;
{const o=new T.Mesh(new T.PlaneGeometry(1.2,1.05),new T.MeshBasicMaterial({map:sgT}));o.position.set(4.15,.6,.363);S.add(o)}
let sgV=null;const seven=v=>{if(v===sgV)return;sgV=v;const g=sg.getContext('2d');g.fillStyle='#1a0710';g.fillRect(0,0,128,112);g.lineWidth=9;g.lineCap='round';(v<0?[10,10]:[v/10%10|0,v%10]).forEach((d,k)=>{const x=24+k*50,m=[63,6,91,79,102,109,125,7,127,111,64][d];[[0,0,1,0],[1,0,1,1],[1,1,1,2],[0,2,1,2],[0,1,0,2],[0,0,0,1],[0,1,1,1]].forEach(([a,b,c,e],i)=>{g.strokeStyle=m>>i&1?'#ff3b4c':'#3a0f1b';const P=5;g.beginPath();g.moveTo(x+a*30+(a===c?0:P),18+b*38+(b===e?0:P));g.lineTo(x+c*30-(a===c?0:P),18+e*38-(b===e?0:P));g.stroke()})});sgT.needsUpdate=true};
// ================================ controls. Everything you press is on the board: four program keys, a joystick, Auto and Fry.
const dish=(t,h,d)=>h-d*(1-t*t);
// a sculpted cap, wide at the foot and dished on top; darker towards the foot, like a real key in a deep housing
const capGeo=(fx,fy,tx,ty,h,q,d)=>{const P=[],K=[],I=[],S=7,n=4*(S+1),rim=.1,A=tx/2,B=ty/2,
  ring=(a,b,z,q,c)=>{for(let e=0;e<4;e++)for(let i=0;i<=S;i++){const g=(e+i/S)*PI/2;P.push((e%3?q-a:a-q)+Math.cos(g)*q,(e<2?b-q:q-b)+Math.sin(g)*q,z);K.push(c,c,c)}};
  ring(fx/2,fy/2,0,q,.42);ring(fx/2,fy/2,.05,q,.5);ring(mix(fx/2,A+rim,.6),mix(fy/2,B+rim,.6),(h-rim)*.55,q*.97,.8);
  for(let k=0;k<=4;k++){const g=k/4*PI/2,c=rim*Math.cos(g);ring(A+c,B+c,h-rim+rim*Math.sin(g),q*.9-rim+c,1)}
  for(const t of[.82,.62,.42,.22])ring(A*t,B*t,dish(t,h,d),(q*.9-rim)*t,1);
  const R=P.length/3/n;for(let i=0;i<R-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n,c=b+n,e=a+n;I.push(a,b,c,a,c,e)}
  const m=P.length/3;P.push(0,0,dish(0,h,d));K.push(1,1,1);for(let j=0;j<n;j++)I.push((R-1)*n+j,(R-1)*n+(j+1)%n,m);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();return g};
const legend=(size,z,c,paint)=>{const g=new T.PlaneGeometry(size,size,12,12),p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setZ(i,z(p.getX(i),p.getY(i))+.012);
  const k=document.createElement('canvas');k.width=k.height=192;const x=k.getContext('2d');x.fillRect(0,0,192,192);x.fillStyle=x.strokeStyle='#fff';x.translate(96,96);paint(x);
  const t=new T.CanvasTexture(k);t.anisotropy=8;return new T.Mesh(g,new T.MeshBasicMaterial({color:c,alphaMap:t,transparent:true,depthWrite:false}))};
const word=(w,px)=>x=>{x.font=`700 ${px}px ${FONT}`;x.textAlign='center';x.textBaseline='middle';x.fillText(w,0,5)};
const dots=n=>x=>DOTS[n].split('|').forEach((q,b)=>[...q].forEach((c,a)=>{if(c!=='.')x.fillRect((a-4.5)*20,(b-4.5)*20,20.5,20.5)}));
const lathe=p=>{const g=new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),64);g.rotateX(PI/2);return g};
const gloss=(c,q)=>mat(c,{roughness:q,side:T.DoubleSide});
// soft light that a lit part throws on what is around it
const haloT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),k=g.createRadialGradient(64,64,8,64,64,64);k.addColorStop(0,'#fff');k.addColorStop(.45,'#777');k.addColorStop(1,'#000');g.fillStyle=k;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const halo=(w,h,x,y,z,c)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:haloT,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.position.set(x,y,z);o.renderOrder=2;S.add(o);return o};
const keys=[],addKey=o=>{keys.push({base:.1,down:0,tap:0,z:0,hot:0,on:0,idle:0,gain:.4,spill:0,lit:()=>false,...o});return keys[keys.length-1]};
// ---- program keys, each in the colour of what it draws
put(ext(rr(9,1.72,.34),.26,.07,3),dark,0,PY,0);
{const G=capGeo(1.98,1.4,1.5,.98,.66,.32,.07),z=(x,y)=>dish(Math.min(1,Math.max(Math.abs(x)/.75,Math.abs(y)/.49)),.66,.07);
 PROG.forEach(([id,name,c],i)=>{const x=(i-1.5)*2.2,g=new T.Group(),col=new T.Color(c);g.position.set(x,PY,.1);S.add(g);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.3,emissive:col});put(G,m,0,0,0,g).receiveShadow=false;const l=legend(.98,z,'#ffffff',dots(id));g.add(l);
  addKey({name,g,m,ink:l.material,x,y:PY,rx:1.02,ry:.82,top:.5,col,dim:col.clone().multiplyScalar(.2).add(new T.Color('#1a0a26')),halo:halo(3.4,3,x,PY,.27,c),gain:.5,spill:.75,lit:()=>base===id,fire:()=>pickProgram(id),prog:id})})}
// ---- Auto: glows while the autopilot has the stick
{const g=new T.Group(),col=new T.Color('#ffae1f'),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.35,emissive:col});g.position.set(.02,-7.72,.02);S.add(g);
 put(ext(rr(1.72,1.02,.45),.16,.05,3),dark,.02,-7.72,0);put(capGeo(1.52,.84,1.16,.5,.46,.4,.04),m,0,0,0,g).receiveShadow=false;
 g.add(legend(1.3,(x,y)=>dish(Math.min(1,Math.max(Math.abs(x)/.58,Math.abs(y)/.25)),.46,.04),'#2b0f3f',word('Auto',72)));
 addKey({name:'Auto',base:.02,g,m,x:.02,y:-7.72,rx:.9,ry:.62,top:.3,col,dim:new T.Color('#a98fc2'),halo:halo(2.7,2.1,.02,-7.72,.17,'#ffae1f'),gain:.36,spill:.5,lit:()=>auto&&isSnake,fire:()=>setAuto(!auto)})}
// ---- Fry: a big arcade plunger in a ring of lights
const FL=20,fryLed=new T.InstancedMesh(new T.SphereGeometry(.075,10,8),new T.MeshBasicMaterial(),FL),EMBER=new T.Color('#4d0a1a'),HOT=new T.Color('#ff3346'),WHITE=new T.Color('#fff1c4'),tint=new T.Color();let fryAt=-1e9;
{const g=new T.Group(),col=new T.Color('#ff1a30'),m=new T.MeshStandardMaterial({color:col,roughness:.16,emissive:'#ff1420',side:T.DoubleSide});g.position.set(FX,FY,.12);S.add(g);
 put(lathe([[1.64,0],[1.64,.22],[1.6,.34],[1.52,.4],[1.38,.4],[1.31,.35],[1.29,.2],[1.29,0]]),gloss('#1b0a26',.28),FX,FY,0);
 put(lathe([[1.24,0],[1.24,.66],[1.215,.79],[1.15,.88],[1.06,.93],[.95,.945],[.74,.92],[.5,.9],[.25,.89],[0,.885]]),m,0,0,0,g).receiveShadow=false;
 g.add(legend(1.9,(x,y)=>.885+.06*Math.min(1,(x*x+y*y)/.9),'#fff6e8',word('Fry',92)));
 for(let i=0;i<FL;i++){const a=i/FL*2*PI;fryLed.setMatrixAt(i,new T.Matrix4().setPosition(FX+Math.cos(a)*1.45,FY+Math.sin(a)*1.45,.4));fryLed.setColorAt(i,EMBER)}fryLed.frustumCulled=false;S.add(fryLed);
 addKey({name:'Fry a gate',base:.12,g,m,x:FX,y:FY,rx:1.42,ry:1.42,top:.75,round:true,col,dim:col,idle:.06,gain:.8,halo:halo(4.8,4.8,FX,FY,.02,'#ff2a3c'),spill:.75,fire:()=>{fryAt=performance.now();head[1]=0;fryOne()},fry:true})}
// ---- the joystick
const DIRS=[[0,1],[1,0],[0,-1],[-1,0]],stick={x:0,y:0,vx:0,vy:0,ax:0,ay:0,hold:false,kick:0,k:0},sg3=new T.Group(),AMBER=new T.Color('#ffd15c'),DUSK=new T.Color('#7a55a3');
put(lathe([[1.76,0],[1.76,.18],[1.72,.29],[1.62,.35],[1.46,.35],[1.38,.3],[1,.16],[.5,.1],[0,.1]]),gloss('#1b0a26',.34),SX,SY,0);
const rimLight=new T.Mesh(new T.TorusGeometry(1.54,.05,8,72),new T.MeshBasicMaterial());rimLight.position.set(SX,SY,.35);S.add(rimLight);const stickHalo=halo(4.9,4.9,SX,SY,.02,'#ffae1f');
sg3.position.set(SX,SY,.18);S.add(sg3);
{const add=(g,m,z)=>{const o=put(g,m,0,0,z,sg3);o.castShadow=o.receiveShadow=false;return o},sh=new T.CylinderGeometry(.17,.21,1,24);sh.rotateX(PI/2);
 add(lathe([[.74,0],[.7,.07],[.4,.16],[.24,.2],[0,.2]]),gloss('#3a1a55',.4),.02);add(sh,silver,.65);add(new T.SphereGeometry(.8,44,32),mat('#ffa91a',{roughness:.13,emissive:'#ff8a00',emissiveIntensity:.08}),1.4)}
const shade=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({color:'#0d0314',alphaMap:haloT,transparent:true,opacity:.6,depthWrite:false}));shade.renderOrder=1;S.add(shade);
const arrows=DIRS.map(([x,y])=>{const o=new T.Mesh(ext(poly([[0,.21],[-.23,-.14],[.23,-.14]]),.08,.02),new T.MeshBasicMaterial({color:DUSK}));o.position.set(SX+x*1.96,SY+y*1.96,.01);o.rotation.z=-Math.atan2(x,y);S.add(o);return o});
// ---- light that races along the copper from a control into the chip
const head=[99,99];let rush;
{const P=[],A=[],I=[];for(const w of WIRES){let d=0;for(let i=1;i<w.p.length;i++){const[a,b]=[w.p[i-1],w.p[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l*.085,ny=(b[0]-a[0])/l*.085,n=P.length/3;P.push(a[0]+nx,a[1]+ny,.018,a[0]-nx,a[1]-ny,.018,b[0]+nx,b[1]+ny,.018,b[0]-nx,b[1]-ny,.018);A.push(d,1,w.side,d,-1,w.side,d+l,1,w.side,d+l,-1,w.side);I.push(n,n+1,n+2,n+1,n+3,n+2);d+=l}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aW',new T.Float32BufferAttribute(A,3));g.setIndex(I);
 rush=new T.Mesh(g,new T.ShaderMaterial({uniforms:{uH:{value:new T.Vector2(99,99)}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'attribute vec3 aW;varying vec3 vW;void main(){vW=aW;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec2 uH;varying vec3 vW;void main(){float d=(vW.z<.5?uH.x:uH.y)-vW.x,a=(d>0.?exp(-d*.75):exp(d*9.))*(1.-vW.y*vW.y*.7);vec3 c=vW.z<.5?vec3(1.,.72,.2):vec3(1.,.3,.22);gl_FragColor=vec4(c*a*1.25+vec3(1.,.9,.8)*exp(-abs(d)*7.)*a,1.);}'}));rush.frustumCulled=false;rush.renderOrder=2;S.add(rush)}
let lastDir=-1;const moveKeys=(now,dt,s)=>{
  if(s&&s.dir!==lastDir){if(isSnake&&lastDir>=0)head[0]=0;lastDir=s.dir}
  for(let i=0;i<2;i++)head[i]+=dt*19;rush.material.uniforms.uH.value.set(head[0],head[1]);rush.visible=Math.min(head[0],head[1])<16;
  const blaze=fried.size?(still?.35:.3+.25*Math.sin(now*.006)):0;
  for(const k of keys){const p=k.down||now<k.tap,l=k.lit();k.z+=((p?-.24:l?-.1:0)-k.z)*Math.min(1,dt*32);k.hot+=((p?1:0)-k.hot)*Math.min(1,dt*(p?45:7));k.on+=((l?1:0)-k.on)*Math.min(1,dt*11);k.g.position.z=k.base+k.z;
    const v=Math.max(k.on,k.hot,k.fry?blaze:0);k.m.color.lerpColors(k.dim,k.col,v);k.m.emissiveIntensity=k.idle+v*k.gain;k.halo.material.color.copy(k.col).multiplyScalar(v*k.spill);k.halo.visible=v>.01;if(k.ink)k.ink.opacity=.55+.45*v}
  // lights around Fry chase when you hit it, then blink for as long as something is burning
  const t=(now-fryAt)/1000;for(let i=0;i<FL;i++){let v=fried.size?(still||((i+(now/280|0))&1)?.9:.1):.16;tint.lerpColors(EMBER,HOT,v);if(t<1.1){const d=((t*2.4-i/FL)%1+1)%1;tint.lerp(WHITE,Math.exp(-d*6)*(1.1-t))}fryLed.setColorAt(i,tint)}fryLed.instanceColor.needsUpdate=true;
  // the stick: your thumb, a key press, or the autopilot leaning it the way the snake is going
  const own=auto&&isSnake,[tx,ty]=stick.hold?[stick.ax,stick.ay]:now<stick.kick?DIRS[stick.k]:own&&s&&s.dir>=0?DIRS[s.dir]:[0,0];
  if(still){stick.x=tx;stick.y=ty}else for(let n=Math.ceil(dt/.008),h=dt/n;n--;){stick.vx+=((tx-stick.x)*430-stick.vx*25)*h;stick.vy+=((ty-stick.y)*430-stick.vy*25)*h;stick.x+=stick.vx*h;stick.y+=stick.vy*h}
  const l=Math.hypot(stick.x,stick.y);if(l>.001)sg3.quaternion.setFromAxisAngle(V(-stick.y/l,stick.x/l,0),Math.min(1.15,l)*.46);else sg3.quaternion.identity();
  const f=Math.sin(Math.min(1.15,l)*.46)*1.4/(l||1);shade.position.set(SX+stick.x*f+.72,SY+stick.y*f+.9,.37);
  arrows.forEach((o,i)=>o.material.color.lerpColors(DUSK,AMBER,clamp((stick.x*DIRS[i][0]+stick.y*DIRS[i][1])*1.6-.5,0,1)));
  glowA+=((own?1:stick.hold?.75:.12)-glowA)*Math.min(1,dt*8);rimLight.material.color.lerpColors(DUSK,AMBER,glowA);stickHalo.material.color.set('#ffae1f').multiplyScalar(glowA*.55)};let glowA=0;
// ---- the screen: 4,096 blocks whose height is their brightness
const D=new T.Group();D.position.set(0,2.2,.32);D.rotation.x=PI/3;S.add(D);
put(ext(rr(8,8,.4),.42,.12,3),dark,0,4,-.22,D);
for(const x of[-3.3,3.3]){const g=ext(poly([[2.5,0],[4.15,0],[3.35,1.9]]),.16);g.rotateY(PI/2);g.rotateX(PI/2);const o=put(g,purple,x-.08,0,0);o.visible=true}
const fbD=new Uint8Array(4096*4),fbT=new T.DataTexture(fbD,64,64),hgt=new Float32Array(4096);
const inst=(g,n)=>{const o=new T.InstancedBufferGeometry();o.setAttribute('position',g.getAttribute('position'));if(g.getAttribute('normal'))o.setAttribute('normal',g.getAttribute('normal'));if(g.index)o.setIndex(g.index);o.instanceCount=n;return o};
{const b=new T.BoxGeometry(1,1,1);b.translate(0,0,.5);b.setIndex([...b.index.array.slice(0,30)]);
 const o=new T.Mesh(inst(b,4096),new T.ShaderMaterial({uniforms:{uF:{value:fbT}},vertexShader:`uniform sampler2D uF;varying vec3 vC;void main(){int i=gl_InstanceID;vec4 t=texelFetch(uF,ivec2(i&63,i>>6),0);vec2 c=vec2(float(i&63)-31.5,31.5-float(i>>6));float up=normal.z,l=up>.5?1.:normal.y>.5?.74:normal.y<-.5?.34:normal.x<0.?.6:.46;vC=(t.rgb*1.06+vec3(.05,.022,.07))*l*mix(.62,1.,max(position.z,up));gl_Position=projectionMatrix*modelViewMatrix*vec4((c+position.xy*.88)*.1135,position.z*(.03+t.a*.72),1.);}`,fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);}`}));
 o.position.set(0,4,.2);o.frustumCulled=false;D.add(o)}
const shine=new T.PointLight('#ffffff',0,17,1.4);shine.position.set(0,.2,4.6);S.add(shine);
// ================================ the die
const rows=Math.ceil(N.nid/64),st=new Uint8Array(64*rows*2),stT=new T.DataTexture(st,64,rows,T.RGFormat),soft=new Float32Array(N.nid);
const U={uS:{value:stT},uP:{value:999},uT:{value:0},uUpp:{value:1},uRes:{value:new T.Vector2(1,1)},uPpu:{value:1}};
const LIB='uniform sampler2D uS;uniform float uP,uT,uUpp;vec2 st(float n){int i=int(n+.5);return texelFetch(uS,ivec2(i&63,i>>6),0).rg;}\n';
const die=new T.Group();die.position.set(DX,CY,DZ);die.scale.setScalar(DS);S.add(die);die.updateMatrixWorld();
const world=(x,y,z=0)=>V(DX+x*DS,CY+y*DS,DZ+z*DS);
put(new T.BoxGeometry(4.5,DH,.2),dark,0,CY,DZ-.102);
const GW=48,GH=46,glD=new Uint8Array(GW*GH*4).fill(255),glA=new Float32Array(GW*GH*3),glT=new T.DataTexture(glD,GW,GH);glT.minFilter=glT.magFilter=T.LinearFilter;
for(const c of cells){c.rgb=hex(BLOCK[c.mod][1]);c.g=(clamp((c.y/(H+5)+.5)*GH|0,0,GH-1)*GW+clamp((c.x/(W+5)+.5)*GW|0,0,GW-1))*3}
{const c=document.createElement('canvas'),K=11;c.width=(W+5)*K;c.height=(H+5)*K;const g=c.getContext('2d');g.fillStyle='#1a0a26';g.fillRect(0,0,c.width,c.height);
 g.setTransform(K,0,0,-K,(W+5)/2*K,(H+5)/2*K);
 for(const b of blocks){g.fillStyle='#271036';g.fillRect(b.x-.8,b.y-b.h-.6,b.w+1.6,b.h+1.2);g.strokeStyle=BLOCK[b.k][1]+'66';g.lineWidth=.16;g.strokeRect(b.x-.8,b.y-b.h-.6,b.w+1.6,b.h+1.2)}
 g.fillStyle='#e9b04a';for(let s=0;s<4;s++)for(let i=0;i<14;i++){const t=(i-6.5)*.3/DS,o=(s%2?H+5:W+5)/2-1.35;g.save();g.rotate(s*PI/2);g.fillRect(o-.75,t-.95,1.7,1.9);g.restore()}
 const t=new T.CanvasTexture(c);t.anisotropy=8;
 const o=new T.Mesh(new T.PlaneGeometry(W+5,H+5),new T.ShaderMaterial({uniforms:{uM:{value:t},uG:{value:glT}},vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:'uniform sampler2D uM,uG;varying vec2 vU;varying vec3 vW;void main(){vec3 m=texture2D(uM,vU).rgb,V=normalize(cameraPosition-vW);vec3 film=.5+.5*cos(6.283*(V.z*1.7+V.x*.6+vU.x*.45+vU.y*.3+vec3(0.,.33,.67)));float s=pow(max(dot(reflect(-normalize(vec3(-.42,-.5,.76)),vec3(0.,0.,1.)),V),0.),26.);gl_FragColor=vec4(m*.9+film*.075+texture2D(uG,vU).rgb*.62+vec3(1.,.9,.96)*s*.3,1.);}'}));o.position.z=.01;die.add(o)}
// ---- gates: a D with a bubble. Far away they are simple, close up they get bevels, and only the visible ones are drawn.
const dShape=()=>{const s=new T.Shape();s.moveTo(-.5,-.34);s.lineTo(.04,-.34);s.absarc(.04,0,.34,-PI/2,PI/2);s.lineTo(-.5,.34);s.closePath();return s},bub=()=>{const s=new T.Shape();s.absarc(.465,0,.085,0,2*PI);return s};
const gMat=new T.ShaderMaterial({uniforms:U,vertexShader:LIB+'attribute vec4 aG,aC;varying vec3 vC,vN,vV;varying float vO,vF,vZ,vP;varying vec2 vL;void main(){vec2 a=st(aG.z);float dl=uP-aG.w;vO=dl>=0.?a.g:a.r;vP=abs(a.g-a.r)*step(0.,dl)*exp(-dl*.13);vF=aC.a;vC=aC.rgb;vN=normal;vZ=position.z;vL=position.xy;vec4 w=modelMatrix*vec4(position.xy+aG.xy,position.z*mix(.42,.78,vO),1.);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:'uniform float uT;varying vec3 vC,vN,vV;varying float vO,vF,vZ,vP;varying vec2 vL;void main(){vec3 n=normalize(vN),V=normalize(vV),L=normalize(vec3(-.42,-.5,.76));float d=max(dot(n,L),0.);vec3 c=mix((vC*.17+vec3(.03,.015,.045))*(.45+.9*d),vC*mix(.3+.42*d,.97,smoothstep(.25,.95,n.z))*mix(.62,1.,vZ)+.07*n.z,vO);float s=pow(max(dot(reflect(-L,n),V),0.),22.);c+=vec3(1.,.95,.9)*(s*.2+vP*(.25+.6*max(n.z,0.)));if(vF>.5){float e=.5+.5*sin(uT*6.+vL.x*9.)*sin(uT*4.3+vL.y*11.);c=vec3(.07,.05,.06)*(.5+d)+vec3(1.,.28,.05)*(.25+.75*e)*smoothstep(.12,0.,abs(sin(vL.x*8.+vL.y*5.)*sin(vL.y*9.-vL.x*3.)));}gl_FragColor=vec4(c,1.);}'});
const gates=(g,max)=>{const o=inst(g,0),a=new T.InstancedBufferAttribute(new Float32Array(max*4),4),c=new T.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(T.DynamicDrawUsage);c.setUsage(T.DynamicDrawUsage);o.setAttribute('aG',a);o.setAttribute('aC',c);const m=new T.Mesh(o,gMat);m.frustumCulled=false;die.add(m);
  return{m,fill(list){let i=0;for(const q of list){a.array.set([q.x,q.y,q.net,q.lv],i*4);c.array.set([...q.rgb,fried.has(q.id)?1:0],i*4);i++}o.instanceCount=i;a.needsUpdate=c.needsUpdate=true}}};
const nand=cells.filter(c=>c.id<N.G),flop=cells.filter(c=>c.id>=N.G);
const far=[gates(ext(dShape(),1,0,1,3),nand.length),gates(ext(rr(1.12,.76,.1),1,0,1,1),flop.length)],close=[gates(ext([dShape(),bub()],1,.06,2,9),nand.length),gates(ext(rr(1.12,.76,.1),1,.06,2,4),flop.length)];
const repaint=()=>{far[0].fill(nand);far[1].fill(flop);viewKey=''};let viewKey='';
// ---- copper traces on the silicon
const strip=(n)=>{const p=[],q=[];for(let i=0;i<=n;i++){p.push(i/n,-1,0,i/n,1,0);if(i<n)q.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(q);return g};
const E=[],Q=[],Al=[],A1=[],A2=[];
for(const c of cells)ins(c).forEach((n,j)=>{const s=at.get(n);if(!s)return;const ff=c.id>=N.G,x1=s.x+(s.id>=N.G?.55:.53),X=c.x-(ff?.55:.49),y=c.y+(ff||ins(c).length<2?0:j?-.19:.19),mx=c.x-.68-(s.net%6)*.055,P=[[x1,s.y],[mx,s.y],[mx,y],[X,y]];let L=0;const d=[0];for(let i=1;i<4;i++)d.push(L+=Math.abs(P[i][0]-P[i-1][0])+Math.abs(P[i][1]-P[i-1][1]));
  for(let i=1;i<4;i++){E.push(...P[i-1],...P[i]);Q.push(d[i-1]/L,d[i]/L,n,s.lv);Al.push(s.mod===c.mod?1:.55)}
  A1.push(x1,s.y,X,y);A2.push(n,s.lv,Math.hypot(X-x1,y-s.y))});
const ia=(a,n)=>new T.InstancedBufferAttribute(new Float32Array(a),n);
const tg=inst(strip(1),Al.length);tg.setAttribute('aE',ia(E,4));tg.setAttribute('aQ',ia(Q,4));tg.setAttribute('aA',ia(Al,1));
const glowOpt={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide};
const traces=new T.Mesh(tg,new T.ShaderMaterial({uniforms:U,...glowOpt,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:LIB+'attribute vec4 aE,aQ;attribute float aA;varying float vD,vA;varying vec2 vS;void main(){vS=st(aQ.z);vec2 p=mix(aE.xy,aE.zw,position.x),d=normalize(aE.zw-aE.xy+vec2(1e-5)),n=vec2(-d.y,d.x);vec4 c=projectionMatrix*modelViewMatrix*vec4(p,.03,1.);float k=max(.055,c.w*uUpp*.6);p+=n*position.y*k+d*(position.x*2.-1.)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,.03,1.);vA=aA*.055/k;vD=mix(aQ.x,aQ.y,position.x)-(uP-aQ.w)*.5;}',
fragmentShader:'varying float vD,vA;varying vec2 vS;void main(){float on=vD<0.?vS.g:vS.r,h=abs(vS.g-vS.r)*smoothstep(.35,0.,abs(vD));gl_FragColor=vec4(mix(vec3(.2,.1,.27),vec3(.92,.58,.27),on)*vA+vec3(1.,.93,.75)*h*vA,1.);}'}));traces.frustumCulled=false;die.add(traces);
// ---- signals in flight: arcs that leap from gate to gate when a value changes
const ARC=LIB+'attribute vec4 aE;attribute vec3 aN;uniform float uSel;uniform vec2 uRes;varying float vU,vL,vO,vS;vec3 arc(float u){return vec3(mix(aE.xy,aE.zw,u),.4+(.5+aN.z*.12)*4.*u*(1.-u));}void main(){vec2 a=st(aN.x);float L=(uP-aN.y)/3.,ch=abs(a.g-a.r),go=uSel>.5?1.:step(.5,ch)*step(0.,L)*step(L,10.);vU=position.x;vL=L;vO=uSel>.5?(uP>=aN.y?a.g:a.r):a.g;vS=uSel;if(go<.5){gl_Position=vec4(2.,2.,2.,1.);return;}mat4 m=projectionMatrix*modelViewMatrix;vec4 c=m*vec4(arc(vU),1.),e=m*vec4(arc(vU+.03),1.);vec2 d=(e.xy/e.w-c.xy/c.w)*uRes;d=normalize(d+vec2(1e-5));c.xy+=vec2(-d.y,d.x)*position.y*(uSel>.5?2.8:2.3)/uRes*2.*c.w;gl_Position=c;}';
const ARCF='uniform float uT;varying float vU,vL,vO,vS;void main(){vec3 k=mix(vec3(.5,.32,1.),vec3(1.,.8,.4),vO);if(vS>.5){float f=fract(vU*2.-uT*.9);gl_FragColor=vec4(k*(.4+.9*smoothstep(.75,1.,f)),1.);return;}if(vU>vL)discard;float t=clamp((vL-1.)/9.,0.,1.);gl_FragColor=vec4(k*(1.-t)*(1.-t)*(.2+.55*exp(-(vL-vU)*3.)),1.);}';
const arcs=(e,n,s)=>{const g=inst(strip(14),e.length/4);g.setAttribute('aE',ia(e,4));g.setAttribute('aN',ia(n,3));const o=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,uSel:{value:s}},...glowOpt,vertexShader:ARC,fragmentShader:ARCF}));o.frustumCulled=false;die.add(o);return o};
const flights=arcs(A1,A2,0);let wires=null;
const ring=new T.Mesh((()=>{const s=rr(1.7,1.16,.22);s.holes.push(rr(1.52,.98,.16,T.Path));return new T.ShapeGeometry(s)})(),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.95}));ring.position.z=.05;ring.visible=false;die.add(ring);
const select=c=>{if(wires){die.remove(wires);wires.geometry.dispose();wires.material.dispose();wires=null}ring.visible=!!c;if(!c)return;ring.position.x=c.x;ring.position.y=c.y;const e=[],n=[];for(let i=0;i<A2.length/3;i++)if(A2[3*i]===c.net||(Math.abs(A1[4*i+2]-(c.x-(c.id>=N.G?.55:.49)))<1e-4&&Math.abs(A1[4*i+3]-c.y)<.25)){e.push(...A1.slice(4*i,4*i+4));n.push(...A2.slice(3*i,3*i+3))}if(e.length)wires=arcs(e,n,1)};
// ---- sparks and smoke
const PN=420,pO=new Float32Array(PN*3),pA=new Float32Array(PN*4).fill(-99),pB=new Float32Array(PN*4).fill(1);let pI=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pO,3));pg.setAttribute('aA',new T.BufferAttribute(pA,4));pg.setAttribute('aB',new T.BufferAttribute(pB,4));
const puff=new T.Points(pg,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:'attribute vec4 aA,aB;uniform float uT,uPpu;varying float vK,vT;void main(){float t=uT-aA.w,k=t/aB.x;vK=k;vT=aB.z;if(t<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec3 p=position+aA.xyz*t;if(aB.z>.5)p.z-=aB.w*t*t;else p.xy+=vec2(sin(t*2.+aB.w*9.),cos(t*1.7+aB.w*7.))*aB.y*.3*k;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=clamp(aB.y*(aB.z>.5?1.-k*.6:.5+k*1.9)*uPpu/gl_Position.w,1.,260.);}',
fragmentShader:'varying float vK,vT;void main(){float d=length(gl_PointCoord-.5)*2.;if(vT>.5){float a=smoothstep(1.,.1,d)*(1.-vK);gl_FragColor=vec4(mix(vec3(1.,.96,.75),vec3(1.,.36,.08),vK)*a*1.5,0.);}else{float a=smoothstep(1.,0.,d)*.42*(1.-vK)*min(1.,vK*9.);gl_FragColor=vec4(vec3(.23,.19,.25)*a,a);}}'}));puff.frustumCulled=false;puff.renderOrder=5;S.add(puff);
const emit=(p,v,life,size,type,g)=>{pO.set([p.x,p.y,p.z],pI*3);pA.set([...v,U.uT.value],pI*4);pB.set([life,size,type,g],pI*4);pI=(pI+1)%PN;for(const k of['position','aA','aB'])pg.getAttribute(k).needsUpdate=true};
const rnd=(a,b)=>a+Math.random()*(b-a);let shake=0;
const boom=c=>{const p=world(c.x,c.y,.7),k=(C?C.d:20)*.075;emit(p,[0,0,0],.2,k*2.6,1,0);for(let i=0;i<(still?0:54);i++)emit(p,[rnd(-1,1)*k,rnd(-1,1)*k,rnd(.7,2.6)*k],rnd(.45,1.2),k*rnd(.05,.13),1,k*2.2);for(let i=0;i<9;i++)emit(p,[rnd(-.16,.16)*k,rnd(-.16,.16)*k,rnd(.3,.9)*k],rnd(1.2,2.8),k*rnd(.35,.6),0,Math.random());if(!still)shake=1};
// ================================ light
const sun=new T.DirectionalLight('#fff3dc',.8);sun.position.set(-8,-10,16);sun.target.position.set(0,-1.5,0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-11,right:11,top:12,bottom:-12,near:4,far:44});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;S.add(sun,sun.target);
const pm=new T.PMREMGenerator(R);
const isDark=()=>doc.dataset.theme==='dark'||(doc.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);let night=false;
const theme=()=>{night=isDark();const g=new T.Color(getComputedStyle(document.body).backgroundColor);S.background=g;
  const r=new T.Scene();r.background=new T.Color(night?'#1c0c2b':'#59486a');const box=(c,i,x,y,z,w,h,d)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i)}));m.position.set(x,y,z);r.add(m)};
  const q=night?.4:1;box('#ffffff',3.4*q,-3,-2,9,7,5,.3);box('#ffe2b0',2.6*q,8,2,4,.3,8,4);box('#e6d4ff',2*q,-8,4,3,.3,7,3);box('#ffffff',1.8*q,0,10,4,9,.3,3);box('#3a1a55',.7,0,0,-6,20,20,.3);
  S.environment?.dispose();S.environment=pm.fromScene(r,.03).texture;for(const m of[gold,silver])m.envMapIntensity=night?2.2:1.6;sun.intensity=night?.34:.8;sun.color.set(night?'#c9b0ff':'#fff3dc');deskShadow.material.color.set(night?'#000000':'#6b2f00');deskShadow.material.opacity=night?.5:.34;R.shadowMap.needsUpdate=true};
theme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',theme);const themeWatch=new MutationObserver(theme);themeWatch.observe(doc,{attributes:true,attributeFilter:['data-theme']});
// ================================ camera: orbits a point C, always framed in the part of the page the panel leaves free
let C=null,goal=null,fly=null,par=0,parT=0,inB=0,inR=0,tb=0,tr=0,first=true;
const area=()=>{const w=innerWidth-inR,h=innerHeight-inB;return{w,h,f:1.8*Math.max(h,w*.9)}};
const basis=(th,ph)=>{const dir=V(Math.cos(ph)*Math.sin(th),-Math.cos(ph)*Math.cos(th),Math.sin(ph)),right=V(Math.cos(th),Math.sin(th),0);return{dir,right,up:dir.clone().cross(right)}};
const frame=(pts,th,ph,pad)=>{const{w,h,f}=area(),{dir,right,up}=basis(th,ph),c=new T.Box3().setFromPoints(pts).getCenter(V(0,0,0));let d=20;const q=V(0,0,0);
  for(let k=0;k<9;k++){let a=1e9,b=-1e9,e=1e9,g=-1e9;for(const p of pts){q.copy(p).sub(c);const z=Math.max(.05*d,d-q.dot(dir)),X=q.dot(right)/z*f,Y=q.dot(up)/z*f;a=Math.min(a,X);b=Math.max(b,X);e=Math.min(e,Y);g=Math.max(g,Y)}c.addScaledVector(right,(a+b)/2*d/f).addScaledVector(up,(e+g)/2*d/f);d*=Math.max((b-a)/(w-2*pad),(g-e)/(h-2*pad))}
  return{x:c.x,y:c.y,z:c.z,d,th,ph}};
const sB=Math.sin(PI/3),dPts=[];for(const x of[-4,4])for(const t of[0,8])for(const z of[0,.7])dPts.push(V(x,2.2+t*.5-z*sB,.32+t*sB+z*.5));
const mPts=[V(-5,Y0,0),V(5,Y0,0),V(-5,Y1,0),V(5,Y1,0),V(-5,Y0,-.3),V(5,Y0,-.3),...dPts],cPts=[];for(const x of[-2.3,2.3])for(const y of[-DH/2,DH/2])for(const z of[.3,.6])cPts.push(V(x,CY+y,z));
const views={
  play:()=>{const a=area(),w=a.w/a.h>.86;return frame(mPts,w?-.44:0,w?.74:.86,w?26:9)},
  chip:()=>{const a=area();return frame(cPts,a.w/a.h>1.1?-.42:-.2,.86,a.w>600?34:14)},
  code:()=>frame(dPts,tr?-.44:0,.62,10),
  gate:c=>()=>{const a=area(),p=world(c.x,c.y,.3);return{x:p.x,y:p.y,z:p.z,d:a.f*8.5*DS/Math.min(a.w,a.h*1.15),th:-.5,ph:.82}},
  block:b=>()=>frame([0,1].flatMap(i=>[0,1].flatMap(j=>[0,1.4].map(z=>world(b.x-1+i*(b.w+2),b.y+1.5-j*(b.h+3),z)))),-.3,.84,22)};
const go=(g,dur=.95)=>{goal=g;fly=still||!C?null:{t:0,dur,a:{...C}}};
const turn=(a,b)=>{const d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d};
const aim=()=>{const{w,h,f}=area(),fw=innerWidth,fh=innerHeight,{dir}=basis(C.th+par,C.ph);cam.fov=2*Math.atan(fh/2/f)*180/PI;cam.aspect=fw/fh;cam.near=C.d*.04;cam.far=C.d+60;cam.position.set(C.x,C.y,C.z).addScaledVector(dir,C.d);cam.lookAt(C.x,C.y,C.z);cam.setViewOffset(fw,fh,fw/2-w/2,fh/2-h/2,fw,fh);cam.updateMatrixWorld();
  U.uUpp.value=1/(f*dpr*DS);U.uPpu.value=f*dpr;U.uRes.value.set(fw*dpr,fh*dpr)};
const ray=new T.Raycaster(),ndc=new T.Vector2(),hitP=V(0,0,0);
const cast=(px,py)=>ray.setFromCamera(ndc.set(px/innerWidth*2-1,1-py/innerHeight*2),cam);
const ground=(px,py,z)=>{cast(px,py);const o=ray.ray,t=(z-o.origin.z)/o.direction.z;return t>0&&t<200?hitP.clone().copy(o.origin).addScaledVector(o.direction,t):null};
const onScreen=(px,py)=>{cast(px,py);const p=new T.Plane().setFromNormalAndCoplanarPoint(V(0,-sB,.5),V(0,2.2,.32)),h=ray.ray.intersectPlane(p,V(0,0,0));if(!h)return false;const t=(h.z-.32)/sB;return Math.abs(h.x)<4&&t>0&&t<8};
const loose=()=>{goal=null;fly=null};
const keep=()=>{const m=mode==='chip';C.x=clamp(C.x,m?-2.7:-5,m?2.7:5);C.y=clamp(C.y,m?CY-2.7:-12,m?CY+2.7:6)};
const zoom=(k,px,py)=>{loose();const max=views.play().d*1.35;C.d=Math.max(C.d,.01);if(k<1)C.z=mix(C.z,DZ,1-k*k);const a=ground(px,py,C.z);C.d=clamp(C.d*k,.22,max);aim();const b=ground(px,py,C.z);if(a&&b){C.x+=a.x-b.x;C.y+=a.y-b.y}keep();aim();if(mode==='play'&&C.d<10&&Math.abs(C.x)<3.2&&Math.abs(C.y-CY)<3.4)setMode('chip',true)};
const pan=(x0,y0,x1,y1)=>{loose();const a=ground(x0,y0,C.z),b=ground(x1,y1,C.z);if(a&&b){C.x+=a.x-b.x;C.y+=a.y-b.y;keep()}};
const orbit=(dx,dy)=>{loose();C.th-=dx*.0075;C.ph=clamp(C.ph+dy*.006,.1,1.52)};
// ---- fingers
const pts=new Map();let moved=0,downAt=0,swipe=null,btn=0;const xy=e=>[e.clientX,e.clientY];
cv.addEventListener('pointerdown',e=>{if(!C)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,xy(e));btn=e.button||(e.shiftKey?2:0);if(pts.size===1){moved=0;downAt=e.timeStamp;swipe=mode==='play'&&cur==='snake'&&onScreen(...xy(e))?xy(e):null}else{moved=99;swipe=null}});
cv.addEventListener('pointermove',e=>{const o=pts.get(e.pointerId),p=xy(e);if(!o){if(e.pointerType==='mouse')parT=(e.clientX/innerWidth-.5)*.1;return}
  const dx=p[0]-o[0],dy=p[1]-o[1];
  if(pts.size===1){moved+=Math.hypot(dx,dy);if(swipe){const sx=p[0]-swipe[0],sy=p[1]-swipe[1];if(Math.max(Math.abs(sx),Math.abs(sy))>24){press(Math.abs(sx)>Math.abs(sy)?(sx>0?2:4):(sy>0?3:1));swipe=p}}else if(moved>7)btn===2?pan(...o,...p):orbit(dx,dy)}
  else{const q=[...pts].find(([i])=>i!==e.pointerId)[1],a=[o[0]-q[0],o[1]-q[1]],b=[p[0]-q[0],p[1]-q[1]],la=Math.hypot(...a),lb=Math.hypot(...b);pan((o[0]+q[0])/2,(o[1]+q[1])/2,(p[0]+q[0])/2,(p[1]+q[1])/2);if(la>8&&lb>8){C.th+=turn(Math.atan2(a[1],a[0]),Math.atan2(b[1],b[0]));zoom(la/lb,(p[0]+q[0])/2,(p[1]+q[1])/2)}}
  pts.set(e.pointerId,p)});
const lift=e=>{if(!pts.delete(e.pointerId)||e.type!=='pointerup'||moved>7||e.timeStamp-downAt>600)return;const p=ground(...xy(e),DZ+.3*DS);if(!p)return;const x=(p.x-DX)/DS,y=(p.y-CY)/DS,inside=Math.abs(p.x)<PK/2+.3&&Math.abs(p.y-CY)<PK/2+.3;
  if(mode!=='chip'){if(inside)setMode('chip');return}
  let b=null,d=Math.max(.95,15/pxu());for(const c of cells){const q=Math.hypot((c.x-x)*.8,c.y-y);if(q<d){d=q;b=c}}pick(b)};
cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();if(C)zoom(Math.exp(clamp(e.deltaY,-120,120)*.0022),...xy(e))},{passive:false});
const pxu=()=>area().f*DS/C.d;
// ---- page elements that sit on top of 3D things
const over=$('over');
for(const k of keys){const b=document.createElement('button');b.setAttribute('aria-label',k.name);b.style.borderRadius=k.round?'50%':'16px';
  b.addEventListener('pointerdown',()=>{k.down=1;k.tap=performance.now()+110;k.fire()});for(const t of['pointerup','pointerleave','pointercancel'])b.addEventListener(t,()=>k.down=0);b.addEventListener('click',e=>{if(!e.detail){k.tap=performance.now()+140;k.fire()}});over.append(b);k.el=b}
const grip=document.createElement('button');grip.setAttribute('aria-label','Joystick. Drag it to steer, or use the arrow keys.');grip.style.borderRadius='50%';grip.style.touchAction='none';over.append(grip);
{let last=0;const lean=e=>{const p=ground(e.clientX,e.clientY,1.35);if(!p)return;let x=(p.x-SX)/1.25,y=(p.y-SY)/1.25;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.ax=x;stick.ay=y;
  if(l<.34)return;const flat=Math.abs(x),tall=Math.abs(y),was=last===2||last===4;if(last&&Math.abs(flat-tall)<.14)return;const k=flat>tall?(x>0?2:4):(y>0?1:3);if(k!==last){last=k;press(k)}};
 grip.addEventListener('pointerdown',e=>{try{grip.setPointerCapture(e.pointerId)}catch(x){}stick.hold=true;last=0;lean(e)});grip.addEventListener('pointermove',e=>{if(stick.hold)lean(e)});
 for(const t of['pointerup','pointercancel','lostpointercapture'])grip.addEventListener(t,()=>{stick.hold=false;stick.ax=stick.ay=0})}
const targets=[...keys,{el:grip,x:SX,y:SY,rx:1.75,ry:1.8,top:.62,g:{position:V(SX,SY,.1)}}];
for(const b of blocks){const e=document.createElement('button');e.className='tag';e.textContent=BLOCK[b.k][0];e.style.setProperty('--c',BLOCK[b.k][1]);e.onclick=()=>pickBlock(b);over.append(e);b.el=e}
const byWidth=[...blocks].sort((a,b)=>b.w*b.h-a.w*a.h),scr=p=>{p.project(cam);return[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight,p.z]};
const place=()=>{const a=area();
  for(const k of targets){const s=k.el.style;if(mode!=='play'){s.visibility='hidden';continue}const c=V(k.x,k.y,k.g.position.z+k.top),f=a.f/cam.position.distanceTo(c),q=scr(c),w=Math.max(k.rx*f,23),h=Math.max(k.ry*f*(k.round?1:.9),22),v=k.rx*f>11&&q[1]<a.h+h&&q[2]<1&&C.ph>.35;s.visibility=v?'visible':'hidden';if(v){s.width=2*w+'px';s.height=2*h+'px';s.transform=`translate(${q[0]-w}px,${q[1]-h}px)`}}
  const u=pxu(),show=mode==='chip'&&!sel&&u>2.2&&u<24&&!fly,put=[];
  for(const b of byWidth){const s=b.el.style;let v=show&&(!selB||selB===b);if(v){const q=scr(world(b.x-.8,b.y+.7,.9)),w=b.ew,h=b.eh,x=clamp(q[0],6,a.w-w-6),y=q[1]-h;v=q[0]>-w*.6&&q[0]<a.w-10&&y>-4&&y<a.h-h&&!put.some(o=>x<o[0]+o[2]+3&&x+w+3>o[0]&&y<o[1]+o[3]+1&&y+h+1>o[1]);if(v){put.push([x,y,w,h]);s.transform=`translate(${x}px,${y}px)`}}s.visibility=v?'visible':'hidden'}};
// ---- every frame
let lastSnap=null,stepNo=0,stepAt=0,smokeAt=0,slowT=0,slowN=0;const M4=new T.Matrix4();
const near=()=>{const u=pxu()>11,k=u?[C.x,C.y,C.z,C.d,C.th,C.ph,innerWidth,innerHeight,inB].map(v=>v.toFixed(4)).join():'far';for(const g of far)g.m.visible=!u;for(const g of close)g.m.visible=u;if(k===viewKey||!u){viewKey=k;return}viewKey=k;
  M4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(die.matrixWorld);const e=M4.elements,vis=c=>{const w=e[3]*c.x+e[7]*c.y+e[15]+.4*e[11];return w>0&&Math.abs(e[0]*c.x+e[4]*c.y+e[8]*.4+e[12])<w*1.12&&Math.abs(e[1]*c.x+e[5]*c.y+e[9]*.4+e[13])<w*1.12};close[0].fill(nand.filter(vis));close[1].fill(flop.filter(vis))};
const draw=(now,dt)=>{
  U.uT.value=now/1000%3600;const s=snap,fresh=s&&s!==lastSnap;
  // panel insets, eased so the scene slides with it
  const e=still||first?1:Math.min(1,dt*9);inB+=(tb-inB)*e;inR+=(tr-inR)*e;
  if(s){
    const slow=!!s.p;if(slow&&s.step!==stepNo){stepNo=s.step;stepAt=now}
    const dur=paused||HZ[hzI]<1?1950:150,P=slow?(now-stepAt)/dur*(N.maxLevel+30):999;U.uP.value=P;flights.visible=slow&&P<N.maxLevel+32&&pxu()>2;
    if(slow){if(fresh)for(let i=0;i<N.nid;i++){st[2*i]=s.p[i]*255;st[2*i+1]=s.n[i]*255;soft[i]=s.n[i]*255}}
    else for(let i=0;i<N.nid;i++){soft[i]+=(s.n[i]*255-soft[i])*(still?.06:.2);st[2*i]=st[2*i+1]=soft[i]}
    if(fresh||!slow)stT.needsUpdate=true;
    glA.fill(0);for(const c of cells){const o=(slow?(P>=c.lv?st[2*c.net+1]:st[2*c.net]):soft[c.net])/255;if(o>.02){glA[c.g]+=c.rgb[0]*o;glA[c.g+1]+=c.rgb[1]*o;glA[c.g+2]+=c.rgb[2]*o}}
    for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)for(let k=0;k<3;k++){let v=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)v+=glA[(clamp(y+j,0,GH-1)*GW+clamp(x+i,0,GW-1))*3+k];glD[(y*GW+x)*4+k]=Math.min(255,v*13)}glT.needsUpdate=true;
    let R0=0,G0=0,B0=0;const q=Math.min(1,dt*22);for(let i=0;i<4096;i++){const c=s.fb[i],o=4*i;fbD[o]=RGB[3*c];fbD[o+1]=RGB[3*c+1];fbD[o+2]=RGB[3*c+2];hgt[i]+=(LUM[c]-hgt[i])*q;fbD[o+3]=hgt[i];if(!(i%5)){R0+=fbD[o];G0+=fbD[o+1];B0+=fbD[o+2]}}fbT.needsUpdate=true;
    const m=Math.max(R0,G0,B0,1),b=(R0+G0+B0)/(819*765);shine.color.setRGB(mix(shine.color.r,R0/m,.1),mix(shine.color.g,G0/m,.1),mix(shine.color.b,B0/m,.1));shine.intensity=mix(shine.intensity,(night?5:1.8)*Math.min(1,b*3.2),.12);
    if(s.pc!==ledPc){ledPc=s.pc;for(let i=0;i<12;i++)led.setColorAt(i,LC[s.pc>>i&1]);led.instanceColor.needsUpdate=true}
    seven(s.score);lastSnap=s}
  moveKeys(now,dt,s);
  if(first&&(tb||tr)){first=false;const g=goal||views.play;C=still?g():views.gate(nand[nand.length*.72|0])();go(g,3.6)}
  if(goal){const g=goal();if(fly){fly.t+=dt/fly.dur;const u=Math.min(1,fly.t),k=u<.5?4*u**3:1-(-2*u+2)**3/2,a=fly.a,d=a.d*(g.d/a.d)**k,m=Math.abs(a.d-g.d)<.01*g.d?k:(a.d-d)/(a.d-g.d);C={x:mix(a.x,g.x,m),y:mix(a.y,g.y,m),z:mix(a.z,g.z,m),d,th:a.th+turn(a.th,g.th)*k,ph:mix(a.ph,g.ph,k)};if(u===1)fly=null}else C=g}
  par+=((still?0:parT*(mode==='play'?1:.4))-par)*Math.min(1,dt*4);const sx=C.x,sz=C.z;if(shake>.01){const k=shake*C.d*.0035;C.x+=rnd(-k,k);C.z+=rnd(-k,k);shake*=Math.exp(-dt*7)}aim();C.x=sx;C.z=sz;
  traces.visible=pxu()>2.4;near();if(ring.visible){const k=1+.05*Math.sin(now*.006);ring.scale.set(k,k,1)}
  if(fried.size&&!still&&now-smokeAt>150){smokeAt=now;const f=[...fried.keys()],c=byId[f[Math.random()*f.length|0]],k=C.d*.05;emit(world(c.x,c.y,.7),[rnd(-.1,.1)*k,rnd(-.1,.1)*k,rnd(.5,.9)*k],rnd(1.4,2.6),k*rnd(.3,.55),0,Math.random())}
  R.render(S,cam);place();
  slowT+=dt;if(++slowN===90){if(slowT/90>.027&&dpr>1.1){dpr=Math.max(1,dpr-.35);R.setPixelRatio(dpr)}slowT=slowN=0}};
const LC=[new T.Color('#3a1233'),new T.Color('#ff8a3a')];
const measure=()=>{const r=$('ui').getBoundingClientRect(),s=onSide(r);tb=s?0:innerHeight-r.top;tr=s?r.width:0;for(const b of blocks){b.ew=b.el.offsetWidth;b.eh=b.el.offsetHeight}};const panelWatch=new ResizeObserver(measure);panelWatch.observe($('ui'));
const size=()=>{R.setSize(innerWidth,innerHeight,false);viewKey='';measure()};document.body.classList.add('three');size();addEventListener('resize',size);repaint();cv.addEventListener('webglcontextrestored',()=>{theme();repaint()});
return{draw,repaint,boom,select,go,views,moved:()=>!goal,tap(k){if(!stick.hold){stick.kick=performance.now()+190;stick.k=k-1}head[0]=0},mark(){for(const k of keys)if(k.prog)k.el.setAttribute('aria-pressed',k.lit())},skip(){if(fly&&fly.dur>3)fly.t=1}}};

// ================================================================ the 2D version: the same computer with a plain screen and buttons
const build2d=why=>{
  const two=$('two'),cv=$('flat'),g=cv.getContext('2d'),im=g.createImageData(64,64);let shown=null,from=null;
  $('gl').hidden=true;two.hidden=false;document.body.classList.add('flat');$('why').textContent=why;
  $('tabs').querySelector('[data-m=chip]').hidden=true;$('clock').dataset.in='code'; // no chip to look into, but pause and step still help with code
  const key=(id,name,html,fn,to)=>{const b=document.createElement('button');b.id=id;b.setAttribute('aria-label',name);b.innerHTML=html;b.addEventListener('pointerdown',fn);b.addEventListener('click',e=>{if(!e.detail)fn()});to.append(b);return b},keys=[];let lastDir=-1;
  for(const[name,k,dx,dy]of PADS){const b=key('k'+name,name,k?`<svg viewBox="0 0 24 24" style="rotate:${[0,90,180,270][k-1]}deg"><path d="M12 5l9 14H3z"/></svg>`:'Auto',k?()=>press(k):()=>setAuto(!auto),$('keys'));if(k)keys[k-1]=b;b.style.gridArea=`${2-dy}/${2+dx}`}
  key('kFry','Fry a gate','Fry',fryOne,$('pad'));
  cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);from=[e.clientX,e.clientY]});
  cv.addEventListener('pointermove',e=>{if(!from||cur!=='snake')return;const x=e.clientX-from[0],y=e.clientY-from[1];if(Math.max(Math.abs(x),Math.abs(y))>24){press(Math.abs(x)>Math.abs(y)?(x>0?2:4):(y>0?3:1));from=[e.clientX,e.clientY]}});
  for(const t of['pointerup','pointercancel'])cv.addEventListener(t,()=>from=null);
  const fit=()=>{const r=$('ui').getBoundingClientRect(),side=onSide(r),w=side?innerWidth-r.width:innerWidth,h=side?innerHeight:r.top;two.style.width=w+'px';two.style.height=h+'px';
    $('pad').hidden=!side&&mode==='code';$('why').hidden=h<400;const room=h-30-['pad','why'].reduce((s,i)=>s+($(i).hidden?0:$(i).offsetHeight+16),0);cv.style.width=clamp(Math.min(room,w-28),96,560)+'px'};
  const panelWatch=new ResizeObserver(fit);panelWatch.observe($('ui'));addEventListener('resize',fit);
  return{draw(){const lit=auto&&isSnake;if(shown!==lit){shown=lit;$('kAuto').setAttribute('aria-pressed',lit)}
    if(snap.dir!==lastDir){const b=keys[snap.dir];if(lit&&lastDir>=0&&b){b.classList.add('dn');setTimeout(()=>b.classList.remove('dn'),170)}lastDir=snap.dir}
    for(let i=0;i<4096;i++){const c=snap.fb[i];im.data.set([RGB[3*c],RGB[3*c+1],RGB[3*c+2],255],4*i)}g.putImageData(im,0,0)}}};

// ================================================================ controls
const NAMES={snake:'Snake',mandelbrot:'Fractal',fire:'Fire',life:'Life',custom:'Your program'};
const marks=()=>{for(const b of $('progs').children)b.setAttribute('aria-pressed',b.dataset.p===base);for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.m===mode);V3?.mark();
  face($('pp'),paused?'run':'halt',paused?'Run':'Pause');$('pp').setAttribute('aria-pressed',paused);$('st').hidden=!paused;$('hzOut').textContent=['Slow motion','6 a second','2,000 a second','Full speed'][hzI];
  $('gate').hidden=!sel;$('break').hidden=!!sel;$('rep').disabled=!fried.size;if(sel){const v=fried.get(sel.id);$('fix').disabled=v===undefined;$('on').setAttribute('aria-pressed',v===1);$('off').setAttribute('aria-pressed',v===0)}};
function setMode(m,stay){mode=m;$('ui').dataset.mode=m;if(m!=='chip'||!stay){sel=selB=null;V3?.select(null)}if(!stay)V3?.go(V3.views[m]);marks();tell()}
function pick(c){sel=c;selB=null;V3?.select(c);if(c)V3?.go(V3.views.gate(c));marks();tell()}
function pickBlock(b){sel=null;selB=b;V3?.select(null);V3?.go(V3.views.block(b));marks();tell()}
function press(k){if(isSnake&&auto){auto=false;tell()}link({t:'key',k});V3?.tap(k);blip();buzz(9)}
function setAuto(v){auto=v;link({t:'auto',on:v});tell()}
function fryOne(){link({t:'fryRandom'});buzz([18,40,55])}
function setPaused(v){paused=v;link({t:'pause',on:v});marks();tell()}
function setHz(i){hzI=i;$('hz').value=i;link({t:'hz',hz:HZ[i]});marks();tell()}
function buzz(p){if(!still&&navigator.userActivation?.hasBeenActive)try{navigator.vibrate?.(p)}catch(e){}}
$('progs').innerHTML=Object.keys(N.programs).map(k=>`<button data-p="${k}">${ico(k)}${NAMES[k]}</button>`).join('');
const load=(name,src)=>{if(paused)setPaused(false);source=src;if($('src').value!==src)$('src').value=src;link({t:'load',name,src})};
// switching programs keeps what you typed in each one
const drafts={},works=t=>{try{N.assemble(t);return true}catch(e){return false}};
$('progs').onclick=e=>{const k=e.target.closest('button')?.dataset.p;if(k)pickProgram(k)};
function pickProgram(k){const v=$('src').value;if(v===N.programs[base])delete drafts[base];else drafts[base]=v;
  base=k;const d=drafts[k];load(d&&works(d)?'custom':k,d&&works(d)?d:N.programs[k]);if(d)$('src').value=d;marks()}
$('tabs').onclick=e=>{const m=e.target.closest('button')?.dataset.m;if(m)setMode(m)};
$('rst').onclick=()=>link({t:'reset'});$('fry').onclick=fryOne;$('rep').onclick=()=>link({t:'repair'});
$('hz').oninput=e=>setHz(+e.target.value);
$('pp').onclick=()=>setPaused(!paused);$('st').onclick=()=>link({t:'step'});
$('on').onclick=()=>link({t:'fry',id:sel.id,v:1});$('off').onclick=()=>link({t:'fry',id:sel.id,v:0});$('fix').onclick=()=>link({t:'fry',id:sel.id,v:null});
$('asm').onclick=()=>{const v=$('src').value,k=Object.keys(N.programs).find(k=>N.programs[k]===v);load(k||'custom',v)};
$('undo').onclick=()=>{delete drafts[base];load(base,N.programs[base])};
$('how').onclick=()=>{const o=$('ref').hidden;$('ref').hidden=!o;$('how').setAttribute('aria-expanded',o)};
$('ref').innerHTML=[['li r1, 5','Put a number in a register, r1 to r7'],['add r1, r2, r3','Also sub, mul, and, or, xor. The last one can be a number'],['shl r1, r2, 4','Shift left. shr goes right, sar goes right and keeps the sign'],['ld r1, [r2+8]','Read memory'],['st r1, [r2+8]','Write memory'],['beq r1, r2, name','Jump if equal. bne if different, blt if less'],['jmp name','Jump. call and ret for routines, which use r7'],['name:','A place to jump to'],['.data 0x300 1 2','Fill memory before the start'],['0x8000','First of 4,096 pixels, RGB565, 64 to a row'],['0xFFF0','Key: 1 up, 2 right, 3 down, 4 left'],['0xFFF1','A fresh random number'],['0xFFF2','Timer, 60 ticks a second'],['0xFFF3','Speaker pitch in hertz'],['a | b','Two instructions on one line. ; starts a comment']].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||/TEXTAREA|INPUT/.test(e.target.tagName))return;const k={arrowup:1,arrowright:2,arrowdown:3,arrowleft:4,w:1,d:2,s:3,a:4}[e.key.toLowerCase()];if(k){e.preventDefault();if(!e.repeat)press(k)}else if(e.key==='Escape')setMode('play')});
// every button stays down long enough to see, even on the quickest tap
addEventListener('pointerdown',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;const t=performance.now(),up=()=>{setTimeout(()=>b.classList.remove('dn'),Math.max(0,110-(performance.now()-t)));for(const n of['pointerup','pointercancel'])removeEventListener(n,up,true)};
  b.classList.add('dn');for(const n of['pointerup','pointercancel'])addEventListener(n,up,true);if(!b.closest('#over,#keys')&&b.id!=='kFry'){buzz(7);blip()}},true);
document.addEventListener('touchstart',()=>{},{passive:true}); // iPhones only show a pressed button when someone listens for touches
addEventListener('pointerdown',()=>V3?.skip(),{capture:true});
// ---- sound
let ac=null,osc,vol;const sound=()=>ac&&$('snd').getAttribute('aria-pressed')==='true';
$('snd').onclick=()=>{const on=$('snd').getAttribute('aria-pressed')!=='true';if(!ac){const A=self.AudioContext||self.webkitAudioContext;if(!A)return;ac=new A();osc=ac.createOscillator();vol=ac.createGain();osc.type='square';vol.gain.value=0;osc.connect(vol).connect(ac.destination);osc.start()}$('snd').setAttribute('aria-pressed',on);on?ac.resume():ac.suspend()};
function blip(){if(!sound())return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='triangle';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(70,t+.05);g.gain.setValueAtTime(.16,t);g.gain.exponentialRampToValueAtTime(.001,t+.07);o.connect(g).connect(ac.destination);o.start();o.stop(t+.08)}
function zap(){if(!sound())return;const n=ac.sampleRate*.45|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3*(Math.random()<.4?1:.25);const s=ac.createBufferSource(),g=ac.createGain();g.gain.value=.3;s.buffer=b;s.connect(g).connect(ac.destination);s.start()}
// ---- the line that says what is going on
const MEM={65520:'the key pressed',65521:'a random number',65522:'the timer',65523:'the speaker'};
const explain=w=>{const op=w>>>26&15,im=w>>>25&1,d='r'+(w>>>22&7),a='r'+(w>>>19&7),b='r'+(w>>>16&7),v=w&65535,B=im?fmt(v>32767?v-65536:v):b,ln='line '+(lines[v]||'?'),px=v>=0x8000&&v<0x9000,m=a==='r0'?MEM[v]||'memory '+v:'memory '+a+(v?' + '+v:''),k=', keep it in '+d;
  switch(op){case 0:return a==='r0'&&im?`Put ${B} in ${d}`:!im&&b==='r0'?`Copy ${a} into ${d}`:`Add ${a} and ${B}${k}`;case 1:return`Take ${B} from ${a}${k}`;case 2:return`${a} AND ${B}${k}`;case 3:return`${a} OR ${B}${k}`;case 4:return`${a} XOR ${B}${k}`;case 5:return`Shift ${a} left ${B}${k}`;case 6:case 7:return`Shift ${a} right ${B}${k}`;case 8:return`Multiply ${a} by ${B}${k}`;case 9:return`Load ${m} into ${d}`;case 10:return px?`Paint a pixel with ${b}`:`Store ${b} in ${m}`;case 11:return`If ${a} equals ${b}, go to ${ln}`;case 12:return`If ${a} is not ${b}, go to ${ln}`;case 13:return`If ${a} is below ${b}, go to ${ln}`;case 14:return d==='r0'?`Go to ${ln}`:`Call the routine at ${ln}`;default:return'Return from the routine'}};
let act=null;$('act').onclick=()=>act&&act();
function tell(){
  const s=snap,slow=paused||hzI<2,now=performance.now();let a='',b='',l='',f=null;const repair=()=>link({t:'repair'}),whole=()=>setMode('chip');
  const full=()=>setHz(3),go=()=>setPaused(false),home=()=>setMode('play');
  if(mode==='chip'){
    if(sel){const c=sel,n=s?s.n:[],i=ins(c).map(x=>n[x]|0),x=fried.get(c.id);a=gateName(c);b=x!==undefined?`Fried. Its output is jammed at ${x}.`:c.id>=N.G?`Remembers one bit. Right now, ${n[c.net]|0}.`:i.length>1?`Inputs ${i.join(' and ')}, so output ${n[c.net]|0}.`:`Input ${i[0]}, so output ${n[c.net]|0}.`;l='Back';f=whole}
    else if(selB){const g=by[selB.k].filter(c=>c.id<N.G).length,q=selB.n-g;a=BLOCK[selB.k][0];b=`${BLOCK[selB.k][2]} ${g?fmt(g)+' gates':''}${g&&q?', ':''}${q?q+' flip-flops':''}.`;l='Back';f=whole}
    else if(slow&&s){a=explain(s.w);b=`Line ${s.line} of the code. ${paused?'Paused.':'Watch the signals run.'}`}
    else{a=s?`${fmt(s.rate)} instructions a second`:'Starting';b='Drag to turn, pinch to dive, tap a gate.'}
    if(!l&&V3?.moved()){l='Back';f=whole}
  }else if(mode==='code'){a=`${NAMES[cur]}, ${count} instructions`;b='Change anything, then run it.'}
  else if(toast&&now<toast.until){a=toast.a;b=toast.b;l='Repair';f=repair}
  else if(fried.size){a=fried.size===1?'One gate is fried':fried.size+' gates are fried';b='It runs on what still works.';l='Repair';f=repair}
  else if(paused){a='Paused';b='The clock is stopped.';l='Run';f=go}
  else if(hzI<2){a=hzI?'Slow clock':'Slow motion';b='Too slow to play.';l='Full speed';f=full}
  else if(isSnake){a=auto?'Autopilot is playing':'You are playing';b=auto?(V3?'Grab the stick to take over.':'Press an arrow to take over.'):V3?'Drag the stick, or swipe the screen.':'Arrows, or swipe the screen.'}
  else{a=NAMES[cur];b={mandelbrot:(V3?'Tall':'Bright')+' points lasted longest.',fire:'Heat climbs, drifts and cools.',life:'Cells live or die by their neighbours.',custom:'Running on your code.'}[cur]}
  if(mode==='play'&&!l&&V3?.moved()){l='Reset view';f=home}
  if($('s1').textContent!==a)$('s1').textContent=a;if($('s2').textContent!==b)$('s2').textContent=b;$('act').hidden=!l;if($('act').textContent!==l)$('act').textContent=l;act=f;
  const hot=slow&&s&&mode==='chip'?new Set([...USES[s.w>>>26&15],'decode','pc','read',...((s.w>>>26&15)<10?['result','write']:[])]):null;for(const q of blocks)q.el?.classList.toggle('hot',!!hot?.has(q.k));
  const bar=$('bar').style;if(slow&&s&&s.line&&$('src').value===source){bar.display='block';bar.transform=`translateY(${(s.line-1)*24-$('src').scrollTop}px)`}else bar.display='none'}
// ---- run
let last=0,fr=0,V2=null,tone=0,toneAt=0;document.addEventListener('visibilitychange',()=>{if(ac)document.hidden||$('snd').getAttribute('aria-pressed')!=='true'?ac.suspend():ac.resume()});
const tick=now=>{requestAnimationFrame(tick);const dt=clamp((now-last)/1000,.001,.1);last=now;fr++;
  if(eng)eng.run(performance.now(),7);link({t:'frame'});
  if(V3)V3.draw(now,dt);else if(snap)V2.draw();
  if(ac&&snap){const f=snap.snd;if(f!==tone){tone=f;toneAt=now}vol.gain.setTargetAtTime(f&&now-toneAt<3000?.05:0,ac.currentTime,.008);if(f)osc.frequency.setTargetAtTime(Math.min(f,4000),ac.currentTime,.002)}
  if(fr%7===0)tell()};
const start=async d=>{
  if(d?.src){source=d.src;cur=d.cur in N.programs?d.cur:'custom'}if(cur in N.programs)base=cur;$('src').value=source;
  connect();
  try{await Promise.race([document.fonts.load('700 60px Dosis'),new Promise(r=>setTimeout(r,1400))])}catch(e){}
  try{if(!T)throw new Error('three.js did not load');V3=build3d()}catch(e){console.error(e);V3=null;V2=build2d(!T?'Flat version: the 3D did not load. Try reloading.':document.createElement('canvas').getContext('webgl2')?'Flat version: the 3D board did not start.':'Flat version: your browser has no WebGL 2.')}
  setMode(V2&&d?.mode==='chip'?'play':d?.mode||'play',true);if(d?.mode)V3?.go(V3.views[mode]);requestAnimationFrame(tick)};
const hot=self.claude?.hot;hot?.snapshot?.(()=>({cur,src:$('src').value,mode}));hot?.ready?hot.ready(start):start(hot?.data);
}
