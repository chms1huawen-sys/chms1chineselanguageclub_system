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
      <p id="legacy-update-description">会员系统已迁移到 chms1clc.org。请用原有账号登入新版，再从手机菜单选择「安装会员系统」。确认新版能用后，就可以移除旧 App 图标。</p>
      <p>在自己的手机上，不用先退出旧版。若是共用手机并需要清除旧版登入状态，请先在旧版退出，再登入新版。移除图标不会登出。</p>
      <form method="dialog">
        <button type="submit" autofocus>稍后</button>
        <a href="https://chms1clc.org/member#/">前往新版</a>
      </form>
    `
    const remember = () => {
      try { sessionStorage.setItem(dismissal, '1') } catch { /* Dismissal still works. */ }
    }
    dialog.addEventListener('close', () => { remember(); dialog.remove() }, { once: true })
    dialog.querySelector('a').addEventListener('click', remember)
    document.body.append(dialog)
    dialog.showModal()
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show, { once: true })
  else show()
})()
