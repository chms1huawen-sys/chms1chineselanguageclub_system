(() => {
  const origin='https://chms1clc.org',web=origin+'/member#/',manifest=origin+'/manifest.json'
  if(location.origin!==origin&&location.hostname!=='127.0.0.1'&&location.hostname!=='localhost'){location.replace(origin+'/member-install.html');return}
  const button=document.querySelector('#install'),status=document.querySelector('#status'),steps=document.querySelector('#steps'),copy=document.querySelector('#copy')
  const ua=navigator.userAgent,ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),android=/Android/i.test(ua)
  const embedded=/FBAN|FBAV|Instagram|Line\/|MicroMessenger|WhatsApp|; wv\)/i.test(ua)
  let deferred=null,busy=false,installed=false
  const instructions=embedded
    ? ['请从当前应用的菜单选择「在浏览器中打开」，Android 使用 Chrome，iPhone 使用 Safari。','如果没有该选项，请复制新版网址，再粘贴到 Chrome／Safari。','在 Chrome 点击「⋮」→「安装应用」或「添加到主屏幕」；在 Safari 点击「分享」→「添加到主屏幕」。']
    : ios?['请使用 Safari 打开此页面。','点击浏览器的「分享」按钮，再选择「添加到主屏幕」。','确认添加后，从主屏幕图标打开，并用原账号登入。']
      : android?['在 Chrome 打开此页面。','点击右上角「⋮」，选择「安装应用」或「添加到主屏幕」；不同版本名称可能不同。','如果菜单没有安装选项，请先用网页版；可更新浏览器后再试。']
        : ['使用 Chrome 或 Edge 打开此页面。','在浏览器菜单中查找「安装应用」或「将此站点安装为应用」。','不安装也可直接使用网页版。']
  instructions.forEach(text=>{const li=document.createElement('li');li.textContent=text;steps.append(li)})
  copy.hidden=!embedded
  function available(){return !installed&&!busy&&!ios&&!embedded&&(typeof navigator.install==='function'||deferred)}
  function update(){button.hidden=!available();button.disabled=busy}
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;update();if(!installed)status.textContent='浏览器支持安装，点击「安装会员系统」即可打开确认框。'})
  window.addEventListener('appinstalled',()=>{installed=true;deferred=null;update();status.textContent='新版已安装，可以从主屏幕打开，或继续使用网页版。'})
  button.addEventListener('click',async()=>{
    if(busy||installed)return
    busy=true;button.disabled=true;status.textContent='请在浏览器弹窗中确认安装。'
    try{
      if(typeof navigator.install==='function'){
        await navigator.install({manifest});installed=true
        status.textContent='安装已完成，可以从主屏幕打开，或继续使用网页版。'
      }else if(deferred){
        const event=deferred;deferred=null;await event.prompt();const choice=await event.userChoice
        if(choice.outcome==='accepted'){status.textContent='安装请求已确认，请等待浏览器完成安装。'}
        else status.textContent='已取消安装。你仍可直接使用网页版，或按下方步骤稍后安装。'
      }
    }catch(error){status.textContent=error?.name==='AbortError'?'已取消安装。你仍可直接使用网页版。':'浏览器暂时无法直接安装，请按下方步骤操作，或直接使用网页版。'}
    finally{busy=false;update()}
  })
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(web);status.textContent='新版网址已复制，请粘贴到 Chrome／Safari 打开。'}catch{status.textContent='请手动复制此网址：'+web}})
  status.textContent=embedded?'请先用 Chrome／Safari 打开；不安装也能使用网页版。':ios?'iPhone 请按下方 Safari 步骤添加到主屏幕。':'可直接使用网页版；没有安装按钮时，请按下方浏览器菜单步骤操作。'
  update()
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/firebase-messaging-sw.js').catch(()=>{})
})()
