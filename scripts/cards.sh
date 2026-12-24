# Takes the pictures for the "Where to?" page from the game itself: bash scripts/cards.sh  (then webp files land in public/art)
set -- "m1|tide|3.4,101.4,0.42,-0.02,0.2,58|add('splinter',-2.6,95.5,0.6)" "m2|tide|62,-4,-0.95,0.10,0,64|add('prism',69.5,-10.5,-2.3)" "m3|crown|4,-218,0.5,0.14,-0.5,60|add('glazier',-0.6,-226,0.6)" "crown|crown|0,20,0,0.0,0,62|" "m4|tide|4,-52,0.12,0.12,0,62|add('manifold',1.6,-60.5,0.2,{big:2.9,tint:2})" "tide|tide|10,62,0.12,-0.02,2,64|" "station|station|-2.2,1.4,-0.44,-0.06,0,52|"
S="const m=window.bm; document.querySelectorAll('#app > *').forEach((e)=>{if(e.id!=='c')e.style.display='none'}); return 1"
for a in "$@"; do IFS='|' read -r n map cam extra <<< "$a"; IFS=',' read -r x z y p e f <<< "$cam"; S="$S;;const g=bm.game; await g.travel('$map'); g.fresh({quiet:true,seed:5,twist:null,first:{}}); const w=g.w,q=w.p; q.x=$x;q.z=$z;q.y=g.land.floor($x,$z)+(${e:-0});q.yaw=$y;q.pitch=$p;g.view.fov=${f:-62};g.view.fade=1; const add=(k,x,z,yaw,o={})=>{const f=new Foe(w,k,x,g.land.floor(x,z),z,o);f.form=0;f.wait=99;f.yaw=yaw;f.idle=false;w.foes.push(f);return f}; $extra; for(let i=0;i<40;i++){for(const f of w.foes){f.age+=0.03;f.set();} g.view.update(0.03,w,[0,0]);} document.querySelectorAll('#app > *').forEach((e)=>{if(e.id!=='c')e.style.display='none'}); g.view.r.info.reset(); g.view.paint(undefined,false); return ['$n',g.view.r.info.render.triangles]"; done
node scripts/shots.mjs ${OUT:-/tmp/cards} "$S" 720 920 keys 2>&1 | tail -9
python3 - "${OUT:-/tmp/cards}" <<'P'
import sys; from PIL import Image
for i, n in enumerate(['m1', 'm2', 'm3', 'crown', 'm4', 'tide', 'station'], 1): Image.open(f'{sys.argv[1]}/{i:02d}.png').convert('RGB').resize((540, 690), Image.LANCZOS).save(f'public/art/{n}.webp', quality=80, method=6)
P
