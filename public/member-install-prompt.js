(() => {
  if(location.origin!=='https://chms1clc.org'||!/^\/member\/?$/.test(location.pathname)||new URL(location.href).searchParams.get('install')!=='1')return
  let deferred=window.clcMemberInstallPrompt||null,busy=false,dialog,button,status
  const native=()=>typeof navigator.install==='function'
  function update(){if(button){button.disabled=busy||(!native()&&!deferred);if(!busy)status.textContent=native()||deferred?'点击「安装会员系统」，在浏览器弹窗中确认。':'浏览器尚未提供安装弹窗。你可以先继续使用会员系统。'}}
  function ready(event){event.preventDefault();deferred=event;update()}
  function done(){if(dialog?.open)dialog.close()}
  window.addEventListener('beforeinstallprompt',ready)
  window.addEventListener('appinstalled',done)
  function show(){
    if(document.querySelector('.member-install-dialog'))return
    dialog=document.createElement('dialog');if(!dialog.showModal)return
    dialog.className='legacy-member-update member-install-dialog'
    dialog.setAttribute('aria-labelledby','member-install-title')
    dialog.innerHTML='<h2 id="member-install-title">安装新版会员系统</h2><p>chms1clc.org</p><p role="status" aria-live="polite"></p><form method="dialog"><button type="submit">继续使用会员系统</button><button type="button" data-install>安装会员系统</button></form>'
    button=dialog.querySelector('[data-install]');status=dialog.querySelector('[role="status"]')
    button.addEventListener('click',async()=>{
      if(busy||(!native()&&!deferred))return
      busy=true;button.disabled=true;status.textContent='请在浏览器弹窗中确认安装。'
      try{
        if(native()){await navigator.install();done()}
        else{
          const event=deferred;deferred=null;window.clcMemberInstallPrompt=null
          window.dispatchEvent(new Event('member-install-consumed'))
          await event.prompt();const choice=await event.userChoice
          if(choice.outcome==='accepted'){done()}
          else status.textContent='安装已取消，你可以继续使用会员系统。'
        }
      }catch(error){status.textContent=error?.name==='AbortError'?'安装已取消，你可以继续使用会员系统。':'浏览器暂时无法打开安装弹窗，你可以继续使用会员系统。'}
      finally{busy=false;button.disabled=!native()&&!deferred}
    })
    dialog.addEventListener('close',()=>{
      const url=new URL(location.href);url.searchParams.delete('install');history.replaceState(history.state,'',url.href)
      window.removeEventListener('beforeinstallprompt',ready);window.removeEventListener('appinstalled',done)
      dialog.remove()
    },{once:true})
    document.body.append(dialog);update();dialog.showModal()
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});else show()
})()
