import test from 'node:test'
import assert from 'node:assert/strict'
import {bank,draw,distance,decks,available} from './questions.js'
import {Match,score} from './game.js'
import {campaign,count,targets,adjacent,rounds,heroNames,school} from './public/board.js'
import {topicPanel} from './public/duel.js'
import {board,heroes} from './public/art.js'
import {fighter} from './public/battle.js'
import {podium} from './public/podium.js'

test('30 чемпионов с разными портретами и оружием в бою',()=>{
  assert.equal(new Set(heroes).size,30)
  assert.equal(new Set(heroNames).size,30)
  for (const name of ['Дрейвен','Ренгар','Катарина','Юми','Лулу','Нами','Серафина','Сорака']) {
    assert(heroNames.includes(name))
  }
  for (const [avatar,portrait] of heroes.entries()) {
    const body=fighter({avatar},avatar%5)
    assert(body.includes(portrait))
    assert(!body.includes('undefined'))
  }
})

test('Пьедестал для двоих и для пятерых с общим третьим местом',()=>{
  for(const ranks of [[1,2],[1,2,3,3,5]]) {
    const players=ranks.map((_,i)=>({avatar:i,name:heroNames[i],points:1000}))
    const standings=ranks.map((rank,id)=>({id,rank}))
    const html=podium({standings,winners:[0],castles:ranks},players,0,String)
    for (const {id,rank} of standings) assert.equal(html.includes('data-player="'+id+'"'),rank<=3)
    assert.equal(html.match(/class="victor"/g).length,1)
  }
})

test('Все портреты и цвета карты доступны с момента высадки',()=>{
  assert.equal(heroes.length,heroNames.length)
  const s={owners:Array(81).fill(-1),castles:Array(5).fill(-1)}
  assert(!board(s).includes('undefined'))
  s.owners=s.owners.map((_,i)=>i%5)
  assert(!board(s).includes('undefined'))
})

test('Полная колода без повторов и корректность эталонных ответов',()=>{
  const seen=new Set(),texts=new Set()
  for (const q of bank) {
    const key=q.art ? q.art+'-'+q.image : q.clue ?? q.text.toLowerCase().trim()
    assert(!texts.has(key),key)
    texts.add(key)
    assert.equal(distance(q,q.answer),0,q.text)
    if (q.options) {
      assert.equal(q.options.length,4)
      assert.equal(new Set(q.options).size,4,q.text)
    }
    const before=seen.size
    draw(seen,before%46===0)
    assert.equal(seen.size,before+1)
  }
  assert.equal(seen.size,bank.length)
  draw(seen,true)
  assert.equal(seen.size,61)
})

test('Через 180-й меридиан, только год и пределы изображения',()=>{
  assert(Math.abs(distance({type:'geo',answer:[179.9,0]},[-179.9,0])-22.239)<.01)
  assert.equal(distance({type:'year',answer:'2024'},'2023'),1)
  assert(Number.isNaN(distance({type:'year',answer:'2024'},'2023-02-28')))
  assert(!bank.some(q=>q.type==='date'))
  assert(Number.isNaN(distance({type:'spot',answer:[0,0],aspect:2},[0,1.1])))
  const spot={type:'spot',answer:[.2,.2],aspect:2}
  assert.equal(distance(spot,[.5,.5]),distance(spot,[.50001,.5]))
})

function open(n) {
  const match=new Match(new Set(),[],()=>{},n)
  match.start()
  match.advance()
  assert(!('answer' in match.s.question))
  assert(!('label' in match.s.question))
  const [lon,lat]=match.q.answer
  for (let i=0;i<n;i++) assert(match.act(i,[lon,lat+(lat>0?-i:i)]))
  match.advance()
  for (const p of match.s.order) assert(match.act(p,[57,37,29,54,10][p]))
  match.advance()
  return match
}

test('Отдельные школьные и игровые темы, задания без повторов',()=>{
  const topics=available(new Set())
  const panel=topicPanel({topics},'')
  assert(!panel.includes('undefined'))
  for (const topic of [...school,'Игры','League of Legends']) {
    assert(topics.includes(topic))
    assert(panel.includes('data-topic="'+topic+'"'))
    assert(decks[topic].length>=50,topic)
    const seen=new Set()
    for (let i=0;i<50;i++) {
      const q=draw(seen,false,topic)
      assert(decks[topic].some(item=>item.id===q.id))
      assert.equal(seen.size,i+1)
    }
  }
  assert(decks['Игры'].every(q=>q.topic==='Игры'))
  assert(decks['League of Legends'].every(q=>q.topic==='League of Legends'))
})

test('Выбор темы доступен только атакующему. Вопрос следует за выбором территории',t=>{
  for (const topic of available(new Set())) {
    const m=open(3),s=m.s
    t.after(()=>m.stop())
    assert.equal(s.phase,'topic')
    assert(!m.act(s.order[1],topic))
    assert(!m.act(s.actor,5))
    assert(m.act(s.actor,topic))
    assert.equal(s.phase,'attack')
    assert(!s.question)
    assert(m.act(s.actor,m.valid()[0]))
    assert.equal(s.phase,'charge')
    assert(!s.question)
    m.advance()
    assert(decks[topic].some(q=>q.id===s.question.id))
    assert(!('answer' in s.question))
    assert(!('label' in s.question))
  }
})

test('Одинаковая точность, поправка на задержку и запрет второго ответа',t=>{
  const m=open(3),s=m.s
  t.after(()=>m.stop())
  m.act(s.actor,'История')
  m.act(s.actor,m.valid()[0])
  m.advance()
  m.q={type:'year',answer:'1900'}
  s.until=Date.now()+s.duration-3000
  assert(m.act(s.duel[0],'1899',30))
  assert(!m.act(s.duel[0],'1900',30))
  assert(m.act(s.duel[1],'1901',390))
  assert.equal(s.result.winner,s.duel[1])
})

test('Одинаковые очки и победы дают общее место с пропуском следующего',t=>{
  const m=open(3),s=m.s
  t.after(()=>m.stop())
  s.wins=[3,7,7]
  m.finish()
  assert.deepEqual(s.winners,[1,2])
  assert.deepEqual(s.standings,[{id:1,rank:1},{id:2,rank:1},{id:0,rank:3}])
})

test('При потере двух столиц за один раунд выше тот, кто выбыл позже',t=>{
  const m=open(3),s=m.s
  t.after(()=>m.stop())
  s.castles=[2,10,13]
  s.owners.fill(1)
  s.owners[2]=0
  s.owners[13]=2
  s.wins[2]=12
  s.turn=3*(rounds-1)+1
  for (const target of [13,2]) {
    assert(m.act(s.actor,'Случайная'))
    assert(m.act(s.actor,target))
    m.advance()
    completeBattle(m,s.actor)
  }
  assert.equal(s.phase,'end')
  assert.deepEqual(s.outRound,[rounds,null,rounds])
  assert.deepEqual(s.standings,[{id:1,rank:1},{id:0,rank:2},{id:2,rank:3}])
})

for (const n of [2,3,4,5]) {
  test(n+(n===5?' игроков':' игрока')+' — 15 раундов с удержанием границ',t=>{
    const m=open(n),s=m.s
    t.after(()=>m.stop())
    const before=s.owners.slice()
    for (const p of s.order) {
      const expected=Math.floor(81/n)+(p===s.order.at(-1)?81%n:0)
      assert.equal(count(s,p),expected)
      assert.equal(score(s,p),700+300*expected)
    }
    for (let i=0;i<rounds*n;i++) {
      assert.equal(s.phase,'topic')
      m.advance()
      assert.equal(s.phase,'attack')
      assert.equal(s.actor,s.order[i%n])
      assert(m.act(s.actor,m.valid()[0]))
      m.advance()
      assert.equal(s.duel.length,2)
      const other=s.order.find(p=>!s.duel.includes(p))
      if (other!=null) assert(!m.act(other,m.q.answer))
      completeBattle(m,n===3 ? -1 : s.duel[1])
    }
    assert.equal(s.phase,'end')
    assert.deepEqual(s.owners,before)
    assert.deepEqual(s.winners,n===3?s.order:[s.order.at(-1)])
    assert.deepEqual(s.outRound,Array(n).fill(null))
    assert.deepEqual(s.standings.map(p=>p.id).sort(),s.order.slice().sort())
    assert.deepEqual(s.standings.filter(p=>p.rank===1).map(p=>p.id),s.winners)
  })

  test(n+(n===5?' игроков':' игрока')+' — взятие столицы и досрочная победа',t=>{
    const m=open(n),s=m.s,leader=s.order[0]
    t.after(()=>m.stop())
    const eliminated=[],outRound=Array(n).fill(null)
    while(s.phase!=='end') {
      assert(m.act(s.actor,'Случайная'))
      const choices=targets(s,s.actor)
      const weight=i=>s.castles.includes(i)?100:campaign(s,i).length
      const target=choices.sort((a,b)=>weight(b)-weight(a))[0]
      const loser=s.owners[target]
      const castle=s.castles.includes(target)
      if (castle) assert(adjacent[target].some(i=>s.owners[i]===s.actor))
      assert(m.act(s.actor,target))
      m.advance()
      assert(s.group.length>=1 && s.group.length<=4)
      const won=castle && s.actor===leader
      completeBattle(m,s.duel.includes(leader)?leader:-1)
      if (won) {
        eliminated.push(loser)
        outRound[loser]=Math.ceil(s.turn/n)
        assert.equal(score(s,loser),0)
        assert.equal(count(s,loser),0)
      }
    }
    assert.equal(count(s,leader),81)
    assert.deepEqual(s.winners,[leader])
    assert.deepEqual(s.outRound,outRound)
    assert.deepEqual(s.standings,[leader,...eliminated.reverse()].map((id,i)=>({id,rank:i+1})))
  })
}

function completeBattle(m,winner) {
  const s=m.s
  for (let k=0;k<2;k++) {
    if (s.phase==='topic') {
      assert.equal(s.chooser,s.duel[1])
      assert(m.act(s.chooser,'Случайная'))
    }
    assert.equal(s.phase,'ask')
    if (winner>=0) assert(m.act(winner,m.q.answer))
    m.advance()
    assert.equal(s.result.winner,winner)
    const more=s.siege && !s.siege.finished && !s.siege.abandoned
    m.advance()
    if (!more) return
  }
  assert.fail('Серия не завершилась после двух побед')
}

function siege(t){
  const m=open(3),s=m.s
  t.after(()=>m.stop())
  const [a,d,c]=s.order
  const at=s.castles[d]
  s.owners[adjacent[at].find(i=>!s.castles.includes(i))]=a
  assert(count(s,d)>9)
  assert(targets(s,a).includes(at))
  assert(m.act(a,'Кино'))
  const far=targets(s,a)
  assert(far.every(j=>adjacent[j].some(i=>s.owners[i]===a)))
  assert(m.act(a,at))
  assert.deepEqual(s.siege.score,[0,0])
  assert.equal(s.phase,'charge')
  m.advance()
  return {m,s,a,d,c}
}
for(const scores of ['AA','DD','ADA','ADD','DAD','DAA']){
  test('Штурм с границы · '+scores,t=>{
    const {m,s,a,d,c}=siege(t)
    const owners=s.owners.slice(),turn=s.turn,topics=new Set()
    for (const [i,side] of [...scores].entries()) {
      if(i===1){
        assert.equal(s.phase,'topic')
        assert.equal(s.chooser,d)
        assert(!m.act(a,'Музыка'))
        assert(!m.act(d,'Кино'))
        assert(m.act(d,'Музыка'))
      }
      assert.equal(s.phase,'ask')
      assert.equal(s.siege.number,i+1)
      assert(!topics.has(s.category))
      topics.add(s.category)
      assert(!m.act(c,m.q.answer))
      assert(m.act(side==='A'?a:d,m.q.answer))
      m.advance()
      assert.equal(s.turn,turn)
      assert.equal(s.phase,'reveal')
      if(i<scores.length-1) {
        assert.deepEqual(s.owners,owners)
        assert.equal(s.wins[a]+s.wins[d],0)
        m.advance()
      }
    }
    assert(s.siege.finished)
    assert.equal(s.wins[a]+s.wins[d],1)
    if(scores.endsWith('A')) {
      assert.equal(s.result.eliminated,d)
      assert.equal(s.wins[a],1)
      assert.deepEqual(s.owners,owners.map(x=>x===d?a:x))
      assert.equal(score(s,d),0)
      assert.equal(score(s,a),1000+300*(count(s,a)-1))
    } else {
      assert.equal(s.wins[d],1)
      assert.deepEqual(s.owners,owners)
    }
    m.advance()
    assert(!s.siege)
    assert.equal(s.phase,'topic')
    assert.equal(s.actor,scores.endsWith('A')?c:d)
  })
}
test('Две ошибки заменяют вопрос, два пропуска прекращают штурм',t=>{
  const {m,s,a,d}=siege(t)
  const owners=s.owners.slice(),id=m.q.id
  const wrong=m.q.options.find(x=>x!==m.q.answer)
  assert(m.act(a,wrong))
  assert(m.act(d,wrong))
  assert.deepEqual(s.siege.score,[0,0])
  m.advance()
  assert.equal(s.phase,'ask')
  assert.notEqual(m.q.id,id)
  assert.equal(s.siege.number,1)
  m.advance()
  assert(s.siege.abandoned)
  m.advance()
  assert.equal(s.actor,d)
  assert.deepEqual(s.owners,owners)
})
test('Личный лимит, общая пауза и случайный выбор',t=>{
  const m=open(2),s=m.s
  t.after(()=>m.stop())
  for(let i=0;i<10;i++) {
    if(i===0 || i===4) assert(m.act(s.actor,'Кино'))
    else {
      if(i<=8) {
        assert(!m.act(s.actor,'Кино'))
        assert.equal(s.locks.Кино,(i===6 || i===8)?'Лимит':'Пауза · '+(4-i%4))
      }
      assert(m.act(s.actor,'Случайная'))
      if (i<9) assert.notEqual(s.category,'Кино')
    }
    assert(m.act(s.actor,m.valid().find(j=>!s.castles.includes(j))))
    m.advance()
    completeBattle(m,-1)
  }
})
test('На сотню кино-вопросов только десять наград, начало с трёх новых форматов',()=>{
  const seen=new Set(), types=[]
  for(let i=0;i<100;i++){
    const q=draw(seen,false,'Кино')
    types.push(q.topic)
    assert.equal(q.topic==='Оскар',(i+1)%10===0)
  }
  assert.deepEqual(types.slice(0,3),['Сюжет','Актёры','Детали фильма'])
  assert.equal(seen.size,100)
})
test('Галерея и живопись разделены, четыре механики с настоящими изображениями',()=>{
  const seen=new Set(),modes=new Set()
  assert(decks.Галерея.every(q=>q.type==='spot'))
  for (let i=0;i<decks.Живопись.length;i++) {
    const q=draw(seen,false,'Живопись')
    assert.equal(q.type,'choice')
    assert(q.label)
    modes.add(q.art)
    if(q.art==='author') assert(![1,7,76].includes(q.image))
    if (q.pictures) {
      assert(!q.image)
      assert.equal(new Set(q.pictures).size,4)
      assert.equal(q.pictures[q.options.indexOf(q.answer)],bank[q.id].image)
    }
    if (i===3) assert.equal(modes.size,4)
  }
  assert.equal(seen.size,decks.Живопись.length)
})

test('В конце полной киноколоды не скапливаются вопросы о наградах',()=>{
  const seen=new Set()
  let previous=-4
  for (let i=0;i<decks.Кино.length;i++){
    const q=draw(seen,false,'Кино')
    if (q.topic==='Оскар') {
      assert(i-previous>=4,'два вопроса о наградах слишком близко на шаге '+i)
      previous=i
    }
  }
  assert.equal(seen.size,decks.Кино.length)
})
