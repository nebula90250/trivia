import {regions} from './russia.js'

export const rounds=15, limit=9, maxCapture=4
// Имя, строка и столбец в исходном листе портретов (от 1), оружие.
export const champions=[
  ['Дрейвен',5,4,'axe'], ['Ренгар',9,7,'claw'], ['Катарина',7,4,'knife'],
  ['Юми',13,1,'book'], ['Лулу',7,11,'staff'], ['Нами',8,5,'tide'],
  ['Серафина',10,3,'star'], ['Сорака',3,1,'moon'], ['Ари',4,1,'orb'],
  ['Акали',4,2,'knife'], ['Джинкс',6,11,'gun'], ['Ясуо',12,11,'blade'],
  ['Люкс',8,1,'star'], ['Зед',3,7,'claw'], ['Эш',4,6,'bow'],
  ['Эзреаль',5,6,'orb'], ['Мисс Фортуна',8,3,'gun'], ['Тимо',11,5,'bow'],
  ['Ли Син',7,8,'orb'], ['Кейтлин',4,9,'gun'], ['Гарен',5,9,'blade'],
  ['Дариус',5,2,'axe'], ['Джин',6,10,'gun'], ['Вай',12,5,'claw'],
  ['Вейн',12,2,'bow'], ["Кай'Са",7,1,'orb'], ['Треш',18,5,'moon'],
  ['Блицкранк',17,11,'claw'], ['Виего',17,5,'blade'], ['Экко',5,5,'blade']
]
export const heroNames=champions.map(([name])=>name)
export const school=['Математика','Физика','Химия','Биология','История','География','Литература','Русский язык','Информатика','Английский язык','Астрономия','Обществознание']
export const names=regions.map(r=>r[0])
export const centers=regions.map(r=>r[1])
export const adjacent=regions.map(r=>r[2])
export const count=(s,id)=>s.owners.filter(p=>p===id).length
export const alive=(s,id)=>s.castles[id]>=0

// Остаток компенсирует последнему игроку очередность при выборе столицы.
export function quotas(size,last) {
  const q=Array(size).fill(Math.floor(centers.length/size))
  q[last]+=centers.length%size
  return q
}

export function targets(s,player) {
  if (!alive(s,player)) return []
  const locked=s.castles.filter((_,p)=>count(s,p)>limit)
  const front=adjacent.flatMap((links,i)=>s.owners[i]===player ? links : [])
  // Если единственный выход из анклава перекрыт защищённой столицей,
  // открываем доступ к следующему ряду регионов.
  const allowed=new Set()
  const visit=i=>{
    if (s.owners[i]===player || allowed.has(i)) return
    allowed.add(i)
    if (locked.includes(i)) adjacent[i].forEach(visit)
  }
  front.forEach(visit)
  return [...allowed].filter(i=>!locked.includes(i)).sort((a,b)=>a-b)
}

// Волну захвата останавливают границы соперника и любая столица.
export function campaign(s,target) {
  const group=[target]
  if (s.castles.includes(target)) return group
  const [x,y]=centers[target]
  const distance=i=>(x-centers[i][0])**2+(y-centers[i][1])**2
  while (group.length<maxCapture) {
    const next=group.flatMap(i=>adjacent[i]).filter(i=>s.owners[i]===s.owners[target] &&
      !s.castles.includes(i) && !group.includes(i)).sort((a,b)=>distance(a)-distance(b))[0]
    if (next==null) break
    group.push(next)
  }
  return group
}
