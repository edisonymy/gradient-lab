/* Icons, and the theme and light the lab sends in. */
const root=document.documentElement
/* A plain tick. */
const tick='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.6l3.1 3.1 6.5-7.2"/></svg>'
const set=({theme,light})=>{if(theme)root.dataset.theme=theme;light?.forEach((c,i)=>root.style.setProperty('--light-'+(i+1),c))}
const q=new URLSearchParams(location.search)
set({theme:q.get('theme')||'light',light:q.get('light')?.split('-').map(c=>'#'+c)})
addEventListener('message',e=>{if(e.source===parent)set(e.data)})
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',Icons.icon(e.dataset.i,+(e.dataset.s||22))))
/* One choice in a group. The arrow keys move it, unless it is a menu of pages. */
const choose=(g,key,then)=>{
  const all=()=>[...g.querySelectorAll('button,[role=row]')],menu=key==='aria-current'
  const pick=b=>{
    for(const x of all()){
      const on=x===b
      if(menu)on?x.setAttribute(key,'page'):x.removeAttribute(key)
      else{x.setAttribute(key,on);x.tabIndex=on?0:-1}
    }
  }
  if(!menu)pick(all().find(b=>b.getAttribute(key)==='true'))
  g.addEventListener('click',e=>{const b=e.target.closest('button,[role=row]');if(b&&g.contains(b)){pick(b);then?.(b)}})
  if(!menu)g.addEventListener('keydown',e=>{
    const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key],bs=all(),i=bs.indexOf(document.activeElement)
    if(d&&i>=0){e.preventDefault();const b=bs[(i+d+bs.length)%bs.length];b.focus();b.click()}
  })
}
