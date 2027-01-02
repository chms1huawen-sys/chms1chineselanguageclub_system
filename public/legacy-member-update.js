(() => {
  if (location.origin !== 'https://chms1chineselanguageclubsystem.vercel.app' ||
      !/^\/member\/?$/.test(location.pathname)) return

  const dismissal = 'clc-legacy-migration-dismissed'
  const show = () => {
    try { if (sessionStorage.getItem(dismissal)) return } catch { /* Storage is optional. */ }
    if (document.querySelector('.legacy-member-update')) return

    const dialog = document.createElement('dialog')
    if (!dialog.showModal) return
    dialog.className = 'legacy-member-update'
    dialog.setAttribute('aria-labelledby', 'legacy-update-title')
    dialog.setAttribute('aria-describedby', 'legacy-update-description')
    // The notice contains no dynamic HTML or account information.
    dialog.innerHTML = `
      <h2 id="legacy-update-title">更新版本</h2>
      <p id="legacy-update-description">会员系统已迁移到 chms1clc.org。点击「前往新版」可安装新版；浏览器不支持时会显示安装指引。也可以直接使用网页版，以原账号登入。确认新版能用后，就可以移除旧 App 图标。</p>
      <p>在自己的手机上，不用先退出旧版。若是共用手机并需要清除旧版登入状态，请先在旧版退出，再登入新版。移除图标不会登出。</p>
      <form method="dialog">
        <button type="submit" autofocus>稍后</button>
        <a href="https://chms1clc.org/member-install.html">前往新版</a>
      </form>
      <p role="status" hidden></p>
    `
    const remember = () => {
      try { sessionStorage.setItem(dismissal, '1') } catch { /* Dismissal still works. */ }
    }
    dialog.addEventListener('close', () => { remember(); dialog.remove() }, { once: true })
    const link=dialog.querySelector('a'),status=dialog.querySelector('[role="status"]')
    let busy=false,nativeAvailable=true
    link.addEventListener('click',async event=>{
      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
      if(busy){event.preventDefault();return}
      if(!nativeAvailable||typeof navigator.install!=='function'){remember();return}
      event.preventDefault();busy=true;link.setAttribute('aria-disabled','true')
      status.hidden=false;status.textContent='请在浏览器弹窗中确认安装；取消不会影响账号。'
      try{
        await navigator.install({manifest:'https://chms1clc.org/manifest.json'})
        remember();location.assign('https://chms1clc.org/member#/')
      }catch(error){
        if(error?.name==='AbortError'){
          status.textContent='安装已取消，你仍可前往新版使用网页版或查看安装指引。'
          link.href='https://chms1clc.org/member-install.html'
          nativeAvailable=false
        }else{remember();location.assign('https://chms1clc.org/member-install.html')}
      }finally{busy=false;link.removeAttribute('aria-disabled')}
    })
    document.body.append(dialog)
    dialog.showModal()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show, { once: true })
  else show()
})()
