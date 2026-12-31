import {createReadStream,readFileSync} from 'node:fs'
import {pipeline} from 'node:stream'

// На старте читаем только смещения. Каждую картинку отдаём прямо с диска.
const images=new Map()
for (const pack of ['world-1','world-4','world-7','world-10','art']) {
  const index=JSON.parse(readFileSync(new URL('./data/'+pack+'.json',import.meta.url),'utf8'))
  const file=new URL('./data/'+pack+'.pack',import.meta.url)
  for (const [id,[start,length]] of Object.entries(index)) {
    images.set('/media/v1/'+pack+'/'+id+'.jpg',{file,start,length})
  }
}
export function serveMedia(path,res) {
  const item=images.get(path)
  if (!item) return false
  const {file,start,length}=item
  res.writeHead(200,{'Content-Type':'image/jpeg','Content-Length':length,
    'Cache-Control':'private, max-age=604800, immutable'})
  pipeline(createReadStream(file,{start,end:start+length-1}),res,()=>{})
  return true
}
