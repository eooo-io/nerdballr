const guide=document.querySelector('#guide')
const choices=guide.querySelectorAll('button')
const entries=guide.querySelector('.entries')
for(const button of choices){
 button.onclick=()=>{
   for(const option of choices){
     option.setAttribute('aria-pressed',String(option===button))
     document.getElementById(option.getAttribute('aria-controls')).hidden=option!==button
   }
   entries.scrollTop=0
 }
}
guide.ontoggle=()=>{
 if(guide.open && run){stop();draw()}
}
document.addEventListener('pointerdown',event=>{
 if(!guide.contains(event.target))guide.open=false
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && guide.open){
   guide.open=false
   guide.querySelector('summary').focus()
 }
})
guide.addEventListener('focusout',event=>{
 if(event.relatedTarget && !guide.contains(event.relatedTarget))guide.open=false
})
