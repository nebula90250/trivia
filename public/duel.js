import {colors} from './art.js'
import {school} from './board.js'

const glyphs={
  'Музыка':'M8 17V6l12-3v12M8 10l12-3M8 17a3 3 0 1 1-3-3h3m12 1a3 3 0 1 1-3-3h3',
  'Кино':'M3 9h18v12H3zM3 9 2 5l18-3 1 4zM7 5l3 3m4-4 3 3m-7 6 5 2-5 3z',
  'Спорт':'M6 3h12v5a6 6 0 0 1-12 0zM6 6H2q0 7 6 6m10-6h4q0 7-6 6m-4 2v6m-5 1h10',
  'League of Legends':'M3 4l4 1 11 12-1 1L4 7zM20 4l-4 1-4 5m-2 2-5 5 2 2 5-6m3 7 5-6m-16 0 6 6m7-3 4 4M3 21l4-4',
  'История':'M3 4h18M3 20h18M6 4c0 5 3 7 6 8-3 1-6 3-6 8m12-16c0 5-3 7-6 8 3 1 6 3 6 8M9 8h6',
  'Наука':'M8 3h8m-6 0v7L3 20q0 1 2 1h14q2 0 2-1l-7-10V3M7 15h10m-5 3h.1',
  'География':'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13zm0-16a3 3 0 1 0 .1 0Z',
  'Биология':'M3 21 15 9M6 18C-1 5 15 6 21 3c-1 12-4 19-15 15Z',
  'Карта мира':'M12 2a10 10 0 1 1-.1 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
  'Живопись':'M4 20h16V6H4zM12 3v3m-5 14-2 2m12-2 2 2M4 16l5-5 4 4 3-3 4 4M15 9h.1',
  'Галерея':'M2 4h20v16H2zM2 17l6-6 4 4 4-5 6 7M15 7h.1',
  'Культура':'M2 8l10-6 10 6zM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',
  'Техника':'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  'Предметы и быт':'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5m-10 5v10M7 5l10 5',
  'Математика':'M3 7h8M7 3v8m7-4h7M4 15l6 6m0-6-6 6m10-5h7m-7 4h7',
  'Игры':'M6 6h12q4 0 4 12c-1 3-4 1-7-2H9c-3 3-6 5-7 2Q2 6 6 6zm1 3v5m-2-2h5m5 0h.1m3-2h.1',
  'Физика':'M13 2 4 14h7l-1 8 10-13h-8z',
  'Химия':'M7 3h7M8 3v10a6 6 0 1 0 8 0L13 9V3M7 14h10m-5 3h.1m3-2h.1',
  'Литература':'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M5 9h4m-4 4h4',
  'Русский язык':'M17 21V3h-5a5 5 0 0 0 0 10h5m-6 0-5 8',
  'Английский язык':'M3 19 8 5l5 14M5 14h6m4 0h6m-3-3v6',
  'Информатика':'M3 3h18v14H3zM7 21h10m-5-4v4M7 8l3 2-3 2m6 0h4',
  'Обществознание':'M12 4a3 3 0 1 1-.1 0ZM6 20v-3a6 5 0 0 1 12 0v3M5 5a3 3 0 0 0 0 6m14-6a3 3 0 0 1 0 6M2 19v-3l2-2m18 5v-3l-2-2',
  'Астрономия':'M12 5a7 7 0 1 1-.1 0ZM6 10c-12 9 2 8 9 4s10-8 3-7M19 3h2m-1-1v2',
  'Случайная':'M3 6h3c6 0 6 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-4-4 4 4-4 4'
}
export function topicPanel(s,timer) {
  const catalog=s.catalog || s.topics
  const packs=[catalog.filter(t=>!school.includes(t)),catalog.filter(t=>school.includes(t))]
  const buttons=list=>list.map((topic,i)=>
    `<button data-topic="${topic}" ${s.locks?.[topic]?'disabled':''} style="--h:${['#75e4c4','#ffcb75','#90caff','#c0a3ff'][(i+Math.floor(i/4))%4]}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[topic]}"/></svg><span>${topic}</span>${s.locks?.[topic]?'<small>'+s.locks[topic]+'</small>':''}</button>`
    ).join('')
  return `<article class="panel topicPanel"><small>${s.siege?'Защита столицы · вопрос 2':'Шаг 1 из 2'}</small><h2>${s.siege?'Твоя тема для защиты':'Выбери тему дуэли'}</h2>${timer}
    <div class="topicTabs" role="group" aria-label="Разделы викторины">
      <button data-tab="0" aria-pressed="true">Общие темы</button>
      <button data-tab="1" aria-pressed="false" ${packs[1].length?'':'disabled'}>Школьные предметы</button>
      <button data-topic="Случайная"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="${glyphs.Случайная}"/></svg>Случайная</button>
    </div>
    ${packs.map((list,i)=>`<div class="topics" ${i?'hidden':''}>${buttons(list)}</div>`).join('')}
    <div class="topicNote">Каждую тему можно выбрать дважды за партию. После выбора она закрыта для всех на три вопроса.</div></article>`
}

// Промахи сравниваются в масштабе одной дуэли. Совпадающие попадания делят круг.
export function results(s,{name,esc}) {
  const {question:q,result:r}=s, aiming=['geo','spot'].includes(q.type)
  const ids=s.turn ? s.duel : s.order
  const max=Math.max(0,...r.ranked.map(a=>a.delta||0))||1
  const close=q.type==='geo' && r.ranked.some((a,i,list)=>i && a.delta!==list[i-1].delta && a.delta-list[i-1].delta<.1)
  const marks=new Map()
  const rows=ids.map((id,i)=>{
    const a=r.ranked.find(t=>t.id===id)
    const good=a?.delta===0, hit=Number.isFinite(a?.delta)
    let detail='Нет ответа'
    if (a) {
      const d=a.delta
      detail=q.type==='geo' ? d.toLocaleString('ru-RU',{maximumFractionDigits:close?3:1})+' км' :
        q.type==='spot' ? d.toLocaleString('ru-RU',{maximumFractionDigits:2})+' %' :
        esc(a.value)+(good?' ✓':hit?' · на '+d+(+a.value>+r.answer?' больше':' меньше'):' ✕')
      const radius=good?0:hit ? 27+50*d/max : 82
      const angle=(i*2*Math.PI/ids.length)-.57
      let x=Math.round(radius*Math.cos(angle)),y=Math.round(radius*Math.sin(angle))
      const existing=[...marks.values()].find(m=>Math.hypot(m.x-x,m.y-y)<17)
      if (existing) existing.ids.push(id)
      else marks.set(id,{x,y,ids:[id]})
    }
    const time=a?(a.ms/1000).toFixed(3).replace('.',',')+' с':'—'
    return `<div class="hit ${r.winner===id?'best':''}" style="--p:${colors[id]}"><span>${name(id)}<small>${detail}</small></span><b>${time}</b></div>`
  }).join('')
  const dots=[...marks.values()].map(({x,y,ids})=>{
    const point=i=>[11*Math.cos(2*Math.PI*i/ids.length),11*Math.sin(2*Math.PI*i/ids.length)].join(' ')
    const pieces=ids.length===1 ? `<circle r="11" fill="${colors[ids[0]]}"/>` :
      ids.map((id,i)=>`<path fill="${colors[id]}" d="M0 0L${point(i)}A11 11 0 0 1 ${point(i+1)}Z"/>`).join('')
    return `<g transform="translate(${x} ${y})"><circle r="15" fill="#09152b"/><circle r="12" fill="#fff"/>${pieces}</g>`
  }).join('')
  let title=!s.turn?'Порядок высадки':r.winner<0?'Без победителя':name(r.winner)+(r.winner===s.actor?' · +'+s.group.length*300+' очков':' отбивает атаку!')
  if (s.siege) {
    title=s.siege.abandoned ? 'Оба пропустили · штурм окончен' :
      r.eliminated!=null ? name(r.winner)+' берёт столицу! '+name(r.eliminated)+' выбывает' :
      s.siege.finished ? name(r.winner)+' защищает столицу!' :
      r.winner<0 ? 'Без очка · заменяем вопрос' :
      name(r.winner)+' берёт очко · '+(s.siege.number===1?'дальше выбирает защитник':'дальше случайная тема')
  }
  return `<h3 class="outcome">${title}</h3>
    <div class="accuracy ${aiming?'compact':''}">
      <svg viewBox="-101 -101 202 202" role="img" aria-label="Точность ответов. Чем ближе к центру, тем точнее">
        ${[94,76,58,40,22].map((r,i)=>`<circle r="${r}" fill="${['#283f62','#203655','#366083','#357995','#f0b547'][i]}" stroke="#92bbd7" stroke-width="1.5"/>`).join('')}
        <path d="M-94 0H94M0-94V94" stroke="#dcf5ff" opacity=".34" stroke-dasharray="3 4"/>
        <circle r="6" fill="#fff2b1"/>${dots}</svg>
      <div class="placements">${rows}</div>
    </div>`
}

// Оригинальные тактические схемы. Круги обозначают игроков, ромбы — цели.
export function diagram(which) {
  const unit=(x,y,c='#69e2c6')=>`<circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="#e6fcff" stroke-width="2"/>`
  const a=unit(65,49),b=unit(215,49,'#ff8369')
  const plus=x=>`<path d="M${x} 12v18m-9-9h18" stroke="#7cf0ad" stroke-width="5"/>`
  const arrow='<path d="M87 49H190m-10-10 10 10-10 10" stroke-dasharray="6 4"/>'
  const shapes=[
    '',a+arrow+'<path d="M140 14v68" stroke="#7e8ba6" stroke-width="18"/>'+unit(215,49),
    a+[105,135,165].map(x=>unit(x,49,'#52668e')).join('')+'<path d="M87 49h134m-18-14 18 14-18 14m-30-28 18 14-18 14"/>',
    unit(140,49)+'<path d="m140 11 31 12v23q0 26-31 41-31-15-31-41V23z" fill="#6ba6ff55" stroke="#8bdcff"/>',
    unit(95,58)+unit(185,58)+plus(95)+plus(185)+'<path d="M114 58h52" stroke-dasharray="5 6"/>',
    a+arrow+b+'<path d="M207 25q-5-7 5-14l3 8 4-14q15 19-2 24zM195 76h40" stroke="#ff9665"/>'+plus(251)+'<path d="M241 31l20-20" stroke="#fc705c"/>',
    a+arrow+b+'<path d="M198 16l17 11 17-11m-34 51 17 11 17-11" stroke="#ff946a"/>',
    unit(140,49)+'<path d="M112 26a35 35 0 0 0 8 51M169 26a35 35 0 0 1-9 51M124 29l-18-18m50 18 18-18m-51 56-18 18m51-18 18 18" stroke="#9de4ff"/>',
    a+'<path d="m192 37 25 23-25 23-25-23z" fill="#d55b5b"/><path d="m197 8-15 22h11l-4 15 19-24h-12z" fill="#ffdb6b"/>',
    a+arrow+'<path d="M203 74h38m-32 0 3-36-6-6V19h8v8h14v-8h8v13l-6 6 3 36z" stroke="#7ccaff"/><ellipse cx="221" cy="74" rx="33" ry="10"/>',
    a+arrow+b+'<circle cx="140" cy="49" r="8" fill="#f2fcff"/><path d="M65 70Q140 100 215 70l-12-3m12 3-7 10" stroke="#7be0ff"/>'
  ]
  return `<svg class="tactic" viewBox="0 0 280 98" fill="none" stroke="#ffdf81" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[which]}</svg>`
}

export function seriesPanel(s,name) {
  const [a,b]=s.duel
  const {score,number,finished,abandoned}=s.siege
  const side=(id,i)=>`<div>${name(id)}<small>${i?'Защита':'Атака'}</small></div>`
  return `<div class="series">
    <small>Штурм столицы · ${finished||abandoned?'итог':'вопрос '+number+' из 3'}</small>
    <div>${side(a,0)}<b>${score[0]} : ${score[1]}</b>${side(b,1)}</div>
  </div>`
}

export function paintingPanel(s,me,{esc,timer,icon,name}) {
  const {question:q,result:r}=s
  const spec=!s.duel.includes(me), done=s.done.includes(me)
  const image=(file,alt)=>`<img draggable="false" alt="${alt}" src="media/v1/art/${file}.jpg">`
  const artwork=id=>image(id+'_s','Картина')
  const lead=q.fragment ? image(q.fragment,'Фрагмент') : q.image ? artwork(q.image) : ''
  const caption={title:'Название',author:'Художник',find:'Выбор картины',fragment:'Фрагмент'}[q.art]
  const choices=q.options.map((a,i)=>`<button class="secondary" data-option="${i}" ${done||spec?'disabled':''}>
    ${q.pictures?artwork(q.pictures[i]):''}<span>${esc(a)}</span></button>`).join('')
  const status=done ? '<span id="accepted">Ответ принят</span>':spec ? 'Ты наблюдаешь за дуэлью':''
  const solution=r && `<div class="paintingSolution">
    ${artwork(q.image ?? q.pictures[q.options.indexOf(r.answer)])}
    <div><h3>${icon('check')}${q.pictures?'Картина '+esc(r.answer):esc(r.answer)}</h3>
      <p>${esc(r.label)}</p>${results(s,{name,esc})}</div>
    </div>`
  return `<article class="panel painting"><small>Живопись · ${caption}</small>${timer}
    <h2>${esc(q.text)}</h2>
    ${solution || `<div class="paintingGrid ${q.art}">${lead}
        <div class="options">${choices}</div></div><div class="artStatus">${status}</div>`}
  </article>`
}
