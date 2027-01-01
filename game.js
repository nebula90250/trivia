import {rounds,topicLimit,topicPause,centers,adjacent,targets,campaign,alive,count,quotas} from './public/board.js'
import {draw,distance,sample,shuffle,available} from './questions.js'

// Сначала считаем число переходов до столицы, затем учитываем расстояние на карте.
function costs(start) {
  const d=centers.map(()=>Infinity), queue=[start]
  d[start]=0
  for (const i of queue) for (const j of adjacent[i]) if (d[j]===Infinity) {
    d[j]=d[i]+1
    queue.push(j)
  }
  const [a,b]=centers[start]
  return centers.map(([x,y],i)=>d[i]+Math.hypot(x-a,y-b)/300)
}

// Столицы закреплены сразу. Остальные регионы по умолчанию у последнего
// игрока. Минимизируем стоимость их передачи, заполняя квоты остальных.
export function divide(castles,last=castles.length-1) {
  const quota=quotas(castles.length,last), prices=castles.map(costs)
  const players=castles.map((_,p)=>p).filter(p=>p!==last)
  const owners=centers.map((_,i)=>castles.indexOf(i))
  const free=owners.flatMap((p,i)=>p<0 ? [i] : [])
  // Счётчик от 0 до квоты минус столица на игрока. Максимум 16⁴ = 65 536 состояний.
  let size=1
  const step=castles.map(()=>0)
  for (const p of players) { step[p]=size; size*=quota[p] }
  const best=new Float64Array(size).fill(Infinity), prev=new Float64Array(size), choices=[]
  best[0]=0
  for (const i of free) {
    const choice=new Uint8Array(size).fill(last)
    prev.set(best)
    for (const p of players) {
      const shift=step[p], block=quota[p]*shift, diff=prices[p][i]-prices[last][i]
      // В каждом блоке пропускаем состояния, где квота p уже заполнена.
      for (let end=block;end<=size;end+=block) {
        for (let k=end-block+shift;k<end;k++) {
          const total=prev[k-shift]+diff
          if (total<best[k]) { best[k]=total; choice[k]=p }
        }
      }
    }
    choices.push(choice)
  }
  let n=size-1
  for (const i of free.reverse()) {
    owners[i]=choices.pop()[n]
    n-=step[owners[i]]
  }
  return owners
}

export function score(s,p) {
  return alive(s,p) ? 1000+300*(count(s,p)-1) : 0
}

function guess(q) {
  const noise=()=>2*Math.random()-1
  if (q.type==='geo') {
    const [lon,lat]=q.answer
    return [(lon+8*noise()+540)%360-180,Math.max(-90,Math.min(90,lat+4*noise()))]
  }
  if (q.type==='spot') return q.answer.map(v=>Math.max(0,Math.min(1,v+.07*noise())))
  if (q.options) return Math.random()<.42 ? q.answer : sample(q.options)
  if (Math.random()<.18) return q.answer
  const factor = noise()
  const spread = q.type === 'year' ? 45 : Math.max(4,Number(q.answer)*.35)
  return String(Math.min(999999999,Math.max(q.type === 'year' ? 1000 : 0,Math.round(Number(q.answer)+factor*spread))))
}

export class Match {
  constructor(used, bots, update, size=3) {
    if (![2,3,4,5].includes(size)) throw new RangeError('Требуется от 2 до 5 игроков')
    this.used = used
    this.bots = bots
    this.update = update
    this.s = {phase:'ready',turn:0,owners:centers.map(()=>-1),castles:Array(size).fill(-1),wins:Array(size).fill(0),step:0}
    this.outTurns = Array(size).fill(0)
    this.picks=Array.from({length:size},()=>new Map())
    this.recent=[]
    this.timers = []
  }
  stop() { this.timers.forEach(clearTimeout); this.timers = [] }
  addBot(id) {
    if (this.bots.includes(id)) return
    this.bots.push(id)
    this.scheduleBot(id)
  }
  scheduleBot(id) {
    const s=this.s
    const delay=(fn,ms)=>this.timers.push(setTimeout(fn,Math.min(ms,(s.until-Date.now())/2)))
    if (s.phase==='ask' && s.duel.includes(id) && !s.done.includes(id))
      delay(()=>this.act(id,guess(this.q)),3200+Math.random()*6300)
    if (s.phase==='topic' ? id===s.chooser : ['pick','attack'].includes(s.phase) && id===s.actor)
      delay(()=>this.advance(),850+Math.random()*850)
  }
  // На каждую фазу — один дедлайн и только необходимые действия ботов.
  phase(phase,ms=0) {
    this.stop()
    const s = this.s
    Object.assign(s,{phase,step:s.step+1,until:ms ? Date.now()+ms : 0,duration:ms})
    if (ms) this.timers.push(setTimeout(()=>this.advance(),ms))
    for (const id of this.bots) this.scheduleBot(id)
    this.update()
  }
  start() { this.phase('ready',2200) }
  charge(target) {
    const s=this.s
    s.target=target
    s.group=campaign(s,target)
    s.duel=[s.actor,s.owners[target]]
    if (s.castles.includes(target)) s.siege={score:[0,0],number:1}
    s.done=[]
    this.phase('charge',2800)
  }
  ask(target) {
    const s = this.s
    const first = target == null
    s.target = first ? null : target
    s.group = first ? [] : campaign(s,target)
    s.duel = first ? s.castles.map((_,i)=>i) : [s.actor,s.owners[target]]
    this.q = draw(this.used,first,s.category)
    const {answer,label,...question} = this.q
    s.question = question
    s.done = []
    this.answers = []
    const readingTime=question.text.length>105 ? 23000 : 16000
    this.phase('ask',question.art ? 24000 : ({geo:30000,spot:22000})[question.type] || readingTime)
  }
  act(id,value,ping=0) {
    const s = this.s
    const now = Date.now()
    if (now >= s.until) return false
    if (s.phase === 'ask') {
      if (!s.duel.includes(id) || s.done.includes(id)) return false
      const delta = distance(this.q,value)
      if (Number.isNaN(delta)) return false
      // Пакет с вопросом идёт к игроку, ответ — обратно. Оба пути вместе ≈ RTT.
      const elapsed=now - (s.until-s.duration)
      const ms = Math.max(1, elapsed - Math.min(ping,Math.floor(elapsed*.8)))
      this.answers.push({id,value,delta,ms})
      s.done.push(id)
      if (s.done.length === s.duel.length) this.reveal()
      else this.update()
    } else if (id === (s.phase==='topic'?s.chooser:s.actor) && this.valid().includes(value)) {
      if (s.phase==='topic') this.select(value)
      else if (s.phase==='pick') this.pick(value)
      else this.charge(value)
    } else return false
    return true
  }
  offer(id,automatic=false) {
    const s=this.s, counter=this.picks[id]
    const all=available(this.used)
    const free=all.filter(t=>(counter.get(t)||0)<topicLimit)
    // На последних вопросах колоды укорачиваем паузу, если иначе выбор невозможен.
    const options=free.length ? free : all
    const blocked=this.recent.slice()
    while (blocked.length && options.every(t=>blocked.includes(t))) blocked.shift()
    s.topics=options.filter(t=>!blocked.includes(t))
    s.chooser=id
    if (automatic || !free.length) return this.select('Случайная',automatic)
    s.catalog=all
    s.locks=Object.fromEntries(all.filter(t=>!s.topics.includes(t)).map(t=>[t,
      !free.includes(t) ? 'Лимит' : 'Пауза · '+(topicPause-blocked.length+blocked.indexOf(t)+1)]))
    this.phase('topic',s.siege?12000:18000)
  }
  select(value,automatic=false) {
    const s=this.s
    s.category=value==='Случайная' ? sample(s.topics) : value
    if (!automatic) {
      const picks=this.picks[s.chooser]
      picks.set(s.category,(picks.get(s.category)||0)+1)
    }
    this.recent=[...this.recent,s.category].slice(-topicPause)
    delete s.topics
    delete s.catalog
    delete s.locks
    delete s.chooser
    if (s.siege) return this.ask(s.target)
    this.phase('attack',20000)
  }
  valid() {
    const s = this.s
    if (s.phase==='topic') return [...s.topics,'Случайная']
    if (s.phase==='pick') return s.owners.flatMap((p,i)=>p<0 ? [i] : [])
    return s.phase==='attack' ? targets(s,s.actor) : []
  }
  reveal() {
    const s = this.s
    const ranked = shuffle(this.answers).sort((a,b)=>a.delta-b.delta || a.ms-b.ms)
    const winner = Number.isFinite(ranked[0]?.delta) ? ranked[0].id : -1
    s.result = {winner,ranked,answer:this.q.answer,label:this.q.label}
    if (!s.turn) {
      s.order = [...ranked.map(a=>a.id),...shuffle(s.duel.filter(p=>!s.done.includes(p)))]
    } else if (s.siege) {
      const series=s.siege
      if (winner>=0) series.score[s.duel.indexOf(winner)]++
      if (series.score.includes(2)) {
        series.finished=true
        s.wins[winner]++
        if (winner===s.actor) {
          const defender=s.duel[1]
          s.result.eliminated=defender
          s.result.regions=count(s,defender)
          this.outTurns[defender]=s.turn
          s.castles[defender]=-1
          s.owners=s.owners.map(p=>p===defender ? winner : p)
        }
      } else if (!ranked.length) {
        // Оба отключились или пропустили вопрос. Не оставляем комнату в бесконечном бою.
        series.abandoned=true
      }
    } else if (winner>=0) {
      s.wins[winner]++
      if (winner===s.actor) for (const i of s.group) s.owners[i]=winner
    }
    this.phase('reveal',this.q.type==='geo' || this.q.type==='spot' ? 9000 : 7200)
  }
  pick(i) {
    const s = this.s
    s.castles[s.actor] = i
    s.owners[i] = s.actor
    const next = s.order[s.order.indexOf(s.actor)+1]
    if (next != null) {
      s.actor = next
      this.phase('pick',25000)
    } else {
      s.owners = divide(s.castles,s.actor)
      this.phase('split',3500)
    }
  }
  finish() {
    const s=this.s
    // У выбывших ноль очков. Их места определяет точный ход потери столицы.
    const compare=(a,b)=>score(s,b)-score(s,a) || this.outTurns[b]-this.outTurns[a] || s.wins[b]-s.wins[a]
    let rank=0
    s.standings=s.order.slice().sort(compare).map((id,i,ids)=>{
      if (!i || compare(ids[i-1],id)) rank=i+1
      return {id,rank}
    })
    s.winners=s.standings.filter(p=>p.rank===1).map(p=>p.id)
    s.outRound=this.outTurns.map(turn=>turn ? Math.ceil(turn/s.order.length) : null)
    this.phase('end')
  }
  advance() {
    const s = this.s
    switch (s.phase) {
      case 'ready': return this.ask()
      case 'ask': return this.reveal()
      case 'topic': return this.select('Случайная')
      case 'attack': return this.charge(sample(this.valid()))
      case 'charge': return this.ask(s.target)
      case 'pick': return this.pick(sample(this.valid()))
      case 'reveal': {
        const repeat=s.result.winner<0
        delete s.result
        delete s.question
        if (s.siege) {
          if (!s.siege.finished && !s.siege.abandoned) {
            if (!repeat) s.siege.number++
            delete s.category
            return this.offer(s.duel[1],repeat || s.siege.number===3)
          }
          delete s.siege
        }
        if (!s.turn) {
          s.actor = s.order[0]
          return this.phase('pick',25000)
        }
        break
      }
    }
    const size=s.order.length, conquered=s.castles.filter(i=>i>=0).length===1
    while (!conquered && s.turn<rounds*size && !alive(s,s.order[s.turn%size])) s.turn++
    if (conquered || s.turn >= rounds*size) return this.finish()
    s.actor = s.order[s.turn++ % size]
    delete s.category
    this.offer(s.actor)
  }
}
