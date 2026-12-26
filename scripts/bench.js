import { Foe } from '../src/sim/foes.js'; import { roll } from '../src/sim/arms.js'; import { dice } from '../src/rng.js'; window.FoeC=Foe; window.roll=roll; window.dice=dice;
import { Game } from '../src/game.js'; import { Bot } from '../src/sim/bot.js'; import { save } from '../src/save.js'; import * as THREE from 'three';
const Q = new URLSearchParams(location.search), c = document.getElementById('c'); c.style.cssText='position:fixed;inset:0;width:100%;height:100%';
const G = window.G = new Game(c, Q.get('q') || 'high'); G.view.size(innerWidth, innerHeight, 1); window.save = save; window.THREE = THREE; window.Bot = Bot;
G.load('/data/', (k, t) => console.log('load', k, t), Q.get('land') || 'crown').then(() => { G.view.size(innerWidth, innerHeight, 1); G.I = { mx: 0, mz: 0, yaw: 0, pitch: 0 };
 G.go = (s, I = {}, n = 60) => { const J = Object.assign(G.I, I); let first = true; for (let t = 0; t < s; t += 1 / n) { const y = J.yaw; const said = G.step(1 / n, { ...J }); G.view.update(1 / n, G.w, [0, 0]); for (const k of ['fireHit', 'jump', 'dash', 'field', 'rewind', 'ult', 'reload', 'swap']) J[k] = false; } G.view.paint(); };
 G.auto = (s, skill = 0.8, until) => { G.b ??= new Bot(G.w, skill); let last = [0, 0]; for (let t = 0; t < s; t += 1 / 30) { const i = G.b.input(1 / 30); const said = G.step(1 / 30, i); G.view.update(1 / 30, G.w, [i.yaw - last[0], i.pitch - last[1]]); last = [i.yaw, i.pitch]; if (until && until(said, G.w)) { G.hit = t; break; } } G.view.paint(); return [G.w.score.time.toFixed(1), G.w.state, G.w.place, G.w.wave]; };
G.put=(kind,d,side=0,o={})=>{const p=G.w.p,c=Math.cos(p.yaw),s=Math.sin(p.yaw);const F=window.FoeC;const x=p.x-s*d+c*side,z=p.z-c*d-s*side;const f=new F(G.w,kind,x,G.land.floor(x,z),z,{});f.form=0;f.wait=99;f.yaw=Math.atan2(p.x-x,p.z-z);Object.assign(f,o);f.set();G.w.foes.push(f);return f;};
G.gun=(base,r=2,k='a')=>{G.w.worn[k]=window.roll(window.dice(5),{power:12,base,rar:base==='echo'?undefined:r});G.w.dress();G.w.p.ammo[k]=G.w.p.guns[k].mag;};
G.at=(x,z,yaw)=>{const p=G.w.p;p.x=x;p.z=z;p.y=G.land.floor(x,z);G.I.yaw=yaw;p.yaw=yaw;};
 window.ready = 1; });
// Pictures of finds: G.tiles([items]) puts them on the page; G.big(item) stands one in the gear page's place.
import { Shelf } from '../src/gfx/shelf.js';
G.shelf = async () => (G.sh ??= await Shelf.load('/data/', G.view));
G.tiles = async (L) => { const s = await G.shelf(), d = document.getElementById('app'); d.style.cssText = 'position:fixed;inset:0;background:#0d171c;display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start'; d.innerHTML = L.map((i) => `<img src="${s.thumb(i)}" style="width:226px;background:#1a272d">`).join(''); };
G.big = async (it) => { const s = await G.shelf(); document.getElementById('app').style.display = 'none'; s.show(it, { left: innerWidth * 0.3, top: 20, width: innerWidth * 0.66, height: innerHeight * 0.9 }); s.come = 1; s.draw(0.1, '#bd82ff'); };
