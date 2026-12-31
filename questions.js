import { readFileSync } from 'node:fs'

export function shuffle(items) {
  const copy = items.slice()
  for (let i = copy.length - 1; i>0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[j],copy[i]] = [copy[i],copy[j]]
  }
  return copy
}
export const sample = items => items[Math.floor(Math.random() * items.length)]
const rows = file => readFileSync(new URL('./data/' + file + '.txt',import.meta.url),'utf8')
  .trim().split(/\r?\n/).map(line => line.split('|'))

// Храним по одному идентификатору на факт, даже если можно спросить в обе стороны.
export const bank = []
function add(topic, text, answer, type = 'number', options) {
  bank.push({id:bank.length,topic,text,answer:String(answer),type,options})
}
for (const [topic,text,n] of rows('numbers')) add(topic,text,n)
for (const [topic,text,date] of rows('events')) add(topic,text,date,date.includes('-') ? 'date':'year')
for (const [topic,text,...a] of rows('quiz')) add(topic,text,a[0],'choice',a)

for (const file of ['capitals','elements']) {
  const table = rows(file)
  table.forEach(([a,b],i) => {
    const isCapital = file === 'capitals'
    const forward = Math.random() < .5
    const text = isCapital ? (forward ? 'Страна — '+a+'. Как называется её столица?' : b+' — столица какой страны?')
      : (forward ? 'Какой элемент обозначают символом '+a+'?' : 'Каким символом обозначают элемент «'+b+'»?')
    const pool = table.slice(Math.max(0,i-8),i+9).filter(row => row[0] !== a)
    const distractors = shuffle(pool).slice(0,3).map(row => row[+forward])
    const answer = forward ? b : a
    add(isCapital ? 'География':'Химия',text,answer,'choice',[answer,...distractors])
  })
}

// Небольшие задачи с вычисляемым ответом.
const roman = n => ['','X','XX','XXX','XL','L','LX','LXX','LXXX','XC'][Math.floor(n/10)]
  + ['','I','II','III','IV','V','VI','VII','VIII','IX'][n%10]
for (let i=0; i<32; i++) {
  const a = i + 12, b = 3 + (i*7)%17, n = 5 * (i+3), p = 10*(1+i%8)
  add('Римские числа','Какое число записано римскими цифрами '+roman(3*i+5)+'?',3*i+5)
  add('Скидки','Книга за '+(10*n)+' ₽ подешевела на '+p+' %. Сколько рублей она стоит теперь?',10*n - n*p/10)
  add('На ходу','Велосипедист едет со скоростью '+(3*a)+' км/ч. Сколько километров он проедет за '+(20*b)+' минут?',a*b)
  add('Геометрия','Периметр прямоугольника — '+(2*a+2*b)+' см, одна сторона — '+b+' см. Чему равна площадь в см²?',a*b)
  add('Логика','На встрече '+a+' человек. Каждый пожал руку каждому другому один раз. Сколько было рукопожатий?',a*(a-1)/2)
  add('Время','Фильм начался в '+(10+i%10)+':'+(10+i)+' и закончился в '+(12+i%10)+':'+(b+10)+'. Сколько минут он шёл?',120+b-i)
}
const classic = bank.slice()
const maps = []
for (const file of ['cities','landmarks']) {
  for (const [topic,text,label,lat,lon] of rows(file)) {
    const q={id:bank.length,type:'geo',topic,text,label,answer:[Number(lon),Number(lat)]}
    maps.push(q)
    bank.push(q)
  }
}
const art = []
const gallery=JSON.parse(readFileSync(new URL('./data/gallery.json',import.meta.url),'utf8'))
for (const {image,aspect,title,artist,spots} of gallery) {
  spots.forEach((answer,i)=>{
    const q={id:bank.length,type:'spot',topic:'Галерея',text:'Где центр этого фрагмента?',
      label:artist+' · '+title,answer,aspect,image,clue:image+'_'+i}
    art.push(q)
    bank.push(q)
  })
}

// Дополняем колоду в конце, чтобы сохранить номера ранее сыгранных вопросов.
const nextId=bank.length
for (const file of ['eras','riddles']) {
  for (const [topic,text,...a] of rows(file)) add(topic,text,a[0],'choice',a)
}
for (const [topic,text,n] of rows('oscars')) add(topic,text,n)
for (const [topic,text,year] of rows('discoveries')) add(topic,text,year,'year')
const featured=bank.slice(nextId)

export function draw(used, opening, turn=0) {
  if (used.size===bank.length) {
    const recent = [...used].slice(-60)
    used.clear()
    for (const id of recent) used.add(id)
  }
  // Цикл из 11 ходов не привязывает тип задания к одному игроку.
  const slot=turn%11
  const wanted=opening || [3,6,9].includes(slot) ? maps : slot===2 ? art :
    slot===1 || slot===7 ? featured : classic
  let pool=wanted.filter(q=>!used.has(q.id))
  if (!pool.length) pool=bank.filter(q=>!used.has(q.id) && (!opening || q.type!=='choice'))
  if (!pool.length) pool=bank.filter(q=>!used.has(q.id))
  const history=[...used].map(i=>bank[i])
  const lastTopics=history.slice(-6).map(q=>q.topic)
  const recent=new Set(history.filter(q=>q.image).slice(-12).map(q=>q.image))
  const mixed = pool.filter(q => q.image ? !recent.has(q.image) : !lastTopics.includes(q.topic))
  const q = sample(mixed.length ? mixed : pool)
  used.add(q.id)
  const month=q.type==='geo' ? (opening ? 7 : sample([1,4,7,10])) : undefined
  return {...q,month,options:q.options && shuffle(q.options),total:bank.length}
}

export function distance(q, value) {
  if (q.type==='geo' || q.type==='spot') {
    if (!Array.isArray(value) || value.length!==2 || !value.every(Number.isFinite)) return NaN
    const [x,y]=value,[u,v]=q.answer
    if (q.type==='spot') {
      if (x<0 || x>1 || y<0 || y>1) return NaN
      // Точность до 0,01 % диагонали. Не решаем исход по долям пикселя.
      return Math.round(10000*Math.hypot((x-u)*q.aspect,y-v)/Math.hypot(q.aspect,1))/100
    }
    if (Math.abs(x)>180 || Math.abs(y)>90) return NaN
    // Дуга большого круга в километрах, включая переход через 180-й меридиан.
    const rad=Math.PI/180
    const h=Math.sin((v-y)*rad/2)**2 + Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((u-x)*rad/2)**2
    return Math.round(12742*Math.asin(Math.sqrt(Math.min(1,h)))*1000)/1000
  }
  if (typeof value !== 'string') return NaN
  if (q.type === 'choice') return q.options.includes(value) ? (value === q.answer ? 0 : Infinity) : NaN
  if (q.type === 'date') {
    const ms = Date.parse(value)
    if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(ms) ||
        new Date(ms).toISOString().slice(0,10) !== value) return NaN
    return Math.abs(ms - Date.parse(q.answer)) / 86400000
  }
  if (!(q.type === 'year' ? /^[1-9]\d{3}$/ : /^\d{1,9}$/).test(value)) return NaN
  return Math.abs(Number(value)-Number(q.answer))
}
