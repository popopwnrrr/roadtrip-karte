{
const D=window.DATA,$=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R=Math.PI/180,km=(a,b)=>{const q=Math.sin((a[0]-b[0])*R/2)**2+Math.cos(a[0]*R)*Math.cos(b[0]*R)*Math.sin((a[1]-b[1])*R/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(q)))};
const say=k=>k<1?Math.round(k*10)*100+' m':(k<20?k.toFixed(1).replace('.',','):Math.round(k).toLocaleString('de-DE'))+' km';
const go=p=>'https://www.google.com/maps/dir/?api=1&destination='+p.lat+','+p.lon,look=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q);

// Grundkarte aus eigenen Daten, funktioniert ohne Netz
const map=L.map('map',{zoomControl:true,minZoom:4,maxZoom:18,zoomSnap:.5,preferCanvas:true});
map.attributionControl.setPrefix('');
for(const[n,z]of[['base',150],['towns',420],['way',430],['spots',440]]){map.createPane(n);map.getPane(n).style.zIndex=z}
const base=L.canvas({pane:'base',padding:.3}),way=L.canvas({pane:'way',padding:.3});
L.polygon(D.states,{renderer:base,color:'#c9cdb4',weight:1,fillColor:'#fdfbef',fillOpacity:1,interactive:false}).addTo(map);
L.polygon(D.lakes.map(l=>[l]),{renderer:base,stroke:false,fillColor:'#9fd3dd',fillOpacity:1,interactive:false}).addTo(map);
const RC=['#c98f6b','#d6b06f','#b9b59f','#d5d2c0'],minor=L.layerGroup();
for(const c of[3,2,1,0])L.polyline(D.roads.filter(r=>r[0]===c).map(r=>r[2]),{renderer:base,color:RC[c],weight:[3,2.500,1.500,1][c],interactive:false}).addTo(c>1?minor:map);
const town=L.layerGroup(D.towns.map(t=>L.marker([t[1],t[2]],{pane:'towns',interactive:false,icon:L.divIcon({className:'town',html:esc(t[0]),iconSize:[0,0]})})));
const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'Karte: <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-Mitwirkende</a>'});
map.attributionControl.addAttribution('Straßen ohne Netz: Natural Earth');
function net(){const on=navigator.onLine;$('net').hidden=on;if(on)tiles.addTo(map);else tiles.remove();zoomed()}
function zoomed(){const z=map.getZoom()??5;z>=7?minor.addTo(map):minor.remove();!navigator.onLine&&z>=6?town.addTo(map):town.remove()}
map.on('zoomend',zoomed);addEventListener('online',net);addEventListener('offline',net);

// Route mit Kilometern ab Start
const line=D.legs.flat(),cum=[0];for(let i=1;i<line.length;i++)cum.push(cum[i-1]+km(line[i-1],line[i]));
let n=0;const at=[0];for(const l of D.legs){n+=l.length;at.push(cum[n-1])}
L.polyline(line,{renderer:way,color:'#fff',weight:8,opacity:.8,interactive:false}).addTo(map);
L.polyline(line,{renderer:way,color:'#f26a1b',weight:4.500,interactive:false}).addTo(map);
const pop=(b,t,p,q)=>'<b>'+esc(b)+'</b><br>'+esc(t)+'<br><a href="'+(q?look(q):go(p))+'" target="_blank" rel="noopener">In Google Maps öffnen</a>';
const tag=s=>'Tag '+s.d.join(' und ').replace(/^(\d+) und (.*) und (\d+)$/,'$1 bis $3');
const sm=D.sights.map(s=>L.circleMarker([s.lat,s.lon],{pane:'spots',radius:7,color:'#c2410c',weight:2.500,fillColor:'#fff',fillOpacity:1,bubblingMouseEvents:false}).bindPopup(pop(s.n,s.t,s,s.q)).addTo(map));
const pm=D.stops.map((s,i)=>L.marker([s.lat,s.lon],{title:s.n,icon:L.divIcon({className:'pin',html:String(i+1),iconSize:[28,28]})}).bindPopup(pop(s.n,tag(s),s)).addTo(map));
const all=L.latLngBounds(line),fit=()=>map.fitBounds(all,{padding:[24,24]});fit();net();
$('all').onclick=()=>{follow=false;fit()};

function open(v){$('more').hidden=!v;$('grip').setAttribute('aria-expanded',v);setTimeout(()=>map.invalidateSize(),0)}
$('grip').onclick=()=>open($('more').hidden);
$('stops').innerHTML=D.stops.map((s,i)=>'<li><button data-stop="'+i+'"><span class="n">'+(i+1)+'</span><span><b>'+esc(s.n)+'</b><br><span class="m">'+tag(s)+(i?', '+Math.round((at[i]-at[i-1])/5)*5+' km ab '+esc(D.stops[i-1].n):'')+'</span></span></button></li>').join('');
let pos=null,watch=null,follow=false,dot=null,ring=null;
function near(){const l=D.sights.map((s,i)=>({s,i,k:pos?km(pos,[s.lat,s.lon]):i}));if(pos)l.sort((a,b)=>a.k-b.k);
 $('nearh').textContent=pos?'Sehenswürdigkeiten in eurer Nähe':'Sehenswürdigkeiten entlang der Route';
 $('near').innerHTML=l.slice(0,8).map(({s,i,k})=>'<li><b>'+esc(s.n)+'</b> <span class="m">'+(pos?say(k)+' Luftlinie':'bei '+esc(s.s))+'</span><p>'+esc(s.t)+'</p><div class="r"><button data-sight="'+i+'">Auf der Karte</button><a href="'+look(s.q)+'" target="_blank" rel="noopener">Google Maps</a></div></li>').join('')}
$('more').onclick=e=>{const b=e.target.closest('[data-sight],[data-stop]');if(!b)return;follow=false;press();open(false);const s=b.dataset.sight,m=s!==undefined?sm[+s]:pm[+b.dataset.stop];
 setTimeout(()=>{map.setView(m.getLatLng(),12);m.openPopup()},30)};

// nächster Punkt auf der Route
function onRoute(p){let best=[1e9,0];const c=Math.cos(p[0]*R);
 for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],ax=(a[1]-p[1])*c,ay=a[0]-p[0],dx=(b[1]-a[1])*c,dy=b[0]-a[0],L2=dx*dx+dy*dy,t=L2?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L2)):0,d=Math.hypot(ax+t*dx,ay+t*dy)*111.2;
  if(d<best[0])best=[d,cum[i-1]+t*(cum[i]-cum[i-1])]}return best}
const head=(a,b)=>{$('head').innerHTML='<b>'+esc(a)+'</b><span>'+esc(b)+'</span>'};
const press=()=>$('me').setAttribute('aria-pressed',follow);
function show(g){pos=[g.coords.latitude,g.coords.longitude];const acc=g.coords.accuracy;
 if(!dot){ring=L.circle(pos,{radius:acc,color:'#1a73e8',weight:1,fillOpacity:.12,interactive:false}).addTo(map);dot=L.circleMarker(pos,{pane:'spots',radius:9,color:'#fff',weight:3,fillColor:'#1a73e8',fillOpacity:1,interactive:false}).addTo(map)}
 dot.setLatLng(pos).bringToFront();ring.setLatLng(pos).setRadius(acc);
 if(follow)map.setView(pos,Math.max(map.getZoom(),11));
 const[d,k]=onRoute(pos),hier=D.stops.findIndex(s=>km(pos,[s.lat,s.lon])<4);
 if(d>40)head('Noch '+say(d)+' bis zur Route','Der Standort funktioniert.');
 else if(hier>=0){const s=D.stops[hier],x=D.stops[hier+1];head('Ihr seid in '+s.n,x?'Nächste Station: '+x.n+', '+say(at[hier+1]-at[hier]):'Letzte Station der Route')}
 else if(d>5){const s=D.stops.reduce((a,b)=>km(pos,[b.lat,b.lon])<km(pos,[a.lat,a.lon])?b:a);head(say(km(pos,[s.lat,s.lon]))+' bis '+s.n,'Luftlinie. Ihr seid '+say(d)+' abseits der Route.')}
 else{let i=at.findIndex(a=>a>k+.5);if(i<0)i=at.length-1;head('Noch '+say(at[i]-k)+' bis '+D.stops[i].n,'Auf der Route, Station '+(i+1)+' von '+D.stops.length)}
 near()}
function fail(e){if(e.code===1){follow=false;press();navigator.geolocation.clearWatch(watch);watch=null;head('Standort ist nicht erlaubt','Erlaubt ihn in den Handy-Einstellungen für den Browser.')}
 else if(!pos)head('Noch kein GPS-Signal','Unter freiem Himmel kann es einige Minuten dauern.')}
$('me').onclick=()=>{if(!navigator.geolocation)return head('Kein GPS verfügbar','Dieser Browser gibt keinen Standort frei.');follow=!follow;press();
 if(follow&&pos)map.setView(pos,Math.max(map.getZoom(),11));
 if(watch===null){head('Standort wird gesucht …','Bitte die Freigabe erlauben.');watch=navigator.geolocation.watchPosition(show,fail,{enableHighAccuracy:true,maximumAge:10000,timeout:60000})}};
map.on('dragstart',()=>{follow=false;press()});
near();

// Speichern für unterwegs
const off=t=>$('off').textContent=t;
if('serviceWorker'in navigator&&isSecureContext){navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>off('Gespeichert. Die Karte öffnet sich auf diesem Gerät auch ohne Empfang.')).catch(()=>off('Das Speichern hat nicht geklappt. Bitte mit Netz neu laden.'));navigator.storage?.persist?.().catch(()=>{})}
else off('Dieser Browser kann die Karte nicht für unterwegs speichern.');
}
