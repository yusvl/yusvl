"use strict";
const cfg=window.ARCHIVE||{},$=id=>document.getElementById(id);
const el=(tag,cls,text)=>{let n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const personas=cfg.personas||[],prompts=cfg.prompts||[],tracks=(cfg.tracks||[]).filter(t=>t.src);
function txt(id,value){$(id).textContent=value??""}
document.title=cfg.name||"YUSVL.exe";txt("siteName",cfg.name);
(cfg.social||[]).forEach(s=>{if(!/^https?:\/\//i.test(s.url))return;let a=el("a","",s.name+" ↗");a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";$("social").append(a)});
let toastTimer;
function toast(message){txt("toast",message);$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,3200)}
async function copyText(text){if(!text)return;try{if(!navigator.clipboard)throw Error();await navigator.clipboard.writeText(text);toast("프롬프트를 복사했어요.")}catch{let t=el("textarea");t.value=text;t.style.cssText="position:fixed;opacity:0;top:0;left:0";document.body.append(t);t.select();let ok=false;try{ok=document.execCommand("copy")}catch{}t.remove();toast(ok?"프롬프트를 복사했어요.":"복사할 수 없습니다. 직접 선택해 주세요.")}}
// Each view is independently addressable. Switching views never reloads audio.
const pages=["home","personas","prompts","detail"];
function parseRoute(hash){
  const [name,raw,...extra]=hash.replace(/^#/,"").split("/");
  if(!["home","personas","prompts"].includes(name))return {page:"home",index:null};
  if((name==="personas"||name==="prompts")&&raw!==undefined&&/^\d+$/.test(raw)&&!extra.length){
    const index=Number(raw),items=name==="personas"?personas:prompts;
    if(items[index])return {page:name,index};
  }
  return {page:name,index:null};
}
function route(){
  const {page,index}=parseRoute(location.hash),detail=index!==null;
  pages.forEach(id=>$(id).hidden=id!==(detail?"detail":page));
  document.querySelectorAll("[data-page]").forEach(a=>{const active=a.dataset.page===page;a.classList.toggle("active",active);if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
  if(detail)renderDetail(page,index);
  window.scrollTo(0,0);
}
const intro=personas[0]||{name:"유설",scenes:[]};
const scenes=Array.isArray(intro.scenes)?intro.scenes:[];
let sceneIndex=Math.max(0,scenes.findIndex(s=>s.opening===true)), switching=false;
// Every eligible scene receives the same probability. Keep the five most recent appearances.
const recentScenes=scenes.length?[sceneIndex]:[];
function nextSceneIndex(count,history,rng=Math.random){
  if(count<2)return 0;
  // If the editor has fewer than six scenes, use the longest possible exclusion window.
  const blocked=new Set(history.slice(-Math.min(5,count-1)));
  const candidates=Array.from({length:count},(_,i)=>i).filter(i=>!blocked.has(i));
  return candidates[Math.floor(rng()*candidates.length)];
}
function rememberScene(index){recentScenes.push(index);if(recentScenes.length>5)recentScenes.shift()}
function renderScene(){const scene=scenes[sceneIndex]||{};txt("charName",intro.name);txt("speech",scene.dialogue||"…");let im=$("portrait");im.hidden=!scene.image;$("noPortrait").hidden=!!scene.image;im.onload=()=>{im.hidden=false;$("noPortrait").hidden=true};im.onerror=()=>{im.hidden=true;$("noPortrait").hidden=false};if(scene.image){im.alt=intro.name;if(im.getAttribute("src")!==scene.image)im.src=scene.image}else im.removeAttribute("src");}
scenes.forEach(s=>{if(s.image){const i=new Image();i.src=s.image}});renderScene();
function advance(){if(switching||!scenes.length)return;switching=true;const stage=$("character");stage.classList.add("glitch");const im=$("portrait");const next=nextSceneIndex(scenes.length,recentScenes);
  for(const slice of stage.querySelectorAll(".glitch-slice"))slice.style.backgroundImage=im.getAttribute("src")?'url('+JSON.stringify(im.getAttribute("src"))+')':'none';
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(()=>{sceneIndex=next;rememberScene(next);renderScene()},reduced?0:95);
  setTimeout(()=>{stage.classList.remove("glitch");switching=false},reduced?25:280);
}
$("character").addEventListener("click",advance);$("dialogue").addEventListener("click",advance);
function coverOf(p){return p.cover||(p.scenes||[]).find(s=>s.image)?.image||""}
function makeImage(path,alt,cls){const wrap=el("div",cls),empty=el("span","image-empty","이미지 미등록");wrap.append(empty);if(path){const img=el("img");img.alt=alt;img.onload=()=>empty.hidden=true;img.onerror=()=>{img.remove();empty.hidden=false};img.src=path;wrap.append(img)}return wrap}
function galleryCard({title,tag,image,href}){const a=el("a","gallery-card");a.href=href;const pic=makeImage(image,title,"gallery-cover");const info=el("div","gallery-meta");info.append(el("small","eyebrow",tag),el("strong","",title),el("span","gallery-arrow","↗"));a.append(pic,info);return a}
personas.forEach((p,i)=>$("personaList").append(galleryCard({title:p.name,tag:p.tag||"PERSONA",image:coverOf(p),href:"#personas/"+i})));
if(!personas.length)$("personaList").append(el("p","empty","페르소나가 없습니다."));
let detailValue="";
function renderDetail(page,index){const isPersona=page==="personas",item=(isPersona?personas:prompts)[index];if(!item)return;
  const title=isPersona?item.name:item.title,image=isPersona?coverOf(item):item.image;
  $("detailBack").href="#"+page;txt("detailTitle",title);txt("detailTag",isPersona?item.tag:item.category);$("detailTag").hidden=!(isPersona?item.tag:item.category);
  txt("detailDescription",item.description||"");$("detailDescription").hidden=!item.description;
  $("detailImage").replaceChildren(makeImage(image,title,"detail-cover"));
  detailValue=item.prompt||"";txt("detailText",detailValue||"아직 등록된 프롬프트가 없습니다.");$("detailCopy").disabled=!detailValue;$("detailPrompt").open=false;
}
$("detailCopy").addEventListener("click",()=>copyText(detailValue));
let category="ALL";const cats=["ALL",...new Set(prompts.map(p=>p.category||"OTHER").filter(c=>c!=="ALL"))];
function renderFilters(){$("filters").replaceChildren();for(const c of cats){let b=el("button",c===category?"active":"",c);b.setAttribute("aria-pressed",String(c===category));b.onclick=()=>{category=c;renderFilters();renderPrompts()};$("filters").append(b)}}
function renderPrompts(){const list=$("promptList"),q=$("search").value.trim().toLowerCase();list.replaceChildren();prompts.forEach((p,i)=>{if((category==="ALL"||(p.category||"OTHER")===category)&&[p.title,p.category,p.prompt].join(" ").toLowerCase().includes(q))list.append(galleryCard({title:p.title,tag:p.category||"OTHER",image:p.image,href:"#prompts/"+i}))});if(!list.children.length)list.append(el("p","empty","등록된 프롬프트가 없습니다."))}
$("search").oninput=renderPrompts;renderFilters();renderPrompts();
window.addEventListener("hashchange",route);route();
const audio=$("audio"),play=$("play"),seek=$("seek"),volume=$("volume");let current=0,loadToken=0,autoPending=false;
volume.value=Number.isFinite(cfg.volume)?Math.max(0,Math.min(1,cfg.volume)):.45;audio.volume=Number(volume.value);
volume.addEventListener("input",()=>audio.volume=Number(volume.value));
function status(s){txt("musicStatus",s)}
function showList(open){$("playlist").hidden=!open;["trackMenu","playlistToggle"].forEach(id=>$(id).setAttribute("aria-expanded",String(open)))}
["trackMenu","playlistToggle"].forEach(id=>$(id).addEventListener("click",()=>showList($("playlist").hidden)));$("closePlaylist").addEventListener("click",()=>showList(false));
document.addEventListener("keydown",e=>{if(e.key==="Escape")showList(false)});
function format(t){return Number.isFinite(t)?Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0"):"0:00"}
function sync(){let playing=!audio.paused&&!audio.ended;play.textContent=playing?"Ⅱ":"▶";play.title=playing?"일시정지":"재생";play.setAttribute("aria-label",play.title);document.querySelector(".music").classList.toggle("playing",playing);txt("elapsed",format(audio.currentTime));txt("duration",format(audio.duration));seek.value=Number.isFinite(audio.duration)&&audio.duration>0?audio.currentTime/audio.duration*100:0;seek.disabled=!Number.isFinite(audio.duration)}
function listTracks(){$("trackList").replaceChildren();tracks.forEach((t,i)=>{let b=el("button","track-row"+(i===current?" active": ""));b.type="button";b.append(el("strong","",String(i+1).padStart(2,"0")+"  "+t.title),el("small","",t.artist||""));b.setAttribute("aria-current",i===current?"true":"false");b.addEventListener("click",()=>load(i,true));$("trackList").append(b)})}
async function start(isAuto=false,token=loadToken){try{await audio.play();if(token===loadToken){autoPending=false;status("")}}catch(e){if(token!==loadToken)return;sync();if(e.name==="NotAllowedError"){status("브라우저에서 자동재생을 차단했습니다. 화면을 누르면 재생됩니다.");if(isAuto)toast("화면을 눌러 음악을 시작하세요.")}else if(e.name!=="AbortError"){status("음악을 재생할 수 없습니다. 파일 경로와 형식을 확인하세요.");toast("음악 파일을 확인해 주세요.")}}}
function load(index,shouldPlay=false,isAuto=false){if(!tracks.length)return;autoPending=isAuto&&shouldPlay;loadToken++;current=(index+tracks.length)%tracks.length;audio.pause();audio.src=tracks[current].src;txt("trackTitle",tracks[current].title);txt("artist",tracks[current].artist||"PLAYLIST");status("");listTracks();sync();if(shouldPlay)start(isAuto,loadToken)}
play.addEventListener("click",()=>{if(!tracks.length)return;autoPending=false;if(audio.paused||audio.ended)start();else audio.pause()});$("prev").addEventListener("click",()=>load(current-1,true));$("next").addEventListener("click",()=>load(current+1,true));audio.addEventListener("ended",()=>load(current+1,true));["timeupdate","loadedmetadata","play","pause","durationchange","emptied"].forEach(event=>audio.addEventListener(event,sync));audio.addEventListener("error",()=>{status("음악 파일을 찾거나 재생할 수 없습니다.");sync()});seek.addEventListener("input",()=>{if(Number.isFinite(audio.duration))audio.currentTime=Number(seek.value)/100*audio.duration});
document.addEventListener("click",e=>{if(autoPending&&!e.target.closest(".music")){autoPending=false;start(false,loadToken)}});
if(tracks.length)load(0,cfg.autoplay!==false,true);else{txt("trackTitle","NO TRACKS");txt("artist","음악 미등록");[play,$("prev"),$("next"),seek].forEach(b=>b.disabled=true);status("data.js의 tracks에 음악을 추가하면 재생할 수 있습니다.");sync()}
