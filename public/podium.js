import {heroNames,count} from './board.js'
import {icon,colors,avatar} from './art.js'
import {fighter} from './battle.js'

const crown=`<g class="victor" stroke="#573724" stroke-linejoin="round" stroke-width="2.7">
  <path fill="#ffa52e" d="M-31-186-39-217-17-202 0-229 17-202 39-217 31-186Z"/>
  <path fill="#fff092" stroke="none" d="M-30-198-35-211-17-198 0-226 16-198 34-211 30-197Z"/>
  <path fill="#ffe16b" d="M-32-195Q0-202 32-195V-184Q0-191-32-184Z"/>
  <path fill="#ff6464" d="M0-211 7-202 0-193-7-202Z"/>
  <g fill="#fff39e"><circle cx="-39" cy="-217" r="4"/><circle cy="-229" r="4"/><circle cx="39" cy="-217" r="4"/></g>
</g>`
const laurel=`<svg class="laurel" viewBox="0 0 42 57" fill="currentColor" aria-hidden="true">
  <path d="M39 54Q8 40 14 12" fill="none" stroke="currentColor" stroke-width="2"/>
  <path d="M14 18Q10 10 20 1Q22 10 14 18M14 28Q2 24 2 12Q12 16 14 28M15 31Q12 20 25 14Q23 27 15 31M20 40Q7 42 1 29Q15 29 20 40M21 39Q16 32 30 25Q30 34 21 39M31 49Q20 57 10 45Q22 43 31 49M31 48Q24 42 35 36Q39 44 31 48"/>
</svg>`
const landscape=`<svg class="valley" viewBox="0 0 1200 480" preserveAspectRatio="none" aria-hidden="true">
  <path fill="#47819c" opacity=".34" d="M0 217 162 89 290 221 431 130 513 186 673 88 834 221 915 149 967 180 1094 55 1200 192V480H0Z"/>
  <path fill="#a2d4eb" opacity=".28" d="M87 148 162 89 223 152 168 124 152 143 149 127ZM1028 121 1094 55 1152 130 1102 97 1087 110 1071 96Z"/>
  <path fill="#163456" d="M0 164 83 246 173 189 392 351 629 244 855 296 1001 220 1078 250 1200 157V480H0Z"/>
  <g fill="#102442">
   <path id="tower" d="M0 262V152H-4V140H4V145H9V140H18V145H23V140H30V152H26V162H39V114H34L51 75V48Q72 59 87 50Q79 67 54 62V75L70 114H65V167H78V137H73L91 105 109 137H103V262Z"/>
   <use href="#tower" transform="translate(1180 36) scale(-1 1)"/>
   <path d="M0 217Q98 196 248 346L516 395 915 368Q1092 233 1200 249V480H0Z"/>
  </g>
</svg>`

function festival() {
  const sparks=Array.from({length:60},(_,i)=>{
    const x=(i*37+5)%100, y=(i*i*3+i*17)%83
    return `<i style="left:${x}%;top:${y}%;color:${colors[i%5]};--delay:${(i%11)*.12}s;--tilt:${i*19%180}deg"></i>`
  }).join('')
  return '<div class="festival" aria-hidden="true"><div class="rays"></div>'+landscape+sparks+'</div>'
}

export function podium(s,players,me,esc) {
  const top=s.standings.filter(t=>t.rank<=3)
  // Центральное место для победителя. При ничьей все призёры получают свою ступень.
  const places=[]
  for(const entry of top) {
    if(places.length%2) places.unshift(entry)
    else places.push(entry)
  }
  const split=s.winners.length>1, won=s.winners.includes(me)
  const title=split?'Ничья!':won?'Твоя победа!':'Битва окончена'
  const result=s.castles.filter(i=>i>=0).length===1?'Вся карта захвачена':'Все раунды сыграны'
  const steps=places.map(({id,rank},i)=>{
    const p=players[id], mirror=i>(places.length-1)/2 ? -1 : 1
    return `<div class="prize" data-rank="${rank}" data-player="${id}" style="--p:${colors[id]}">
      <svg class="finalHero" viewBox="-110 -242 220 252" preserveAspectRatio="xMidYMax meet" aria-label="${heroNames[p.avatar]}">
        <g transform="scale(${mirror} 1)">${fighter(p,id)}${rank===1?crown:''}</g>
      </svg>
      <div class="plinth">
        <div class="medal" aria-label="${rank}-е место">${laurel}<b>${rank}</b>${laurel}</div>
        <strong title="${esc(p.name)}">${esc(p.name)}</strong>
        <span>${p.points.toLocaleString('ru-RU')} очков</span>
      </div>
    </div>`
  }).join('')
  return `<section class="ceremony" aria-label="Пьедестал">
    ${festival()}<div class="finalText"><h1>${title}</h1><p>${result}</p></div>
    <div class="podium" style="--places:${top.length}">${steps}</div>
  </section>`
}

export function resultsPanel(state,me,{esc,btn}) {
  const {game:s,players,host}=state
  const mine=s.standings.find(t=>t.id===me).rank
  const ranking=s.standings.map(({id,rank})=>{
    const p=players[id]
    const status=s.outRound[id] ? 'Выбыл в раунде '+s.outRound[id] : icon('flag',14)+count(s,id)+' '+icon('swords',15)+s.wins[id]
    return `<div class="row${id===me?' active':''}" style="--p:${colors[id]}" data-rank="${rank}">
      <span class="place">${rank}</span>${avatar(p.avatar)}
      <div class="who"><b title="${esc(p.name)}">${esc(p.name)}</b><small>${heroNames[p.avatar]}</small>
      <small title="Регионы и выигранные дуэли">${status}</small></div>
      <b class="pts">${p.points}</b>
    </div>`
  }).join('')
  const ready=players.every(p=>p.online)
  const controls=me===host ?
    `<button class="primary" data-action="start" ${ready?'':'disabled'}>${ready?'Сыграть ещё':'Не все в сети'}</button>${btn('lobby','В лобби','ghost','people')}`:
    '<p class="wait">Ждём решения ведущего…</p>'
  return `<div class="stage">Итоги игры</div>
    <div class="action"><h2>${mine===1?icon('crown',26):''}Твоё место · ${mine}</h2></div>
    <div class="roster">${ranking}</div>
    ${controls}${btn('leave','Выйти из игры')}`
}
