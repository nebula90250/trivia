import test from 'node:test'
import assert from 'node:assert/strict'
import {bank,draw,distance} from './questions.js'
import {Match,score} from './game.js'
import {campaign,count,targets,limit,rounds} from './public/board.js'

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
    draw(seen,before%46===0,before%46)
    assert.equal(seen.size,before+1)
  }
  assert.equal(seen.size,bank.length)
  draw(seen,true)
  assert.equal(seen.size,61)
})

test('Через 180-й меридиан, високосный год и пределы изображения',()=>{
  assert(Math.abs(distance({type:'geo',answer:[179.9,0]},[-179.9,0])-22.239)<.01)
  assert.equal(distance({type:'date',answer:'2024-03-01'},'2024-02-28'),2)
  assert(Number.isNaN(distance({type:'date',answer:'2024-03-01'},'2023-02-29')))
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
  for (const p of match.s.order) assert(match.act(p,[57,37,29,54][p]))
  match.advance()
  return match
}

test('Одинаковая точность, поправка на задержку и запрет второго ответа',t=>{
  const m=open(3),s=m.s
  t.after(()=>m.stop())
  m.act(s.actor,m.valid()[0])
  m.q={type:'year',answer:'1900'}
  s.until=Date.now()+s.duration-3000
  assert(m.act(s.duel[0],'1899',30))
  assert(!m.act(s.duel[0],'1900',30))
  assert(m.act(s.duel[1],'1901',390))
  assert.equal(s.result.winner,s.duel[1])
})

for (const n of [2,3,4]) {
  test(n+' игрока, 15 раундов с удержанием границ',t=>{
    const m=open(n),s=m.s
    t.after(()=>m.stop())
    const before=s.owners.slice()
    for (const p of s.order) {
      const expected=Math.floor(81/n)+(p===s.order.at(-1)?81%n:0)
      assert.equal(count(s,p),expected)
      assert.equal(score(s,p),700+300*expected)
    }
    for (let i=0;i<rounds*n;i++) {
      assert.equal(s.actor,s.order[i%n])
      assert(m.act(s.actor,m.valid()[0]))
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
  })

  test(n+' игрока, взятие столицы и досрочная победа',t=>{
    const m=open(n),s=m.s,leader=s.order[0]
    t.after(()=>m.stop())
    while(s.phase!=='end') {
      const choices=targets(s,s.actor)
      const weight=i=>s.castles.includes(i)?100:campaign(s,i).length
      const target=choices.sort((a,b)=>weight(b)-weight(a))[0]
      const loser=s.owners[target]
      const castle=s.castles.includes(target)
      if (castle) assert(count(s,loser)<=limit)
      assert(m.act(s.actor,target))
      assert(s.group.length>=1 && s.group.length<=4)
      if (s.duel.includes(leader)) assert(m.act(leader,m.q.answer))
      m.advance()
      if (castle && s.actor===leader) {
        assert.equal(score(s,loser),0)
        assert.equal(count(s,loser),0)
        assert.equal(s.result.eliminated,loser)
      }
      m.advance()
    }
    assert.equal(count(s,leader),81)
    assert.deepEqual(s.winners,[leader])
  })
}
