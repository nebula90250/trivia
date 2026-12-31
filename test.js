import test from 'node:test'
import assert from 'node:assert/strict'
import {bank,draw,distance,decks,available} from './questions.js'
import {Match,score} from './game.js'
import {campaign,count,targets,limit,rounds,heroNames,school} from './public/board.js'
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
    const key=q.clue ?? q.text.toLowerCase().trim()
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
    assert(m.act(s.actor,m.q.answer))
    m.advance()
    m.advance()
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
      if (n!==3) assert(m.act(s.duel[1],m.q.answer))
      m.advance()
      assert.equal(s.result.winner,n===3 ? -1 : s.duel[1])
      m.advance()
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
      if (castle) assert(count(s,loser)<=limit)
      assert(m.act(s.actor,target))
      m.advance()
      assert(s.group.length>=1 && s.group.length<=4)
      if (s.duel.includes(leader)) assert(m.act(leader,m.q.answer))
      m.advance()
      if (castle && s.actor===leader) {
        eliminated.push(loser)
        outRound[loser]=Math.ceil(s.turn/n)
        assert.equal(score(s,loser),0)
        assert.equal(count(s,loser),0)
        assert.equal(s.result.eliminated,loser)
      }
      m.advance()
    }
    assert.equal(count(s,leader),81)
    assert.deepEqual(s.winners,[leader])
    assert.deepEqual(s.outRound,outRound)
    assert.deepEqual(s.standings,[leader,...eliminated.reverse()].map((id,i)=>({id,rank:i+1})))
  })
}
