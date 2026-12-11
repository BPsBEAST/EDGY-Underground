// Mobile shell: existing game actions and DOM IDs remain the source of truth.
const $=id=>document.getElementById(id);
const menu=$('menu'),lobby=$('lobby');
const guide=$('controlsguide'),guideOpen=$('controlsopen'),guideBack=$('controlsback');
function closeControls(){if(guide.hidden)return;guide.hidden=true;guideOpen.setAttribute('aria-expanded','false');if(!menu.hidden&&menu.dataset.mobileView==='settings')guideOpen.focus({preventScroll:true})}
guideOpen.setAttribute('aria-expanded','false');guideOpen.setAttribute('aria-controls','controlsguide');
guideOpen.addEventListener('click',()=>{guide.hidden=false;guideOpen.setAttribute('aria-expanded','true');guideBack.focus({preventScroll:true})});
guideBack.addEventListener('click',closeControls);
document.addEventListener('keydown',e=>{if(e.code==='Escape'&&!guide.hidden){e.preventDefault();e.stopImmediatePropagation();closeControls()}},true);
new MutationObserver(()=>{if(menu.hidden||menu.dataset.mobileView!=='settings')closeControls()}).observe(menu,{attributes:true,attributeFilter:['hidden','data-mobile-view']});

function selectPage(root,attr,selector,value){
 root.dataset[attr]=value;
 for(const b of root.querySelectorAll(selector))b.setAttribute('aria-pressed',String(b.dataset[attr==='mobileView'?'menuView':'lobbyView']===value));
}
for(const b of menu.querySelectorAll('[data-menu-view]'))b.addEventListener('click',()=>selectPage(menu,'mobileView','[data-menu-view]',b.dataset.menuView));
for(const b of lobby.querySelectorAll('[data-lobby-view]'))b.addEventListener('click',()=>selectPage(lobby,'mobileLobby','[data-lobby-view]',b.dataset.lobbyView));
let connected=false;
function syncLobby(){const next=!$('lobbydrive').disabled;if(next!==connected){connected=next;selectPage(lobby,'mobileLobby','[data-lobby-view]',next?'session':'connect')}}
new MutationObserver(syncLobby).observe($('lobbydrive'),{attributes:true,attributeFilter:['disabled']});
new MutationObserver(()=>{if(!menu.hidden)selectPage(menu,'mobileView','[data-menu-view]','play')}).observe(menu,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{$('mobilecrewcount').textContent=$('menuplayercount').textContent}).observe($('menuplayercount'),{childList:true,characterData:true,subtree:true});
$('mobilecrewcount').textContent=$('menuplayercount').textContent;
syncLobby();
function keyboardInset(){const v=window.visualViewport;const inset=v?Math.max(0,innerHeight-v.height-v.offsetTop):0;document.documentElement.style.setProperty('--keyboard-inset',inset+'px')}
window.visualViewport?.addEventListener('resize',keyboardInset);
window.visualViewport?.addEventListener('scroll',keyboardInset);
keyboardInset();
