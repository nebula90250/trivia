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
for (const [topic,text,year] of rows('events')) add(topic,text,year,'year')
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
    add(isCapital ? 'Столицы':'Таблица Менделеева',text,answer,'choice',[answer,...distractors])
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
const maps = []
for (const file of ['cities','landmarks']) {
  for (const [topic,text,label,lat,lon] of rows(file)) {
    const q={id:bank.length,type:'geo',topic,text,label,answer:[Number(lon),Number(lat)]}
    maps.push(q)
    bank.push(q)
  }
}
const works=rows('artworks').map(([id,artist,title])=>({image:Number(id),artist,title}))
const gallery=JSON.parse(readFileSync(new URL('./data/gallery.json',import.meta.url),'utf8'))
for (const {image,aspect,spots} of gallery) {
  const {title,artist}=works.find(w=>w.image===image)
  spots.forEach((answer,i)=>{
    const q={id:bank.length,type:'spot',topic:'Галерея',text:'Где центр этого фрагмента?',
      label:artist+' · '+title,answer,aspect,image,clue:image+'_'+i}
    bank.push(q)
  })
}

// Дополняем колоду в конце, чтобы сохранить номера ранее сыгранных вопросов.
for (const file of ['eras','riddles']) {
  for (const [topic,text,...a] of rows(file)) add(topic,text,a[0],'choice',a)
}
for (const [topic,text,n] of rows('oscars')) add(topic,text,n)
for (const [topic,text,year] of rows('discoveries')) add(topic,text,year,'year')
function loadQuiz(file) {
  for (const [topic,text,answer,...rest] of rows(file)) {
    if (rest.length) add(topic,text,answer,'choice',[answer,...rest])
    else add(topic,text,answer,answer.length===4 && !file.startsWith('school-') ? 'year':'number')
  }
}
for (const file of ['music','sport','cinema','league']) loadQuiz(file)
// Свои схемы механики. Идентификаторы не содержат названия верного ответа.
for (const [diagram,text,...options] of rows('tactics')) {
  add('League of Legends',text,options[0],'choice',options)
  bank.at(-1).diagram=diagram
}

for (const file of ['games-history','games-play','games-hardware','games-terms',
  'school-russian','school-english','school-math','school-it','school-physics',
  'school-literature','school-chemistry','school-biology','school-social','school-geography']) loadQuiz(file)

// Для одного названия задаём только одно направление вопроса, чтобы не повторять факт.
const certain=artist=>!/^(Предположительно|Последователь)/.test(artist)
const authors=[...new Set(works.map(w=>w.artist).filter(certain))]
const avoid=[[1,42],[4,62],[6,13,46,78,80],[2,28],[7,8,21,31,38,49,57,71,75],[9,81],
  [11,69],[15,20],[23,29],[33,39,41,61,67,79],[36,48,55],[45,51,64,73],[76,78]]
for (const {image,artist,title} of works) {
  const label=artist+' · '+title
  const painting=(art,text,answer,options,extra={})=>{
    add('Живопись',text,answer,'choice',options)
    Object.assign(bank.at(-1),{art,image,label,...extra})
  }
  if (certain(artist)) {
    const others=shuffle(authors.filter(a=>a!==artist)).slice(0,3)
    painting('author','Кто написал эту картину?',artist,[artist,...others])
  }
  const others=shuffle(works.filter(w=>w.image!==image && !avoid.some(a=>a.includes(image)&&a.includes(w.image))))
  const grid=(art,text,extra)=>{
    const pictures=shuffle([image,...others.slice(0,3).map(w=>w.image)])
    const letters=['А','Б','В','Г']
    painting(art,text,letters[pictures.indexOf(image)],letters,{pictures,...extra})
  }
  if (image%2) painting('title','Как называется эта картина?',title,[title,...others.slice(0,3).map(w=>w.title)])
  else grid('find','Найди картину «'+title+'».')
  grid('fragment','На какой из четырёх картин есть этот фрагмент?',{fragment:image+'_'+Math.floor(Math.random()*4)})
}
for (const file of ['cinema-plots','cinema-cast','cinema-details']) loadQuiz(file)
for (const q of bank) if (q.topic==='Кино' && /«Оскар/.test(q.text)) q.topic='Оскар'
const filmMix=['Сюжет','Актёры','Детали фильма','Кино','Сюжет','Кино','Актёры','Детали фильма','Кино','Оскар']
const filmTopics=[...new Set(filmMix)]
const films=q=>[...(q.text+' '+q.answer).matchAll(/«([^»]+)»/g)]
  .map(m=>m[1].toLowerCase().replace(/ё/g,'е')).filter(title=>!title.startsWith('оскар'))

const groups={
  'Музыка':['Музыка'],
  'Кино':filmTopics,
  'Игры':['Игры'],
  'League of Legends':['League of Legends'],
  'Карта мира':['Города','Ориентир'],
  'Галерея':['Галерея'],
  'Живопись':['Живопись'],
  'Спорт':['Спорт'],
  'Культура':['Искусство','Архитектура','Мифология','Языки'],
  'Наука':['Наука','Физика','Химия','Медицина','Космос','Астрономия','Генетика','Человек','Биология'],
  'Техника':['Технологии','Транспорт','Техника','Изобретения'],
  'Предметы и быт':['Приборы','Предметы','Инструменты','Вокруг нас','Быт','Кухня','Календарь'],
  'Математика':['Математика','Римские числа','Скидки','На ходу','Геометрия','Логика','Время'],
  'Физика':['Физика','Меры'],
  'Химия':['Химия','Таблица Менделеева'],
  'Биология':['Насекомые','Растения','Животные','Биология','Зоология','Палеонтология','Генетика','Человек'],
  'История':['История','Древний мир','Средневековье','Новейшая история','Археология','Антропология'],
  'География':['География','Столицы','Земля','Россия','Океанология'],
  'Литература':['Литература'],
  'Русский язык':['Русский язык','Язык'],
  'Информатика':['Информатика'],
  'Английский язык':['Английский язык'],
  'Астрономия':['Космос','Астрономия'],
  'Обществознание':['Обществознание']
}
export const decks=Object.fromEntries(Object.entries(groups).map(([name,topics])=>[name,bank.filter(q=>topics.includes(q.topic))]))
if (new Set(Object.values(decks).flat()).size!==bank.length) throw Error('У вопроса нет темы')
function renew(used) {
  if (used.size<bank.length) return
  const recent=[...used].slice(-60)
  used.clear()
  for (const id of recent) used.add(id)
}
export function available(used) {
  renew(used)
  return Object.keys(decks).filter(k=>decks[k].some(q=>!used.has(q.id)))
}

export function draw(used,opening,category) {
  renew(used)
  const wanted=opening ? maps : decks[category] || bank
  let pool=wanted.filter(q=>!used.has(q.id))
  if (!pool.length) pool=bank.filter(q=>!used.has(q.id) && (!opening || q.type!=='choice'))
  if (!pool.length) pool=bank.filter(q=>!used.has(q.id))
  const history=[...used].map(i=>bank[i])
  const lastTopics=history.slice(-5).map(q=>q.topic)
  // Стараемся не давать подряд две задачи на один и тот же приём.
  const recent=new Set(history.filter(q=>q.image).slice(-12).map(q=>q.image))
  if (category==='Кино') {
    // Собственная очередь, другие темы и паузы между ходами её не сдвигают.
    const played=history.filter(q=>filmTopics.includes(q.topic))
    const normal=pool.filter(q=>q.topic!=='Оскар')
    const awards=pool.length-normal.length
    const slot=filmMix[played.length%filmMix.length]
    // Награды выходят раз в десять вопросов. Ближе к концу распределяем остаток
    // между другими форматами, иначе под конец остались бы только «Оскары».
    const ready=!played.slice(-3).some(q=>q.topic==='Оскар')
    const award=ready && (slot==='Оскар' || normal.length<=3*awards)
    const preferred=award?'Оскар':slot==='Оскар'?'Кино':slot
    const match=pool.filter(q=>q.topic===preferred)
    if (match.length) pool=match
    else if (normal.length) pool=normal
    const recentFilms=new Set(played.slice(-6).flatMap(films))
    const fresh=pool.filter(q=>!films(q).some(title=>recentFilms.has(title)))
    if (fresh.length) pool=fresh
  } else if (category==='Живопись') {
    const played=history.filter(q=>q.art)
    const preferred=['author','find','fragment','title','author','fragment'][played.length%6]
    const fresh=pool.filter(q=>!recent.has(q.image))
    if (fresh.length) pool=fresh
    const match=pool.filter(q=>q.art===preferred)
    if (match.length) pool=match
  } else if (category==='Математика') {
    const problems=pool.filter(q=>q.topic==='Математика')
    const tasks=pool.filter(q=>q.topic!=='Математика' && !lastTopics.includes(q.topic))
    if (problems.length && (Math.random()<.6 || !tasks.length)) pool=problems
    else if (tasks.length) pool=tasks
  } else {
    const mixed=pool.filter(q=>q.image ? !recent.has(q.image) : !lastTopics.includes(q.topic))
    if (mixed.length) pool=mixed
  }
  // В игре чередуем обычные вопросы и задания со схемой.
  if (category==='League of Legends' && !history.slice(-5).some(q=>q.diagram)) {
    const diagrams=pool.filter(q=>q.diagram)
    if (diagrams.length && (!history.some(q=>q.diagram) || Math.random()<.25)) pool=diagrams
  }
  const q=sample(pool)
  used.add(q.id)
  if (q.pictures) {
    // Не передаём клиенту номер верной картины до раскрытия результата.
    const {image,...item}=q
    const pictures=shuffle(q.pictures)
    return {...item,pictures,answer:q.options[pictures.indexOf(image)],total:bank.length}
  }
  return {...q,options:q.options && shuffle(q.options),total:bank.length}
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
  if (!(q.type === 'year' ? /^[1-9]\d{3}$/ : /^\d{1,9}$/).test(value)) return NaN
  return Math.abs(Number(value)-Number(q.answer))
}
