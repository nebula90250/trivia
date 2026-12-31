import {regions} from './russia.js'

export const rounds=15, limit=9, maxCapture=4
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
