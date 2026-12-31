import {results} from './duel.js'
const source=(pack,id)=>'media/v1/'+pack+'/'+id+'.jpg'
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const fixed=(n,k=1)=>n.toLocaleString('ru-RU',{maximumFractionDigits:k})
// Крупнейший слой снимков — 16 × 8 фрагментов. Дальше увеличиваем его на экране.
const maxTileLevel=4
let outlines
export function warmAtlas() {
  if (outlines) return
  const path=file=>fetch(file).then(r=>{if(!r.ok) throw Error(file);return r.text()}).then(s=>new Path2D(s))
  outlines=Promise.all([path('outlines50.txt'),path('borders.txt')]).catch(()=>null)
  const base=new Image()
  base.src=source('world-7','0_0_0')
}

export function aimPanel(root,s,me,{act,colors,name,esc,timer,icon}) {
  const {question:q,result:r}=s, geo=q.type==='geo', aspect=geo?2:q.aspect
  const toUnit=([x,y])=>geo?[(180+x)/360,(90-y)/180]:[x,y]
  const toValue=([x,y])=>geo?[360*x-180,90-180*y]:[x,y]
  const viewer=!s.duel.includes(me), submitted=s.done.includes(me)
  const interactive=!r && !viewer && !submitted
  const title=geo?'Карта мира':'Найди фрагмент'
  let status=viewer?'Ты наблюдаешь за дуэлью':submitted?'Ответ принят':geo?'Поставь метку на карте':'Отметь центр фрагмента'
  root.innerHTML=`<article class="panel aim">
    <div class="aimTop"><div><small>${title}</small>
      <h2>${esc(q.text)}</h2></div>
      ${geo?'<div class="layers"><button data-mode="land" aria-pressed="true">Спутник</button><button data-mode="lines" aria-pressed="false">Контуры</button></div>':`<img class="clue" alt="Фрагмент картины" src="${source('art',q.clue)}">`}
    </div>
    ${timer}
    <div class="picture" style="--aspect:${aspect}">
      <canvas tabindex="0" aria-label="${geo?'Карта мира':'Картина'}. Стрелки перемещают метку, плюс и минус меняют масштаб."></canvas>
      <div class="magnify"><button aria-label="Приблизить">+</button><button aria-label="Исходный масштаб">1×</button><button aria-label="Отдалить">−</button></div>
    </div>
    <div class="aimAction" ${r?'hidden':''}>
      <span class="aimStatus">${status}</span>
      ${interactive?'<button class="primary" id="pinAnswer" disabled>Ответить</button>':''}
    </div>
    ${r?`<div class="aimSolution">${icon('star',18)}<span>${esc(r.label)}</span></div>
           ${results(s,{name,esc})}`:''}
  </article>`
  const canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false})
  const send=root.querySelector('#pinAnswer'), info=root.querySelector('.aimStatus')
  const artPath=id=>source('art',q.image+'_'+id)
  const pack='world-7'
  let linesOnly=false
  const cache=new Map(), pointers=new Map()
  let x=.5,y=.5,z=1,pin=null,drag,frame,outline,busy=false,closed=false,level=0,tileTimer,loading=0
  const max=geo?32:6
  const requestPaint=()=>{if (!closed && !frame) frame=requestAnimationFrame(draw)}
  function image(url) {
    if (!cache.has(url)) {
      // Оставляем свободные соединения для передачи ответов и обновлений.
      if (loading>=3) return null
      loading++
      const img=new Image()
      img.decoding='async'
      img.fetchPriority=url===baseUrl?'high':'low'
      img.onload=()=>{loading--;requestPaint()}
      img.onerror=()=>{
        if (closed) return
        if (!img.retried) {img.retried=true;setTimeout(()=>{if(!closed) img.src=url},650)}
        else {loading--;requestPaint()}
      }
      img.src=url
      if (cache.size>=42) cache.delete([...cache.keys()][1])
      cache.set(url,img)
    }
    const a=cache.get(url)
    return a.complete && a.naturalWidth ? a : null
  }
  if (geo) {
    warmAtlas()
    const modes=root.querySelectorAll('[data-mode]')
    modes.forEach(b=>{
      b.disabled=true
      b.onclick=()=>{
        linesOnly=b.dataset.mode==='lines'
        for (const el of modes) el.setAttribute('aria-pressed',String(b===el))
        requestPaint()
      }
    })
    outlines.then(p=>{
      if (closed) return
      outline=p
      for (const el of modes) el.disabled=!p
      requestPaint()
    })
  }
  const baseUrl=geo ? source(pack,'0_0_0') : artPath('s')
  image(baseUrl)
  const observer=new ResizeObserver(requestPaint)
  observer.observe(canvas)
  root.release=()=>{
    closed=true
    observer.disconnect()
    clearTimeout(tileTimer)
    cancelAnimationFrame(frame)
    for (const img of cache.values()) if (!img.complete) img.removeAttribute('src')
    cache.clear()
    root.accept=null
    root.release=null
  }
  root.accept=()=>{
    busy=true
    if (send) send.hidden=true
    info.id='accepted'
    info.textContent='Ответ принят · ждём остальных'
  }
  if (submitted && !r) root.accept()
  function constrain() {
    x=clamp(x,.5/z,1-.5/z)
    y=clamp(y,.5/z,1-.5/z)
    requestPaint()
  }
  function refine() {
    clearTimeout(tileTimer)
    tileTimer=setTimeout(()=>{
      level=geo ? clamp(Math.round(Math.log2(canvas.width*z/640)),0,maxTileLevel) : 1
      requestPaint()
    },110)
  }
  function zoom(next,u=.5,v=.5) {
    next=clamp(next,1,max)
    x+=(u-.5)*(1/z-1/next)
    y+=(v-.5)*(1/z-1/next)
    z=next
    constrain()
    refine()
  }
  function draw() {
    frame=null
    const ratio=Math.min(2,window.devicePixelRatio || 1)
    const w=canvas.clientWidth,h=canvas.clientHeight
    if (!w || !h) return
    const W=Math.round(w*ratio),H=Math.round(h*ratio)
    if (canvas.width!==W||canvas.height!==H) {
      canvas.width=W;canvas.height=H
      refine()
    }
    ctx.setTransform(ratio,0,0,ratio,0,0)
    const water=ctx.createLinearGradient(0,0,0,h)
    water.addColorStop(0,'#1c496d')
    water.addColorStop(.5,'#155979')
    water.addColorStop(1,'#163556')
    ctx.fillStyle=water
    ctx.fillRect(0,0,w,h)
    const l=.5-x*z,t=.5-y*z
    const base=image(baseUrl)
    if (base && !linesOnly) ctx.drawImage(base,l*w,t*h,z*w,z*h)
    if (geo) {
      if (!linesOnly && level && level-Math.log2(W*z/640)<1.1) {
        const cols=2**level,rows=cols/2
        for(let i=Math.max(0,Math.floor(-l*cols/z));i<Math.min(cols,(1-l)*cols/z);i++)
          for(let j=Math.max(0,Math.floor(-t*rows/z));j<Math.min(rows,(1-t)*rows/z);j++) {
            const tile=image(source(pack,level+'_'+i+'_'+j))
            if (tile) ctx.drawImage(tile,(l+i*z/cols)*w,(t+j*z/rows)*h,z*w/cols+.35,z*h/rows+.35)
          }
      }
      if (outline) {
        ctx.save()
        ctx.translate(l*w,t*h)
        ctx.scale(z*w/10800,z*h/5400)
        const [coast,borders]=outline
        const unit=10800/(w*z)
        if (!base || linesOnly) {
          ctx.fillStyle='#68b7a3'
          ctx.fill(coast,'evenodd')
        } else {
          ctx.fillStyle='rgba(104,198,147,.11)'
          ctx.fill(coast,'evenodd')
        }
        ctx.lineJoin=ctx.lineCap='round'
        function stroke(path,color,n) {
          ctx.strokeStyle=color
          ctx.lineWidth=n*unit
          ctx.stroke(path)
        }
        stroke(coast,linesOnly?'#c3f6e8':'rgba(172,239,255,.82)',z>2?1.1:.7)
        stroke(borders,'rgba(9,24,44,.89)',z>2?3.1:2.1)
        stroke(borders,'#fff1c8',z>2?1.5:1)
        ctx.restore()
      }
    } else if (level && (z>1.1 || W>700)) {
      const high=image(artPath('l'))
      if (high) ctx.drawImage(high,l*w,t*h,z*w,z*h)
    }
    const point=([a,b])=>[(l+a*z)*w,(t+b*z)*h]
    function dot(pos,color,star=false) {
      const [a,b]=point(pos)
      ctx.save()
      ctx.translate(a,b)
      ctx.beginPath()
      if (star) {
        for(let i=0;i<10;i++){
          const angle=i*Math.PI/5-Math.PI/2, radius=i%2 ? 5.2 : 12
          ctx.lineTo(radius*Math.cos(angle),radius*Math.sin(angle))
        }
        ctx.closePath()
      } else ctx.arc(0,0,6.5,0,Math.PI*2)
      ctx.lineWidth=5;ctx.strokeStyle='#071b34';ctx.stroke()
      ctx.fillStyle=color;ctx.fill()
      ctx.lineWidth=1.6;ctx.strokeStyle='white';ctx.stroke()
      ctx.restore()
    }
    if (r) {
      const goal=toUnit(r.answer)
      for (const a of r.ranked) {
        ctx.save()
        ctx.setLineDash([4,3]);ctx.lineWidth=1.8;ctx.strokeStyle=colors[a.id]
        ctx.beginPath();ctx.moveTo(...point(toUnit(a.value)));ctx.lineTo(...point(goal));ctx.stroke()
        ctx.restore()
      }
      for(const a of r.ranked) dot(toUnit(a.value),colors[a.id])
      dot(goal,'#ffcb36',true)
    } else if (pin) dot(pin,colors[me])
  }
  function place(a,b) {
    if (!interactive || busy) return
    pin=[clamp(a,0,1),clamp(b,0,1)]
    send.disabled=false
    const [lon,lat]=toValue(pin)
    info.textContent=geo ? fixed(Math.abs(lat))+'° '+(lat>=0?'с.':'ю.')+' ш. · '+fixed(Math.abs(lon))+'° '+(lon>=0?'в.':'з.')+' д.' : 'Метку можно переместить'
    requestPaint()
  }
  function coords(e) {
    const rect=canvas.getBoundingClientRect()
    return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height]
  }
  function separation() {
    const [[a,b],[c,d]]=[...pointers.values()]
    return Math.hypot((a-c)*aspect,b-d)
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    const [a,b]=coords(e)
    pointers.set(e.pointerId,[a,b])
    drag={a,b,x,y,z,moved:pointers.size>1,dist:pointers.size===2?separation():0}
  }
  canvas.onpointermove=e=>{
    if (!drag || !pointers.has(e.pointerId)) return
    const [a,b]=coords(e)
    pointers.set(e.pointerId,[a,b])
    if (pointers.size===2 && drag.dist) {
      const [p,f]=[...pointers.values()]
      zoom(drag.z*separation()/drag.dist,(p[0]+f[0])/2,(p[1]+f[1])/2)
    } else if(pointers.size===1) {
      if (Math.hypot((drag.a-a)*canvas.clientWidth,(drag.b-b)*canvas.clientHeight)>5) drag.moved=true
      if (drag.moved) {x=drag.x+(drag.a-a)/z;y=drag.y+(drag.b-b)/z;constrain()}
    }
  }
  canvas.onpointerup=canvas.onpointercancel=e=>{
    pointers.delete(e.pointerId)
    if (drag && !drag.moved && e.type==='pointerup') {
      const [a,b]=coords(e)
      place(x+(a-.5)/z,y+(b-.5)/z)
    }
    drag=null
  }
  canvas.onwheel=e=>{e.preventDefault();zoom(z*(e.deltaY<0?1.35:1/1.35),...coords(e))}
  canvas.onkeydown=e=>{
    if (e.key==='+' || e.key==='-') zoom(z*(e.key==='+'?2:.5))
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      const [a,b]=pin || [x,y], step=(e.shiftKey?.05:.01)/z
      place(a+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),b+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')))
      if(pin){[x,y]=pin;constrain()}
    }
  }
  root.querySelectorAll('.magnify button').forEach((el,i)=>el.onclick=()=>{
    zoom([z*2,1,z/2][i])
    if (pin && i===0) {[x,y]=pin;constrain()}
  })
  if (send) send.onclick=async()=>{
    if(!pin || busy) return
    busy=send.disabled=true
    if (!await act(toValue(pin))) busy=send.disabled=false
  }
  if (r) {
    const positions=[toUnit(r.answer),...r.ranked.map(a=>toUnit(a.value))]
    const xs=positions.map(p=>p[0]),ys=positions.map(p=>p[1])
    const span=a=>Math.max(...a)-Math.min(...a)
    z=clamp(.78/Math.max(.05,span(xs),span(ys)),1,geo?12:2)
    x=(Math.min(...xs)+Math.max(...xs))/2
    y=(Math.min(...ys)+Math.max(...ys))/2
    constrain()
  }
  requestPaint()
}
