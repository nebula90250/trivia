import {createServer} from 'node:http'
import {randomBytes,randomInt} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {serveMedia} from './media.js'
import {Match,score} from './game.js'
import {bank} from './questions.js'
import {heroNames} from './public/board.js'

const rooms = new Map()
const publicUrl=process.env.PUBLIC_URL?.trim()
const publicBase=publicUrl ? new URL(publicUrl) : null
if (publicBase) {
  if (!['http:','https:'].includes(publicBase.protocol) || publicBase.username || publicBase.password)
    throw Error('Укажи PUBLIC_URL с http:// или https:// и без пароля')
  publicBase.search=publicBase.hash=''
  publicBase.pathname=publicBase.pathname.replace(/(?:index\.html|\/*)$/,'').replace(/\/*$/,'/')
}
const latency=p=>p.samples.slice().sort((a,b)=>a-b)[Math.floor(p.samples.length/2)] || 0
const files = new Map()
for (const file of ['index.html','style.css','client.js','art.js','board.js','russia.js','aim.js','duel.js','battle.js','podium.js','outlines50.txt','borders.txt']) {
  const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : file.endsWith('.txt') ? 'text/plain' : 'text/javascript'
  const data=readFileSync(new URL('./public/'+file,import.meta.url))
  files.set('/'+file,{type,data,gzip:gzipSync(data)})
}
const portraits=readFileSync(new URL('./public/champions.png',import.meta.url))
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code = () => Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('')
const online = p => !!(p.bot || p.connected)
const current = room => room.game?.s
function broadcast(room) {
  // Уход игрока после финиша не убирает его с пьедестала остальных участников.
  if (current(room)?.phase==='end') room.finished ??= snapshot(room).players
  room.rev++
  for (const p of room.seats) p?.send?.()
}
function snapshot(room) {
  const s = current(room)
  const players = room.seats.map((p,id)=>p ? ({
    name:p.name,avatar:p.avatar,bot:!!p.bot,online:online(p),points:s ? score(s,id) : 0
  }) : room.finished?.[id] && {...room.finished[id],online:false,left:true})
  return {players,host:room.host,game:s}
}
function remove(room,id) {
  const p = room.seats[id]
  if (!p) return
  p.send?.(true)
  room.seats[id] = null
  if (room.host === id) room.host = room.seats.findIndex(t=>t && !t.bot)
  if (room.host < 0) {
    room.game?.stop()
    rooms.delete(room.code)
  } else broadcast(room)
}
// Держим один запрос на игрока до изменения состояния или проверки связи.
// Номер версии позволяет мгновенно догнать пропущенное между запросами.
function watch(room,p,b,res,reply) {
  if (p.sent && b.ack===p.sent)
    p.samples = [...p.samples.slice(-4),Math.min(400,Date.now()-p.sent)]
  p.send?.(true)
  const send = replaced=>{
    clearTimeout(timer)
    if (p.send!==send) return
    p.send=null
    if (replaced) return reply({error:'Игра открыта в другой вкладке.'},403)
    p.sent=Date.now()
    reply({now:p.sent,delay:Math.round(latency(p)/2),rev:room.rev,...(room.rev===b.rev ? {} : snapshot(room))})
  }
  const timer=setTimeout(send,p.samples.length<3 ? 600 : 8000)
  p.send=send
  res.on('close',()=>{
    clearTimeout(timer)
    if (p.send===send) p.send=null
  })
  if (!p.connected) {
    p.connected=true
    broadcast(room)
  } else if (room.rev!==b.rev) send()
}
function identity(body) {
  const name = typeof body.name === 'string' && body.name.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,'').trim()
  if (!name || name.length>18) return
  return {name,avatar:Number.isInteger(body.avatar) && heroNames[body.avatar] ? body.avatar : 0,
    token:randomBytes(20).toString('hex'),last:Date.now(),samples:[]}
}

function handle(b,res) {
  const reply = (data={},status=200) => {
    res.writeHead(status,{'Content-Type':'application/json'})
    res.end(JSON.stringify(data))
  }
  const fail = (error,status=400) => reply({error},status)
  let room = rooms.get(b.code)
  const id = b.id
  if (b.action==='create' || b.action==='join') {
    const p = identity(b)
    if (!p) return fail('Введи имя длиной до 18 символов.')
    if (b.action==='create') {
      if (rooms.size>=500) return fail('Сервер занят. Попробуй чуть позже.')
      let key = code()
      while (rooms.has(key)) key = code()
      const size=b.size??3
      if (![2,3,4,5].includes(size)) return fail('Выбери от 2 до 5 игроков.')
      room = {code:key,seats:Array(size).fill(null),host:0,used:new Set(),rev:0}
      if (b.practice) {
        for (let i=1;i<size;i++) {
          room.seats[i]={bot:true,name:['','Искра','Филин','Барс','Волна'][i],avatar:(p.avatar+i)%heroNames.length}
        }
      }
      rooms.set(key,room)
    }
    if (!room) return fail('Комната не найдена. Проверь код.')
    if (current(room)) return fail('В этой комнате уже идёт игра.')
    const seat = room.seats.indexOf(null)
    if (seat<0) return fail('Все места уже заняты.')
    if (room.seats.some(t=>t?.name.toLowerCase()===p.name.toLowerCase() && !t.bot))
      return fail('Такое имя уже занято.')
    while (room.seats.some(other=>other?.avatar===p.avatar)) p.avatar=(p.avatar+1)%heroNames.length
    room.seats[seat] = p
    if (Array.isArray(b.seen)) for (const n of b.seen) if (Number.isInteger(n) && bank[n]) room.used.add(n)
    broadcast(room)
    return reply({code:room.code,token:p.token,id:seat,base:publicBase?.href})
  }

  const p = Number.isInteger(id) && room?.seats[id]
  if (!p || p.bot || !b.token || p.token!==b.token) return fail('Комната закрыта или время ожидания истекло.',403)
  p.last = Date.now()
  if (b.action==='watch') return watch(room,p,b,res,reply)
  if (b.action==='hero') {
    if (current(room) || !Number.isInteger(b.avatar) || !heroNames[b.avatar]) return fail('Выбери героя в лобби.')
    if (room.seats.some(other=>other && other!==p && other.avatar===b.avatar)) return fail('Этот герой уже занят.')
    p.avatar=b.avatar
    broadcast(room)
  } else if (b.action==='leave') {
    if (!current(room) || current(room).phase==='end') {
      remove(room,id)
    } else {
      p.bot=true
      p.send?.(true)
      if (id===room.host) room.host=room.seats.findIndex(t=>!t.bot)
      if (room.host<0) remove(room,id)
      else { room.game.addBot(id); broadcast(room) }
    }
  } else if (b.action==='lobby' && id===room.host && current(room)?.phase==='end') {
    room.game=null
    room.finished=null
    broadcast(room)
  } else if (b.action==='start' && id===room.host && (!current(room) || current(room).phase==='end')) {
    if (!room.seats.every(t=>t && online(t))) return fail('Дождись подключения всех игроков.')
    const bots = room.seats.flatMap((t,i)=>t.bot ? [i]:[])
    room.finished=null
    room.game=new Match(room.used,bots,()=>broadcast(room),room.seats.length)
    room.game.start()
  } else if (b.action==='act') {
    if (b.step!==current(room)?.step || !room.game?.act(id,b.value,latency(p))) return fail('Действие недоступно.')
  }
  reply()
}

const server = createServer(async (req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  let path = req.url.split('?')[0]
  if (publicBase && publicBase.pathname!=='/') {
    const base=publicBase.pathname
    if (path===base.slice(0,-1)) return res.writeHead(308,{Location:base+req.url.slice(path.length)}).end()
    if (path.startsWith(base)) path=path.slice(base.length-1)
  }
  const link=path.match(/^\/(?:room|join)\/([A-Z2-9]{8})\/?$/i)
  if (link && req.method==='GET') return res.writeHead(302,{Location:(publicBase?.pathname || '/')+'?room='+link[1].toUpperCase()}).end()
  if ((req.method==='GET' || req.method==='HEAD') && path==='/champions.png') {
    res.writeHead(200,{'Content-Type':'image/png','Content-Length':portraits.length,'Cache-Control':'private, max-age=86400'})
    return res.end(portraits)
  }
  if (req.method==='GET' && serveMedia(path,res)) return
  const file=files.get(path==='/' ? '/index.html' : path)
  if ((req.method==='GET' || req.method==='HEAD') && file) {
    const compressed=/\bgzip\b/.test(req.headers['accept-encoding']||'')
    if (compressed) res.setHeader('Content-Encoding','gzip')
    res.writeHead(200,{'Content-Type':file.type+'; charset=utf-8','Vary':'Accept-Encoding'})
    return res.end(compressed ? file.gzip : file.data)
  }
  if (req.method!=='POST' || path!=='/api' || !req.headers['content-type']?.startsWith('application/json'))
    return res.writeHead(404).end()
  let raw=''
  try {
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw+=chunk
      if (raw.length>49152) return res.writeHead(413).end()
    }
    handle(JSON.parse(raw),res)
  } catch { if (!res.headersSent) res.writeHead(400); res.end() }
})

setInterval(()=>{
  for (const room of rooms.values()) {
    room.seats.forEach((p,i)=>{
      if (!p || p.bot) return
      const idle=Date.now()-p.last
      if (p.connected && idle>20000) {
        p.connected=false
        broadcast(room)
      }
      if (idle>45000 && (!current(room) || current(room).phase==='end')) {
        remove(room,i)
      }
    })
    if (!room.seats.some(p=>p && !p.bot && Date.now()-p.last<1200000)) {
      room.game?.stop()
      rooms.delete(room.code)
    }
  }
},8000).unref()
server.listen(Number(process.env.PORT || 3000),process.env.HOST || (process.env.PORT?'0.0.0.0':'127.0.0.1'),()=>{
  console.log('Три знамени · http://localhost:'+server.address().port+' · вопросов: '+bank.length)
})
