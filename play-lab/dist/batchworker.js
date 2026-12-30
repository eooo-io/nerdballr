importScripts('playbook.js','analysis.js','engine.js','batches.js')
onmessage=({data})=>{
 try{
   const result=Batches.run(data,n=>postMessage({n}))
   postMessage({result})
 }catch(e){postMessage({error:e.message})}
}
