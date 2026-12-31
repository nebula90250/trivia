import {centers,names,count,limit,champions} from './board.js'
import {regions} from './russia.js'

export const colors=['#4ce6b8','#ff7868','#b193ff','#ffd06a','#67c9ff','#b0cbd9']
const dark=['#16877e','#ce3b4d','#6544c3','#b76c15','#1164b8','#486683']
const ink='#14203d'
const icons={
  audio:'<path d="M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8M18 5q7 7 0 14"/>',
  mute:'<path d="M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  full:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
  book:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
  people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 4q4 1 4 5"/>',
  land:'<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15"/>',
  flag:'<path d="M5 22V3m0 1q4-3 8-1t7 0v11q-3 2-7 0t-8 1"/>',
  plus:'<path d="M12 4v16M4 12h16" stroke-width="2.6"/>',
  right:'<path d="m9 6 6 6-6 6" stroke-width="2.6"/>',
  left:'<path d="m15 6-6 6 6 6" stroke-width="2.6"/>',
  enter:'<path d="M13 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6M3 12h12m-5-5 5 5-5 5"/>',
  bot:'<rect x="3.5" y="7" width="17" height="13" rx="4"/><path d="M12 7V3M10 3h4M1 12v4m22-4v4M9 12v3m6-3v3"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 6 0 0 1 16 0"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 2"/>',
  crown:'<path d="M5 17 2 6l6 4 4-7 4 7 6-4-3 11zM6 21h12"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  swords:'<path d="m4 4 4 1 11 12-2 2L5 8zM14 20l6-6m-2 4 3 3M5 17l4-4M7 19l4-4M4 14l6 6m-4-2-3 3M13 11l4-6 4-1-1 4-5 5"/>',
  star:'<path fill="currentColor" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>'
}
export const icon=(id,size=22)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`

export const logo=`<svg width="66" height="60" viewBox="0 0 70 60" aria-hidden="true">
  <g stroke="${ink}" stroke-width="2.5" stroke-linejoin="round">
    <path d="m3 13 27 3-4 36-18-9z" fill="#35debe"/><path d="m67 13-27 3 4 36 18-9z" fill="#a685ff"/>
    <path d="M19 6h32v35L35 57 19 41z" fill="#ff6558"/>
    <path d="M17 7h36" stroke="#ffda79" stroke-width="5" stroke-linecap="round"/>
  </g><path fill="#fff4c9" d="m35 14 3.4 9.6L47 27l-8.6 3.4L35 41l-3.4-10.6L23 27l8.6-3.4z"/>
</svg><span>Три знамени</span>`

// Один локальный файл, видимая область — квадрат внутри рамки выбранной ячейки.
const rowY=[46,138,229,321,413,504,596,687,778,870,961,1052,1144,1236,1329,1421,1513,1605]
export const heroes=champions.map(([,row,col])=>{
  const x=Math.round(171+(col-1)*91.25)-40, y=rowY[row-1]-40
  return `<svg width="100" height="100" viewBox="${x} ${y} 80 80" overflow="hidden"><image href="champions.png" width="1140" height="1651"/></svg>`
})
export function avatar(id) {
  return `<svg class="avatar" viewBox="0 0 100 100" aria-hidden="true">${heroes[id]}</svg>`
}

function random(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}
const demo=centers.map(([x,y])=>x<295 ? 0 : x>550 ? 1 : 2)
const palettes=[
  ['#40c89b','#58dcb2','#36b995','#65d9ad'],
  ['#fb7964','#f67562','#ff9677','#e96156'],
  ['#9071df','#b08af5','#a282ee','#8869df'],
  ['#eab244','#efb95b','#f4c252','#dd9d33'],
  ['#47acf1','#42afff','#6dcaff','#329cdf'],
  ['#8bbac1','#98c4ca','#77afb9','#83bcc6']
]
const land=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
const tree=`<ellipse cy="1" rx="10" ry="3" fill="#10203d" opacity=".22"/><path d="M0 1v-8" stroke="#483546" stroke-width="4"/>
 <path fill="#144c51" d="M0-31 8-16H5l6 12h-22l6-12h-3z"/><path fill="#258474" d="M0-31v25h-9l6-12h-3z"/>
 <path fill="#6abe8a" d="m0-31-7 14 7-3z"/>`
const rocks=`<ellipse rx="25" ry="5" opacity=".15"/><path d="M-25 0-5-38 0-35 22 0z" fill="#465176"/>
 <path d="M-25 0-5-38 1-27-9-6-4-10-6 0z" fill="#8386a2"/>
 <path d="m-16-18 11-21 6 6 5 10-5-2-2 7-5-7-4 6-1-4z" fill="#f3f5ef"/>`
const stamp=(id,x,y,s=1)=>land(x,y,s,`<use href="#${id}"/>`)
function decorate(i,game) {
  const [x,y,r]=centers[i]
  if (r<12 || game && r<17) return ''
  const k=Math.min(r/34,game?.74:1.04)
  return land(x,y+7*k,k,i%3===0 || [17,22,52,68].includes(i) ?
    stamp('peak',-15,0,.74)+stamp('peak',5,0,1.14)+stamp('pine',28,5,.67) :
    stamp('pine',-14,-1,.87)+stamp('pine',0,2,1.2)+stamp('pine',15,5,.77))
}
const tower=`<path fill="#f9e3b1" d="M-12 0v-43h24V0z"/><path fill="#bc816b" stroke="none" d="M4-41h7v40H4z"/>
 <path fill="var(--roof)" d="m-15-41 15-27 15 27z"/><path fill="var(--light)" stroke="none" d="m-11-43 11-20-2 20z"/>
 <path fill="#795265" d="M-2-25v-6a2 2 0 0 1 4 0v6z"/>`
const keep=`<ellipse cy="4" rx="54" ry="13" fill="#211e47" opacity=".3"/>
 <g stroke="#352744" stroke-width="2.8" stroke-linejoin="round">
 <path d="M0-57v-74" stroke="#38293d" stroke-width="4.3"/>
 <path d="M1-126c17-12 31 9 54-1l-9 16 11 14c-19 8-38-11-56 0z" fill="var(--light)"/>
 <path d="M3-109c16-7 31 10 45 4l5 7c-15 4-36-12-50 0z" stroke="none" fill="var(--roof)"/>
 <circle cy="-132" r="4" fill="#ffcd55"/>
 <path d="m24-123 2.7 7.4L34-113l-7.3 2.6L24-103l-2.7-7.4L14-113l7.3-2.6z" fill="#fff5c3" stroke="none"/>
 <path d="M-21-15v-56h42v56z" fill="#edc58e"/>
 <path d="M-28-67 0-100l28 33z" fill="var(--roof)"/><path d="M-24-69 0-97l-6 28" fill="var(--light)" stroke="none"/>
 <path d="M-6-44v-9q6-10 12 0v9z" fill="#392f4b"/>
 ${land(-30,-4,.95,tower)}${land(30,-4,.95,tower)}
 <path fill="#ffdfaa" d="M-24 2v-36h10v7h9v-7H5v7h9v-7h10V2z"/>
 <path fill="#be7961" stroke="none" d="M-23-23h46v4h-46zm2 11h7v4h-7zm33-5h7v4h-7z"/>
 <path fill="#432b42" d="M-8 2v-12q8-11 16 0V2z"/>
 <path d="M-48 2h96" stroke-width="5" stroke-linecap="round"/></g>`
const ship=`<g stroke="#172747" stroke-linejoin="round" stroke-width="3">
  <path d="M-29-8 32-13 17 4h-35Z" fill="#b77450"/><path d="M0-8v-58"/>
  <path fill="#ffe2ab" d="M-3-60q-10 16-27 39h27z"/><path fill="#fff1d2" d="M1-60q24 16 26 38L1-16z"/>
  <path fill="#ff7760" d="M-1-64h-19l19 11z"/></g><path d="M-26 6h50M-12 13H6" stroke="#88d8eb" opacity=".5" stroke-linecap="round" stroke-width="3"/>`

const kompas=`<g fill="none" stroke="#95c3db" stroke-width="1.5">
 <circle r="34"/><circle r="41" stroke-dasharray="1 5.44" stroke-width="4"/>
 ${[0,90,180,270].map(a=>`<g transform="rotate(${a})"><path d="M0-59 8-8 0 0-8-8Z"/><path d="M0-59V0L-8-8Z" fill="#95c3db"/><path d="m9-9 19-19-11 18z" stroke="none" fill="#95c3db"/></g>`).join('')}
 <circle r="7" fill="#183963"/></g>`
export function sea() {
  const rnd=random(2912)
  return Array.from({length:195},(_,i)=>{
    const x=rnd()*1500,y=rnd()*920
    return land(x,y,rnd()*.7+.4,i%8 ? '<path d="M-17 0q6 5 12 0 6 5 12 0 6 5 12 0" fill="none" stroke="#82dcf0" stroke-width="2.5" opacity=".17" stroke-linecap="round"/>' :
    '<path d="m0-8 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#a5efef" opacity=".57"/>')
  }).join('')
}
export function board(game,active=[]) {
  const owners=game?.owners || demo
  const castles=game?.castles || [3,57,29]
  const rnd=random(673)
  const turf=Array.from({length:240},(_,i)=>land(20+rnd()*850,65+rnd()*490,.35+rnd()*.55,i%4 ?
   '<path d="M-4 1h8" stroke="#201f4d" opacity=".21" stroke-width="4" stroke-linecap="round"/>' :
   '<path d="m-8-4 5 5 1-9 3 8 6-4-3 6H-5z" fill="#203044" opacity=".32"/>')).join('')
  const fields=regions.map(([name,,,d],i)=>`<path id="r${i}" d="${d}"/>`).join('')
  const paint=owners.map((owner,i)=>{
    const p=owner<0 ? 5 : owner
    const action=active.includes(i) ? `role="button" aria-label="${names[i]}" data-land="${i}" tabindex="0" class="can"` : ''
    return `<use href="#r${i}" data-region="${i}" fill="${palettes[p][i%4]}" ${action}/>`
  }).join('')
  return `<svg class="map" viewBox="${game ? '6 40 881 538' : '0 0 900 600'}" aria-label="Россия, 81 игровой регион" stroke-linejoin="round" fill-rule="evenodd">
    <defs>
      <g id="pine">${tree}</g><g id="peak">${rocks}</g><g id="fort">${keep}</g>
      <g id="coast">${fields}</g>
      <clipPath id="inside" transform="scale(.5)">${regions.map((_,i)=>`<use href="#r${i}"/>`).join('')}</clipPath>
    </defs>
    <g opacity=".47">${land(121,473,.94,kompas)}</g>
    <path d="M-50 72C23 123 67 5 143 37S80 97 95 50Q113 5 255 16M801 590Q893 581 861 466T917 389"
      stroke="#90dced" opacity=".44" stroke-width="2.5" stroke-linecap="round" fill="none" stroke-dasharray="7 12"/>
    ${land(63,game?94:77,.76,ship)}${land(861,game?519:537,.73,ship)}
    <g transform="scale(.5)">
      <use href="#coast" fill="#23889a" stroke="#55e4f3" opacity=".12" stroke-width="43" y="12"/>
      <use href="#coast" fill="#26546a" stroke="#74dbec" stroke-opacity=".38" stroke-width="21" y="13"/>
      <use href="#coast" fill="#8f6270" stroke="#171e3f" stroke-width="13" y="14"/>
      <use href="#coast" fill="#cf8b68" stroke="#cc8460" stroke-width="6" y="9"/>
      <use href="#coast" fill="#ffe59e" stroke="#ffe59e" stroke-width="7" y="2"/>
      <g stroke="#222849" stroke-width="2.6">${paint}</g>
      <g pointer-events="none" fill="#ffffcf" fill-opacity=".09" stroke="#ffe080" stroke-width="4.3">
        ${active.map(i=>`<use href="#r${i}"/>`).join('')}
      </g>
    </g>
    <g pointer-events="none">
      ${centers.map((_,i)=>castles.includes(i)?'':decorate(i,!!game)).join('')}
      ${stamp('pine',547,293,.88)+stamp('pine',561,295,.6)+stamp('pine',486,235,.68)+stamp('pine',473,231,.9)}
      ${stamp('peak',661,343,.76)+stamp('peak',678,343,.98)+stamp('pine',699,344,.69)}
      <g opacity=".78" clip-path="url(#inside)">${turf}</g>
      <path d="M78 139Q103 105 145 158M789 417l-26-26" fill="none" stroke="#a1e9fa" stroke-width="2" stroke-dasharray="5 5"/>
      <g id="cluster" transform="scale(.5)" stroke="#ffed87" stroke-width="5" fill="#ffdb74" fill-opacity=".62"></g>
      ${castles.map((i,p)=>{
        if (i<0) return ''
        const [x,y,r]=centers[i]
        const scale=game?Math.max(.22,Math.min(.62,r/46)):.88
        const safe=game && game.turn && count(game,p)>limit
        return land(x,y,1,`<g style="--light:${colors[p]};--roof:${dark[p]}">${stamp('fort',0,game?2:17,scale)}</g>
        ${game?`<circle r="5" stroke="${safe?'white':'#ffce40'}" fill="${colors[p]}" stroke-width="1.8"/>`:''}`)
      }).join('')}
    </g>
  </svg>`
}
