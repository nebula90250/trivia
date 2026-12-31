import {rounds,names,targets,campaign,limit,alive,centers} from './board.js'
import {sea,logo,icon,board,avatar,colors} from './art.js'
import {warmAtlas,aimPanel} from './aim.js'

const $ = s=>document.querySelector(s)
const panel = $('#panel'), scene = $('#island'), overlay = $('#overlay'), modal = $('#modal')
const read=(key,fallback=null,store=localStorage)=>{
  try {return JSON.parse(store.getItem(key)) ?? fallback} catch {return fallback}
}
function save(key,value,store=localStorage) {
  try { store.setItem(key,JSON.stringify(value)) } catch {}
}
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(action,text,style='ghost',glyph='')=>`<button type="button" class="${style}" data-action="${action}">${glyph?icon(glyph):''}${text}</button>`
const stat=(what,text)=>`<span>${icon(what)}${text}</span>`
const fmt=a=>/^\d{4}-\d\d-\d\d$/.test(a) ? a.split('-').reverse().join('.') : esc(a)
let user=read('three.user',{name:'',avatar:0}), seat=read('three.room',null,sessionStorage)
let state, previous, skew=0, controller, audio, muted=read('three.muted',false), toastTimer
let invite=(new URLSearchParams(location.hash.slice(1)).get('room') || new URLSearchParams(location.search).get('room') || '').toUpperCase()
if (!/^[A-Z2-9]{8}$/.test(invite)) invite=''
let size=read('three.size',3)
if (![2,3,4].includes(size)) size=3
if (invite && seat?.code!==invite) seat=null

$('#brand').innerHTML=logo
$('#sea').innerHTML=sea()
$('#expand').innerHTML=icon('full')
$('#expand').hidden=!document.fullscreenEnabled
$('#expand').onclick=()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(()=>{})
$('#rules').innerHTML=icon('book')+'<span>Правила</span>'
$('#sound').innerHTML=icon(muted?'mute':'audio')
$('#sound').onclick=()=>{
  save('three.muted',muted=!muted)
  $('#sound').innerHTML=icon(muted?'mute':'audio')
  beep(600)
}
function beep(hz) {
  if (muted || !audio || document.hidden) return
  const o=audio.createOscillator(), v=audio.createGain()
  o.frequency.value=hz
  v.gain.setValueAtTime(.055,audio.currentTime)
  v.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.19)
  o.connect(v).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime+.2)
}
document.addEventListener('pointerdown',()=>{
  if (window.AudioContext) audio=new AudioContext()
},{once:true})

function notify(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent=message
  toastTimer=setTimeout(()=>$('#toast').textContent='',3600)
}
function dialog(title,content) {
  modal.innerHTML=btn('close',icon('close'),'tool close')+'<h2>'+title+'</h2>'+content
  modal.querySelector('.close').ariaLabel='Закрыть'
  modal.showModal()
}
$('#rules').onclick=()=>dialog('Правила игры',`
  <p>Останься последним игроком со столицей или набери больше очков за ${rounds} раундов. В каждом раунде у всех оставшихся игроков по одной атаке.</p>
  <h3>Высадка</h3><p>Первый вопрос для всех. Чем точнее ответ, тем раньше выбираешь столицу. На троих у каждого по 27 регионов. При игре вдвоём или вчетвером регионы делятся поровну, а оставшийся регион достаётся тому, кто выбирает последним. Москва и Петербург играют вместе со своими областями.</p>
  <h3>Поставь метку</h3><p>На карте мира найди город или достопримечательность. В галерее отметь центр показанного фрагмента на картине. Можно приближать, перетаскивать и менять метку до подтверждения. Побеждает ближайшая к цели точка. Расстояние на карте измеряется по поверхности Земли, на картине — в процентах от диагонали.</p>
  <h3>Атака</h3><p>Выбери соседний регион на карте или в списке. Подсветка покажет до четырёх связанных регионов одного соперника. Подтверди атаку, пока не истекло время, иначе цель выберется сама. Калининградская область связана с Ленинградской, Сахалинская — с Хабаровским краем.</p>
  <h3>Столица</h3><p>Она стоит 1 000 очков, остальные регионы — по 300. Пока у игрока больше ${limit} регионов, его столица защищена. Если она перекрывает путь, можно атаковать за ней. При ${limit} регионах или меньше столицу можно взять отдельной атакой. Проигравший выбывает, победителю достаются все его земли. Захваченная столица становится обычным регионом.</p>
  <h3>Дуэль</h3><p>Отвечают только нападающий и защитник. Побеждает верный вариант или ближайшее число, год либо дата. У дат сравниваем разницу в днях. При равной точности важна скорость ответа, при полном совпадении — жребий. Если оба выбрали неверный вариант или промолчали, захвата нет.</p>
  <p>При равенстве очков сравниваем число выигранных дуэлей. Если совпало и оно, победу делят.</p>
  ${btn('close','Понятно','primary')}`)

function menu(join=false) {
  overlay.release?.()
  state=previous=null
  scene.inert=false
  document.body.className='home'
  if (!scene.children.length || scene.dataset.game) scene.innerHTML=board()
  delete scene.dataset.game
  $('#stats').innerHTML=stat('people','2–4 игрока')+'<i></i>'+stat('land','81 регион')
+'<i></i>'+stat('swords',rounds+' раундов')
  overlay.innerHTML=''
  panel.innerHTML=`<form id="menu">
   <div class="carousel">
    <button type="button" class="arrow" data-action="prev" aria-label="Предыдущий герой">${icon('left')}</button>
    <div id="hero">${avatar(user.avatar)}</div>
    <button type="button" class="arrow" data-action="next" aria-label="Следующий герой">${icon('right')}</button>
   </div>
   <label class="field">${icon('user')}<input id="name" aria-label="Твоё имя" maxlength="18" autocomplete="nickname" placeholder="Твоё имя"></label>
   ${join?`<input id="code" maxlength="8" spellcheck="false" aria-label="Код комнаты" placeholder="Код комнаты" autocomplete="off" required>`:
     `<div class="capacity" role="group" aria-label="Количество игроков"><span>Игроков</span>
     ${[2,3,4].map(n=>`<button type="button" data-size="${n}" aria-pressed="${size===n}">${n}</button>`).join('')}</div>`}
   <button class="primary" type="submit">${icon(join?'enter':'plus')}${join?'Войти в комнату':'Создать комнату'}</button>
   ${join?btn('back','Назад','secondary','left'):btn('join','Войти по коду','secondary','enter')+
   '<div class="separator"><b></b></div>'+btn('practice','Играть с ботами','ghost training','bot')}
  </form>`
  $('#name').value=user.name
  if (join) {
    $('#code').value=invite
    $(invite?'#name':'#code').focus()
  }
  $('#menu').onsubmit=e=>{e.preventDefault(); enter(join,false)}
}
function rememberUser() {
  user.name=$('#name').value.trim()
  save('three.user',user)
}

async function request(action,data={},signal) {
  const r=await fetch('api',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...seat,...data,action}),priority:'high',signal:signal || AbortSignal.timeout(9000)})
  const result=await r.json()
  if (!r.ok) throw Object.assign(new Error(result.error),{status:r.status})
  return result
}
function error(e) {notify(e.status ? e.message : 'Нет связи с сервером. Проверь подключение.')}
async function enter(join,practice) {
  if ($('#menu').inert) return
  rememberUser()
  const code=$('#code')?.value.trim().toUpperCase()
  if (join && code.length!==8) return notify('В коде комнаты 8 символов')
  $('#menu').inert=true
  try {
    const guest=practice ? 'Рыцарь' : 'Гость '+Math.floor(1000+Math.random()*9000)
    seat=await request(join?'join':'create',{...user,name:user.name || guest,size,practice,code,seen:read('three.seen',[])})
    save('three.room',seat,sessionStorage)
    history.replaceState(null,'',location.pathname)
    invite=''
    watch()
  } catch(e) {$('#menu').inert=false; error(e)}
}
function reset() {
  controller?.abort()
  save('three.room',seat=null,sessionStorage)
  menu()
}
async function watch() {
  controller?.abort()
  const c=controller=new AbortController()
  let rev=-1,ack
  while (!c.signal.aborted) {
    try {
      const signal=AbortSignal.any ? AbortSignal.any([c.signal,AbortSignal.timeout(18000)]) : c.signal
      const packet=await request('watch',{rev,ack},signal)
      if (c.signal.aborted) return
      ack=packet.now
      skew=packet.now-Date.now()
      if (rev===packet.rev) continue
      state=packet
      render()
      rev=packet.rev
    } catch(e) {
      if (c.signal.aborted) return
      if (e.status===403) {reset(); return error(e)}
      notify('Восстанавливаем соединение…')
      await new Promise(resolve=>setTimeout(resolve,1500))
    }
  }
}

function name(i) {
  return `<strong style="color:${colors[i]}">${esc(state.players[i].name)}</strong>`
}
function roster(s) {
  return '<div class="roster" style="--seats:'+state.players.length+'">'+state.players.map((p,id)=>{
    if (!p) return '<div class="row empty"><div>'+icon('user')+'</div>Свободное место</div>'
    const dueling=['ask','reveal'].includes(s?.phase)
    const active=dueling ? s.duel.includes(id): s && s.actor===id && ['attack','pick'].includes(s.phase)
    const count=s?.owners.filter(x=>x===id).length
    const status=!p.online ? 'Нет связи' : p.bot?'Бот': id===seat.id?'Это ты':id===state.host?'Ведущий':'В сети'
    const out=s?.turn && !alive(s,id)
    const role=out ? 'Выбыл' : dueling && s.duel.includes(id) ? s.done.includes(id) ? 'Ответил' : 'Отвечает' : ''
    const capital=s && alive(s,id) ? `<small class="capital ${s.turn && count<=limit?'risk':''}">${icon('crown',14)} ${names[s.castles[id]]}</small>` : ''
    return `<div class="row ${active?'active':''} ${out?'out':''}" style="--p:${colors[id]}">
      ${avatar(p.avatar)}<div class="who"><b>${esc(p.name)}</b><small>${s && p.online ? icon('flag',15)+count+' · '+(role || status) : status}</small>${capital}</div>
      ${s?`<b class="pts">${p.points}</b>`:id===state.host ? icon('crown'):icon('check')}
    </div>`
  }).join('')+'</div>'
}
function lobby() {
  document.body.className='home waiting'
  warmAtlas()
  if (!scene.children.length || scene.dataset.game) menuScene()
  const ready=state.players.every(p=>p?.online)
  const host=seat.id===state.host
  const training=state.players.filter(p=>p?.bot).length===state.players.length-1
  panel.innerHTML=(training?'<h2>Тренировка</h2>':`<small>Код комнаты · ${state.players.filter(Boolean).length} из ${state.players.length}</small>
    ${btn('copy',seat.code+icon('copy'),'code')}${btn('link','Скопировать ссылку','ghost share')}`)+
    roster()+ (host ? `<button class="primary" data-action="start" ${ready?'':'disabled'}>${ready?'Начать игру':'Ждём игроков…'}</button>` :
    '<p class="wait">Ждём старта игры…</p>')+btn('leave','Выйти из комнаты')
  if (training && ready && host && previous!=='auto') {
    previous='auto'
    request('start').catch(error)
  }
}
function menuScene() {
  overlay.release?.()
  scene.inert=false
  scene.innerHTML=board()
  delete scene.dataset.game
  $('#stats').innerHTML=''
  overlay.innerHTML=''
}
function clock() {
  if (!state?.game?.until) return
  const left=Math.max(0,state.game.until-Date.now()+skew)
  for (const el of document.querySelectorAll('.clock')) {
    el.style.setProperty('--time',Math.min(1,left/state.game.duration))
    el.classList.toggle('urgent',left<4000)
    el.querySelector('b').textContent=Math.ceil(left/1000)
  }
}
setInterval(clock,100)
const timer='<div class="clock"><i></i><b></b></div>'
function render() {
  const s=state.game
  if (!s) return lobby()
  const aiming=['geo','spot'].includes(s.question?.type)
  document.body.className='playing '+s.phase+(aiming?' aiming':'')
  const same=previous===s.step
  previous=s.step
  const mine=seat.id===s.actor
  const opening=!s.turn
  const pick=s.phase==='pick'
  const over=s.phase==='end'
  const battle=['ask','reveal'].includes(s.phase)
  const highlighted=!mine ? [] : pick ? s.owners.flatMap((p,i)=>p<0 ? [i]:[]) : s.phase==='attack' ? targets(s,seat.id) : []
  if (!same) {
    overlay.release?.()
    scene.dataset.game='1'
    if (!battle) mapControls(s,highlighted)
    else {
      scene.inert=true
      if (!scene.children.length) scene.innerHTML=board(s)
      $('#stats').innerHTML=''
    }
    if (s.phase==='ask') {
      const history=read('three.seen',[])
      const seen=new Set(history.length>=s.question.total ? history.slice(-60) : history)
      seen.delete(s.question.id)
      seen.add(s.question.id)
      save('three.seen',[...seen])
    }
    beep(s.phase==='reveal'?s.result.winner===seat.id?855:290:s.phase==='ask'?540:390)
  }
  let title='',hint=''
  if (pick || s.phase==='attack') {
    title=mine ? (pick?'Выбери столицу':'Твоя атака') : 'Ходит '+name(s.actor)
    hint=mine ? (pick?'Выбери регион на карте или в списке и подтверди выбор.':'Выбери цель и подтверди атаку. Золотым отмечены доступные регионы.') :
      (pick?'Игрок выбирает столицу':'Игрок выбирает цель')
    if (s.turn && !alive(s,seat.id)) hint='Ты выбыл и наблюдаешь за игрой.'
  } else if (s.phase==='ready') title='Готовься к вопросу'
  else if (s.phase==='split') {title='Карта поделена'; hint='Первый ход у '+name(s.order[0])}
  else if (battle) {
    title=opening?'Высадка':names[s.target]
    const capital=s.castles.includes(s.target) || s.result?.eliminated!=null
    hint=opening?'Точность решает, кто выберет первым':name(s.duel[0])+' ⚔ '+name(s.duel[1])+'<br>'+(capital?'Битва за столицу':'На кону '+s.group.length*300+' очков')
  } else if (over) {
    title=s.winners.length>1?'Ничья':s.winners.includes(seat.id)?'Ты победил!':'Победитель'
    hint=s.winners.map(name).join(' · ')
  }
  const active=s.order?.filter(id=>alive(s,id))
  panel.innerHTML=`<div class="stage">${opening?'Старт игры':over?'Итоги игры':'Раунд '+Math.ceil(s.turn/s.castles.length)+' / '+rounds+'  ·  Ход '+(active.indexOf(s.actor)+1)+'/'+active.length}</div>
    <div class="action"><h2>${over?icon('crown',30):''}${title}</h2><p>${hint}</p>${!over && !battle?timer:''}</div>
    ${roster(s)}
    ${over ? state.host===seat.id ? btn('start','Сыграть ещё','primary'):'<p class="wait">Ждём реванша…</p>':''}
    ${btn('leave','Выйти из игры')}`
  if (battle && aiming) {
    if (!same) aimPanel(overlay,s,seat.id,{act,colors,name,esc,timer,icon})
    else if (s.phase==='ask' && s.done.includes(seat.id)) overlay.accept?.()
  } else if (battle && (!same || (s.done.includes(seat.id) && !$('#accepted')))) showQuestion(s)
  else if (!battle) overlay.innerHTML=''
  clock()
}

function showQuestion(s) {
  const {question:q,result:r}=s
  const spec=!s.duel.includes(seat.id)
  const done=s.done.includes(seat.id)
  const label={date:'Дата',number:'Число',year:'Год',choice:'Один из четырёх'}[q.type]
  let body
  if (r) {
    const ids=s.turn ? s.duel : s.order
    const result=!s.turn ? 'Порядок высадки' : r.eliminated!=null ? name(r.eliminated)+' теряет столицу и выбывает!' :
      r.winner<0 ? 'Без победителя' : name(r.winner)+(r.winner===s.actor?' · +'+s.group.length*300+' очков':' отбивает атаку!')
    body=`<h3 class="correct">${icon('check')}${fmt(r.answer)}</h3><h3>${result}</h3>`+
      ids.map(id=>{
        const a=r.ranked.find(t=>t.id===id)
        return `<div class="result">${name(id)}<b>${a?fmt(a.value):'—'}</b><small>${a?(a.ms/1000).toFixed(3).replace('.',',')+' с':''}</small></div>`
      }).join('')
  } else if (done) body='<h3 id="accepted">'+icon('check')+' Ответ принят</h3><p>Ждём остальных игроков…</p>'
  else {
    body=spec?'<p>Ты наблюдаешь за дуэлью</p>':''
    if (q.options) body+='<div class="options">'+q.options.map((a,i)=>`<button class="secondary" data-option="${i}" ${spec?'disabled':''}>${esc(a)}</button>`).join('')+'</div>'
    else if (!spec) {
      const date=q.type==='date'
      body+=`<form id="answer"><input required inputmode="numeric" maxlength="${date?10:q.type==='year'?4:9}" autocomplete="off" placeholder="${date?'ДД.ММ.ГГГГ':q.type==='year'?'ГГГГ':'Введи число'}" aria-label="${label}"><button type="submit" class="primary">Ответить</button></form>`
    }
  }
  overlay.innerHTML=`<article class="panel question"><small>${esc(q.topic)} · ${label}</small>${timer}
     <h2>${esc(q.text)}</h2>${body}</article>`
  const input=$('#answer input')
  if (!input) return
  if (matchMedia('(pointer:fine)').matches) input.focus({preventScroll:true})
  const date=q.type==='date'
  input.oninput=()=>{
    if (date) input.value=input.value.replace(/\D/g,'').slice(0,8).replace(/^(\d\d)(\d)/,'$1.$2').replace(/^(\d\d\.\d\d)(\d)/,'$1.$2')
    else input.value=input.value.replace(/\D/g,'')
  }
  $('#answer').onsubmit=e=>{
    e.preventDefault()
    let val=input.value
    if (date) {
      val=val.split('.').reverse().join('-')
      if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(val) || !Number.isFinite(Date.parse(val)) || new Date(val).toISOString().slice(0,10)!==val)
        return notify('Проверь дату. Формат ДД.ММ.ГГГГ')
    }
    if (q.type==='year' && !/^[1-9]\d{3}$/.test(val)) return notify('Введи четыре цифры года')
    act(val)
  }
}

let pending
async function act(value) {
  const step=state.game.step
  if (pending===step) return
  pending=step
  try {await request('act',{value,step});return true}
  catch(e) {if (step===state?.game?.step) error(e)}
  finally {pending=null}
}
function mapControls(s,available) {
  scene.inert=false
  const pick=s.phase==='pick'
  const controls=pick || s.phase==='attack' || s.phase==='end'
  scene.innerHTML=board(s,available)+(controls?`<div class="zoom">
    <button aria-label="Увеличить">+</button><button aria-label="Вся карта">1×</button><button aria-label="Уменьшить">−</button>
    </div><span id="regionLabel"></span>`:'')
  const stats=$('#stats')
  stats.innerHTML=available.length ? `<div class="choose">
    <select aria-label="Выбор региона"><option value="">Выбери регион</option>
    ${available.map(i=>`<option value="${i}">${s.castles.includes(i)?'♛ ':''}${names[i]}${pick?'':' · '+esc(state.players[s.owners[i]].name)}</option>`).join('')}</select>
    <button id="confirm" class="primary" disabled>${pick?'Занять':'Атаковать'}</button>
    <div id="preview"></div></div>`:''
  if (!controls) return
  const map=$('.map'), select=$('.choose select'), label=$('#regionLabel')
  let zoom=1, drag, moved=false
  const box=map.viewBox.baseVal
  function move(x,y) {
    box.x=Math.max(0,Math.min(900-box.width,x))
    box.y=Math.max(0,Math.min(600-box.height,y))
  }
  function scale(z) {
    const center=select?.value ? centers[+select.value] : [box.x+box.width/2,box.y+box.height/2]
    zoom=Math.min(8,Math.max(1,z))
    box.width=900/zoom
    box.height=600/zoom
    move(center[0]-box.width/2,center[1]-box.height/2)
    map.classList.toggle('magnified',zoom>1)
  }
  document.querySelectorAll('.zoom button').forEach((el,i)=>el.onclick=()=>scale([zoom*2,1,zoom/2][i]))
  function info(id) {
    if (id==null) {label.textContent=''; return}
    const i=+id, p=s.owners[i]
    label.textContent=names[i]+(p<0?'':' · '+state.players[p].name)+(s.castles.includes(i)?' · Столица':'')
  }
  function choose(id) {
    if (!select) return
    const ok=id!=null && id!=='' && available.includes(+id)
    const i=+id, bundle=!ok ? [] : pick ? [i] : campaign(s,i)
    $('#cluster').innerHTML=bundle.map(j=>`<use href="#r${j}"/>`).join('')
    select.value=ok?id:''
    $('#confirm').disabled=!ok
    $('#preview').textContent=!ok?'':pick?'Твоя столица · 1 000 очков':s.castles.includes(i)?
      'Столица! Победа выведет соперника из игры.':bundle.map(j=>names[j]).join(' · ')
    if (ok && zoom>1) scale(zoom)
  }
  if (select) {
    select.onchange=()=>choose(select.value)
    $('#confirm').onclick=()=>act(+select.value)
  }
  map.onpointerdown=e=>{
    moved=false
    if (zoom>1) drag=[e.clientX,e.clientY,box.x,box.y]
  }
  map.onpointermove=e=>{
    if (drag && e.buttons) {
      const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
      if (Math.hypot(dx,dy)>4) moved=true
      if (moved) {
        map.setPointerCapture(e.pointerId)
        const unit=map.getScreenCTM().a
        move(drag[2]-dx/unit,drag[3]-dy/unit)
        return
      }
    }
    info(e.target.dataset.region)
  }
  map.onpointerup=map.onpointercancel=()=>drag=null
  map.onpointerleave=()=>info()
  map.onclick=e=>{
    if (moved) return
    const id=e.target.dataset.region
    if (id==null) return
    info(id)
    if (e.target.dataset.land!=null) choose(id)
  }
  map.onkeydown=e=>{
    if (e.target.dataset.land!=null && ['Enter',' '].includes(e.key)) {e.preventDefault();choose(e.target.dataset.land)}
  }
}

async function copy(text) {
  try {await navigator.clipboard.writeText(text); notify('Скопировано')}
  catch {dialog('Скопируй приглашение','<input readonly value="'+esc(text)+'">'); modal.querySelector('input').select()}
}
document.addEventListener('click',async e=>{
  const el=e.target.closest('button')
  if (!el || el.disabled) return
  const {action,option}=el.dataset
  if (el.dataset.size) {
    save('three.size',size=Number(el.dataset.size))
    for (const b of document.querySelectorAll('[data-size]')) b.setAttribute('aria-pressed',String(b===el))
    return
  }

  if (option!=null) return act(state.game.question.options[+option])
  switch(action) {
    case 'close': return modal.close()
    case 'prev': case 'next':
      user.avatar=(user.avatar+(action==='next'?1:5))%6
      $('#hero').innerHTML=avatar(user.avatar)
      return beep(420)
    case 'join': rememberUser(); return menu(true)
    case 'back': rememberUser(); invite=''; history.replaceState(null,'',location.pathname); return menu()
    case 'practice': return enter(false,true)
    case 'copy': return copy(seat.code)
    case 'link': return copy(location.origin+location.pathname+'#room='+seat.code)
    case 'start': return request('start').catch(error)
    case 'leave':
      if (state.game && state.game.phase!=='end')
        return dialog('Выйти из игры?',`<p>${state.players.filter(p=>!p.bot).length===1?'Игра завершится.':'Твоё место займёт бот.'}</p>${btn('exit','Выйти','primary')}${btn('close','Остаться')}`)
    case 'exit':
      modal.close()
      controller?.abort()
      request('leave').catch(()=>{})
      return reset()
  }
})
if (seat) watch()
else menu(!!invite)
window.addEventListener('hashchange',()=>{
  const code=new URLSearchParams(location.hash.slice(1)).get('room')?.toUpperCase()
  if (!seat && /^[A-Z2-9]{8}$/.test(code)) {
    rememberUser()
    invite=code
    menu(true)
  }
})
