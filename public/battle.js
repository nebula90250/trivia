import {heroes,colors} from './art.js'
import {centers,adjacent,names,champions} from './board.js'

// Начало координат фигуры — под ногами. У рук и ног собственные точки вращения.
const blade='<path d="M-5-8V-63L0-77 6-63 5-8Z" fill="#d2eaff"/><path d="M0-70V-12H5V-60Z" fill="#799acf" stroke="none"/><path fill="#ffce62" d="M-15-16H15V-9H-15Z"/>'
const axe='<path fill="#799acc" d="M-4-48Q12-49 14-64L28-39 16-22Q13-33-4-34Z"/><path fill="#e1efff" d="M14-64Q47-45 16-22L12-32Q24-44 10-53Z"/>'
const staff='<path fill="#ffd172" d="M-14-58L0-46 14-58 6-37H-6Z"/><path fill="#95f8ff" d="M0-83 11-65 0-51-11-65Z"/>'
const bow='<path d="M-8-44Q43 0-8 44" fill="none" stroke="#f6b951" stroke-width="6"/><path d="M-8-44-31 0-8 44M-31 0H44" stroke="#fff1cd" stroke-width="2"/><path fill="#ffefdb" d="M30-6 48 0 30 6Z"/>'
const orb='<circle cx="0" cy="-32" r="17" fill="#76e7ed"/><path d="M-12-30Q5-54 13-27Q8-40-12-30" fill="#fff" stroke="none"/>'
const knife='<path d="M-8-10Q-13-41 15-54L5-35 7-10Z" fill="#ecf2ff"/><path d="M-14-14H12L10-6H-11Z" fill="#ffb965"/>'
const claw='<path d="M-12-14-17-44-8-32-3-54 3-32 19-44 12-10Z" fill="#b4e1fc"/><path d="M-16-19H15L12-5H-11Z" fill="#e1a150"/>'
const book='<path fill="#ffc558" d="M-21-46Q-5-50 0-43Q6-49 22-46V-16Q5-19 0-13Q-5-18-21-16Z"/><path d="M0-43V-14" stroke="#9e6124"/><path fill="#fff" stroke="none" d="m-11-40 2 6 6 3-6 2-2 7-2-7-6-2 6-3ZM4-36h13v3H4zm0 7h10v3H4z"/>'
const gun='<path fill="#94abd0" d="M-5-6-9-24H-17V-40H28V-20H6L7-6Z"/><path fill="#fdaf5d" d="M20-43H31V-18H20ZM-9-34H10V-27H-9Z"/>'
const star='<path d="M0-83 6-67 24-66 10-55 14-38 0-48-15-38-11-55-24-66-6-67Z" fill="#ffc562"/><circle cy="-60" r="7" fill="#fd93df"/>'
const moon='<path d="M10-81C-10-73-12-53 16-50C-16-26-37-78 10-81Z" fill="#fff390"/><circle cx="8" cy="-62" r="7" fill="#88e8ff"/>'
const tide='<path d="M-22-73-9-60-14-59Q0-45 14-59L9-60 22-73Q23-47 0-42Q-23-47-22-73Z" fill="#ffc959"/><circle cy="-65" r="12" fill="#62f3f5"/><circle cx="-3" cy="-69" r="4" fill="white" stroke="none"/>'
const weapons={axe,blade,bow,staff,orb,knife,claw,book,gun,star,moon,tide}
export function fighter(player,team) {
  const id=player.avatar, tint=colors[team], kind=champions[id][3]
  const handle=['axe','staff','star','moon','tide'].includes(kind)?-52:-21
  const leg=x=>`<g transform="translate(${x} -40)"><g class="${x<0?'rearLeg':'frontLeg'}">
   <path fill="#394672" d="M-8 0H8L9 28H-8Z"/><path fill="#604450" d="M-11 20H11L12 27Q23 29 20 38H-11Z"/><path d="M-9 24H11" stroke="#ffbd6a"/></g></g>`
  return `<g stroke="#111c36" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="--team:${tint}">
    <ellipse rx="47" ry="7" fill="#081329" stroke="none" opacity=".55"/>
    <path class="cape" d="M-11-90Q-38-85-60-30L-42-34-37-23-8-35Z" fill="${tint}"/>
    ${leg(-15)}${leg(12)}
    <g class="torso">
     <path d="M-20-88 18-88 27-32-26-32Z" fill="${tint}"/>
     <path fill="#273961" d="M-22-87Q0-73 21-88L18-59 0-48-20-57Z"/>
     <path d="M-24-54H24V-43H-24Z" fill="#744341"/><path fill="#ffcb64" d="M-7-56H8V-42H-7Z"/>
     <path fill="#ffe397" d="M0-81 4-73 12-70 4-67 0-59-4-67-12-70-4-73Z" stroke="none"/>
     <g transform="translate(-47 -171) scale(.94)">
       <circle cx="50" cy="50" r="52" fill="#122040" stroke-width="4"/>
       <g clip-path="url(#portrait)">${heroes[id]}</g>
       <circle cx="50" cy="50" r="49" fill="none" stroke="${tint}" stroke-width="3"/>
       <path fill="#ffce6b" d="m50 91 8 7-8 9-8-9z"/>
     </g>
     <g transform="translate(15 -72)"><g class="swing">
      <path d="M0 0 24 11 35 1" stroke-width="17" stroke="#15213d" fill="none"/>
      <path d="M0 0 24 11 35 1" stroke-width="11" stroke="#839cc4" fill="none"/>
      <g transform="translate(42 0) rotate(${kind==='bow'?0:21})">
       ${kind==='bow'?'':`<path d="M-4 14V${handle}H4V14Z" fill="#aa7149"/>`}${weapons[kind]}
       <circle r="9" fill="#ffca86"/>
      </g>
     </g></g>
     <path d="M-16-77Q-41-77-36-54L-19-48-9-63Z" fill="#819fc9"/>
     <path d="M-42-63-25-69-7-63Q-6-38-25-30-43-40-42-63Z" fill="${tint}"/>
     <path d="M-36-58-25-62-14-58Q-13-44-25-37-36-45-36-58Z" fill="#273659"/>
     <path d="M-25-57V-45M-31-51H-19" stroke="#ffda75"/>
    </g>
  </g>`
}

export function arena(s,players) {
  const half=(id,i)=>`<g transform="translate(${i?540:120} 177) scale(${i?-1:1} 1)" style="--team:${colors[id]}">
    <g class="lunge">${fighter(players[id],id)}</g>
    <g class="bolt"><path fill="${colors[id]}" d="M-50 0-8-7 11 0-8 7Z"/><circle r="6" fill="#fffbed"/></g>
  </g>`
  return `<svg class="arena" viewBox="0 0 660 200" aria-label="Дуэль героев">
    <path d="M15 177Q330 150 645 177Q330 213 15 177" fill="#081529" opacity=".49"/>
    <g fill="#afd2ed" opacity=".24"><path d="M50 145 99 72 149 140 221 49 292 147 368 140 445 73 489 120 564 64 631 151Z"/></g>
    ${s.duel.map(half).join('')}
    <g transform="translate(330 93)"><g class="spark">
      <circle r="51" fill="none" stroke="#fff6bb" stroke-width="3"/>
      <path fill="#ffca41" d="M0-75 9-21 45-45 24-9 80 0 22 9 44 43 9 21 0 70-9 21-47 46-22 8-77 0-22-9-42-45-8-20Z"/>
      <path fill="#ffffec" d="M0-42 9-9 46 0 9 8 0 40-9 9-41 0-9-9Z"/>
    </g></g>
  </svg>`
}

export function charge(scene,overlay,s,players,name,elapsed) {
  const map=scene.querySelector('.map')
  const [x,y]=centers[s.target]
  const distance=i=>Math.hypot(x-centers[i][0],y-centers[i][1])
  const owned=s.owners.flatMap((id,i)=>id===s.actor?[i]:[])
  const neighbours=adjacent[s.target].filter(i=>owned.includes(i))
  const origin=(neighbours.length?neighbours:owned).sort((a,b)=>distance(a)-distance(b))[0]
  const [a,b]=centers[origin], dir=x>=a ? 1 : -1
  const arc=Math.min(105,Math.max(28,distance(origin)*.46))
  const d=`M${a} ${b}Q${(a+x)/2} ${(b+y)/2-arc} ${x} ${y}`
  const tint=colors[s.actor]
  scene.querySelector('#cluster').innerHTML=s.group.map(i=>`<use href="#r${i}"/>`).join('')
  map.insertAdjacentHTML('beforeend',`<g pointer-events="none">
    <path d="${d}" stroke="#162242" stroke-width="5" fill="none"/>
    <path d="${d}" stroke="#fff0a0" stroke-dasharray="6 5" stroke-width="3" fill="none"/>
    <g transform="translate(${x} ${y})"><circle class="pulse" r="28" fill="none" stroke="#fff689" stroke-width="4"/><circle r="7" fill="${tint}" stroke="#fff" stroke-width="2"/></g>
    <g class="runner"><g transform="scale(${dir*.5} .5)">${fighter(players[s.actor],s.actor)}</g></g>
  </g>`)
  overlay.innerHTML=`<article class="panel encounter"><small>${s.siege?'Штурм столицы · до двух побед':'Битва за регион'}</small><h2>${names[s.target]}</h2>${arena(s,players)}
    <div class="rivals">${name(s.duel[0])}<i>⚔</i>${name(s.duel[1])}</div></article>`
  const runner=map.querySelector('.runner'),start=performance.now()-elapsed
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  let frame
  function move(now) {
    const t=still?1:Math.min(1,Math.max(0,(now-start)/1050))
    const left=a+(x-a)*t,top=b+(y-b)*t-2*arc*t*(1-t)
    runner.setAttribute('transform',`translate(${Math.min(849,Math.max(40,left))} ${Math.max(123,top)})`)
    if (t<1) frame=requestAnimationFrame(move)
  }
  move(performance.now())
  for(const anim of overlay.getAnimations?.({subtree:true}) || []) anim.currentTime=elapsed
  overlay.release=()=>{cancelAnimationFrame(frame);overlay.release=null}
}
