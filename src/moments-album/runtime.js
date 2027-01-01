import { gsap } from 'gsap'
import { PageFlip } from 'page-flip'
import pageFlipCss from 'page-flip/src/Style/stPageFlip.css?raw'
import '@fontsource/lxgw-wenkai/400.css'
import './font.css'
import inlineCss from './inline.css?raw'
import { momentsAlbumDefault } from '../utils/momentsAlbumDefault.js'
import { ANNUAL_ALBUM_PARTS, normalizeAnnualAlbums, validAlbumYear } from '../utils/annualAlbumDesign.js'
import asset0 from './assets/front.webp'
import asset1 from './assets/binding.webp'
import asset2 from './assets/cloth.webp'
import asset3 from './assets/paper.webp'
import asset4 from './assets/team.webp'
import asset5 from './assets/year.webp'
import asset6 from './assets/cloud.webp'
import asset7 from './assets/left-landscape.webp'
import asset8 from './assets/right-hill.webp'
import asset9 from './assets/marks.webp'
import asset10 from './assets/trio.webp'
import asset11 from './assets/lace.webp'
import asset12 from './assets/crown-clean.png'
import asset13 from './assets/ledge.webp'
import asset14 from './assets/alcove.webp'
import asset15 from './assets/draw.wav'
import asset16 from './assets/open.wav'
import asset17 from './assets/turn1.wav'
import asset18 from './assets/turn2.wav'
import asset19 from './assets/turn3.wav'
import asset20 from './assets/close.wav'
import asset21 from './assets/seat.wav'
const assets={"front.webp":asset0,"binding.webp":asset1,"cloth.webp":asset2,"paper.webp":asset3,"team.webp":asset4,"year.webp":asset5,"cloud.webp":asset6,"left-landscape.webp":asset7,"right-hill.webp":asset8,"marks.webp":asset9,"trio.webp":asset10,"lace.webp":asset11,"crown-clean.png":asset12,"ledge.webp":asset13,"alcove.webp":asset14,"draw.wav":asset15,"open.wav":asset16,"turn1.wav":asset17,"turn2.wav":asset18,"turn3.wav":asset19,"close.wav":asset20,"seat.wav":asset21};
const rawCss=".album-root{color-scheme:light;font-family:\"Microsoft YaHei\",sans-serif;color:#233f66;background:#f5f8fc}*{box-sizing:border-box}.album-root{margin:0}header{height:60px;padding:0 6%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #d5dfeb;font-size:14px}header span:last-child,small{color:#546f91}main{min-height:calc(100svh - 60px);display:grid;align-content:center;justify-items:center;gap:48px}.heading{text-align:center}small{font-size:11px}h1{font:500 46px/1.2 \"Noto Serif SC\",serif;margin:10px 0}\n#slots{display:flex;align-items:flex-end;justify-content:center;gap:12px;width:min(80vw,760px);padding-bottom:8px;border-bottom:8px solid #bacce2}.slot{appearance:none;border:0;background:none;position:relative;width:34px;height:min(37svh,260px);padding:0;cursor:pointer}.slot:disabled{opacity:1;cursor:default}.volume{position:absolute;left:0;top:0;height:100%;aspect-ratio:.72;pointer-events:none;transform-origin:0 50%;transform-style:preserve-3d}.face,.spine,.cover{background:#254d80;color:white}.face,.spine{position:absolute;inset:0;backface-visibility:hidden}.spine{width:32px;transform-origin:left center;transform:rotateY(-90deg);display:grid;place-items:center;writing-mode:vertical-rl;font:24px Georgia,serif;border:1px solid #ffffff50}.spine i{font:12px sans-serif;margin-bottom:12px}.slot:disabled .spine{background:#d8e4f2;color:#405c7d}.slot:disabled .face{background:#c1d3e8}\n.jacket{height:100%;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:10%;font-family:Georgia,\"Songti SC\",serif;border-left:5px solid #1d416e}.jacket b{font-weight:normal;font-size:clamp(32px,6vmin,60px)}.jacket strong{font-size:clamp(18px,3.7vmin,38px);font-weight:500}.jacket small{color:inherit;font:12px sans-serif}\n#stage{position:fixed;inset:0;z-index:2;overflow:hidden}#stage[hidden]{display:none}#reader{position:absolute;opacity:0;touch-action:none}.stf__wrapper{height:100%}.leaf{background:#fff;border:1px solid #d7e1ed;overflow:hidden}.leaf.cover{background:#254d80;border:0}.inside{height:100%;padding:7%;display:flex;flex-direction:column;gap:3%}.inside small,.inside footer{font:12px Georgia,serif;color:#506c8f}.inside h2{font:500 24px/1.3 serif;margin:0}.pictures{flex:1;min-height:0;display:grid;grid-auto-rows:minmax(0,1fr);gap:4%}.pictures img{width:100%;height:100%;object-fit:contain}.inside footer{align-self:flex-end}\n#close{position:absolute;right:4%;top:12px;width:44px;height:44px;border:1px solid #bdcddd;background:white;color:#254d80;font:28px/1 sans-serif;cursor:pointer}#counter{position:absolute;bottom:12px;width:100%;text-align:center;font:14px Georgia,serif}.flight{position:fixed;z-index:4}.slot:focus-visible,#close:focus-visible{outline:3px solid #2673b4;outline-offset:5px}\n.album-root:not([data-state=\"shelf\"]) header span:last-child{visibility:hidden}\n.slot{width:32px}.slot::before{content:none}.contact{position:absolute;left:-12%;right:-12%;bottom:-4px;height:6px;border-radius:50%;background:#4c6680;opacity:.38;pointer-events:none}\n.volume .spine{width:var(--depth,32px);transform:rotateY(90deg)}.back,.fore{position:absolute;inset:0;background:#234874;backface-visibility:hidden}.back{transform:translateZ(calc(-1 * var(--depth,32px))) rotateY(180deg)}.fore{left:100%;width:var(--depth,32px);background:repeating-linear-gradient(90deg,#e6ebef 0 2px,#c3cdd5 3px);transform-origin:left center;transform:rotateY(90deg);backface-visibility:visible}\n#stage #close{left:max(12px,env(safe-area-inset-left));right:auto;top:max(8px,env(safe-area-inset-top));width:auto;min-width:90px;height:44px;border:0;background:#f5f8fc;border-radius:4px;font:500 16px/1 sans-serif}#stage #close:hover{background:#e3edf8}\n.speed{position:fixed;right:12px;bottom:max(8px,env(safe-area-inset-bottom));z-index:6;font-size:13px;padding:6px;background:#f5f8fc}.speed input{vertical-align:middle}\n.fan,.lid{position:fixed;z-index:3;pointer-events:none;transform-origin:left center;transform-style:preserve-3d}.panel{position:absolute;inset:0;background:white;backface-visibility:hidden;overflow:hidden}.panel.reverse{transform:rotateY(180deg)}.panel.ink{background:#254d80;color:white}.shade{position:fixed;z-index:2;background:#172d48;pointer-events:none;opacity:0}.fan{transform-origin:right center}.fan.mobile{transform-origin:left center}\n.basepage{background:white;opacity:1;border:1px solid #d7e1ed}\n.slot .volume .spine,.flight.volume .spine{transform:translateZ(calc(-1 * var(--depth,32px))) rotateY(-90deg);background:#315986}.slot .volume .back,.flight.volume .back{transform:translateZ(calc(-1 * var(--depth,32px))) rotateY(180deg)}.slot .volume .fore,.flight.volume .fore{transform:rotateY(90deg)}\n.volume .spine{display:flex;align-items:center;justify-content:center;gap:1em;overflow:hidden}.volume .spine i{margin:0}\n.return-volume,.return-volume .stack{transform-style:preserve-3d;perspective:none;transition:none}.return-volume .stack{position:absolute;inset:0;transform-origin:0 50%}.return-volume :is(.sheet,.board,.page-edge,.return-binding){position:absolute;inset:0;backface-visibility:hidden}.return-volume .sheet{border:1px solid #d7e1ed;background:white;overflow:hidden}.return-volume .board{background:#254d80;color:white}.return-volume .page-edge{transform-origin:0 50%;background:repeating-linear-gradient(90deg,#edf0f3 0 2px,#bbc7d4 3px);backface-visibility:visible}.return-binding{transform-origin:0 50%;writing-mode:vertical-rl;display:flex;align-items:center;justify-content:center;gap:1em;background:#315986;color:white;font-family:Georgia,serif}.return-binding i{font:normal 12px sans-serif}\n\r\n\n.album-root{background:#fff}header{border:0;height:52px}header span:last-child{display:none}main#shelf{min-height:calc(100svh - 52px);gap:0}.heading{display:none}\n#slots{display:block;position:relative;width:min(92vw,1280px,167svh);aspect-ratio:1659/786;border:0;padding:0;background:url(art/crown.webp) center top/100% auto no-repeat,url(art/ledge.webp) center bottom/100% auto no-repeat}\n#slots:before{content:\"\";position:absolute;inset:28.626% 0 14.249%;background:url(art/alcove.webp) center/100% 100%}\n#slots .slot{position:absolute;left:50%;bottom:18%;transform:translateX(-50%);height:54%;width:auto;aspect-ratio:166/934}\n.volume{aspect-ratio:972/910}.volume .spine{width:var(--depth,auto);aspect-ratio:166/934}.volume .spine,.return-binding{background:#a9cce7 url(art/binding.webp) center/contain no-repeat!important;color:transparent!important;border:0}.volume .back,.return-volume .board,.design-page{background:#a4c8e7 url(art/cloth.webp) repeat}.jacket{padding:0;border:0;background:url(art/front.webp) center/contain no-repeat;width:100%;height:100%}.face,.leaf.cover,.return-volume .board{background-color:#a4c8e7}\n.leaf:not(.cover),.return-volume .sheet{border:0;background:#a4c8e7}.design-page{width:100%;height:100%;display:flex;align-items:center}.recto{justify-content:end}.verso{justify-content:start}.paper{position:relative;height:98%;aspect-ratio:785/830;background:#f7f7fb url(art/paper.webp);color:#173773;overflow:hidden;container-type:inline-size}.paper>*{position:absolute}.sticker{object-fit:contain;z-index:2}.recto .sticker{left:6%;top:3.5%;width:27%;height:16%}.verso .sticker{right:4%;bottom:4%;width:38%;height:22%}\n.team,.year,.cloud,.land,.marks{background-position:center;background-repeat:no-repeat;background-size:contain}.team{left:35.5%;top:6.5%;width:27%;height:12%;background-image:url(art/team.webp)}.year{right:5%;top:6.8%;width:27%;height:12%;background-image:url(art/year.webp)}.cloud{left:59%;top:24%;width:16%;height:9%;background-image:url(art/cloud.webp)}\n.month{left:9%;top:23%;height:17%;display:flex;align-items:center;gap:2cqw;font-family:Georgia,serif}.month em{font-size:17cqw}.month span{font:italic 10cqw Georgia;color:#6684aa}.month b{font:600 6cqw serif}.month i{display:block;font:italic 3cqw Georgia}\n.photo{background:#eaf0fa;border:1.2cqw solid white;box-shadow:0 .35cqw .9cqw #35476d32}.photo img{width:100%;height:100%;object-fit:contain;display:block}.recto .f0{left:16%;top:42%;width:76%;height:44%;transform:rotate(-5.5deg)}.tape{left:44%;top:39%;width:20%;height:5%;background:#96b9f5;opacity:.86;transform:rotate(-8deg);clip-path:polygon(0 4%,97% 0,100% 18%,98% 34%,100% 55%,98% 75%,100% 98%,0 100%,2% 70%,0 50%,2% 26%)}\n.months{left:8%;right:5%;top:7.5%;height:6%;border:.28cqw solid #a7bcdf;border-radius:4cqw;display:flex;align-items:center;justify-content:space-evenly;background:#fff9;font:bold 3cqw Georgia}.months span{padding:.45cqw}.months .current{border-radius:3cqw;background:#3463a0;color:#fff;padding:.7cqw 1.6cqw}\n.verso .f0,.verso .f1{top:22%;width:42%;height:31%}.verso .f0{left:6%}.verso .f1{right:7%}.verso .f2{left:12%;top:56%;width:63%;height:28%}.marks{right:8%;top:17%;width:8%;height:6%;background-image:url(art/marks.webp)}.land{bottom:0;height:12%;width:100%;pointer-events:none}.recto .land{background:url(art/left-landscape.webp) center bottom/100% auto no-repeat}.verso .land{background:url(art/right-hill.webp) left bottom/57% auto no-repeat}\n#mute{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(5px,env(safe-area-inset-top));width:44px;height:44px;z-index:8;display:grid;place-items:center;border:0;background:white;color:#254d80;cursor:pointer}\n.paper{box-shadow:inset 0 0 0 1px #dae2ee}.recto .paper{border-radius:2.2% 0 0 2.2%}.verso .paper{border-radius:0 2.2% 2.2% 0}.recto .paper:after,.verso .paper:after{content:\"\";position:absolute;top:0;bottom:0;width:3%;pointer-events:none}.recto .paper:after{right:0;background:linear-gradient(to right,transparent,#65728b27)}.verso .paper:after{left:0;background:linear-gradient(to left,transparent,#65728b20)}\n.leaf.--left{border-radius:18px 0 0 18px;overflow:hidden}.leaf.--right{border-radius:0 18px 18px 0;overflow:hidden}.return-volume .sheet{border-radius:0 18px 18px 0;overflow:hidden}.return-volume .stack:last-of-type .sheet{border-radius:18px 0 0 18px}\n@media(max-width:699px){.leaf.--right,.leaf.--left{border-radius:16px}}\n#photo-editor{position:fixed;z-index:9;right:12px;top:58px;color:#233f66;font:13px/1.5 system-ui;background:#fff;border:1px solid #b9cde3;border-radius:6px;padding:10px;max-width:calc(100vw - 24px);max-height:calc(100svh - 120px);overflow:auto}#photo-editor section{width:245px}#photo-editor label{display:flex;align-items:center;gap:7px}#photo-editor select{min-width:0;width:175px}#photo-editor .fields{margin:8px 0;display:grid;gap:5px}#photo-editor .fields input{margin-left:auto;width:72px}#photo-editor button{padding:6px;margin:3px;border:1px solid #aabed7;background:#edf4fc;color:#233f66;border-radius:4px}#photo-editor output{display:block}.editing-photos .photo{cursor:pointer}.editing-photos .selected-frame{outline:2px solid #2868ac;outline-offset:3px}.editing-photos .sticker,.editing-photos .land,.editing-photos .tape{pointer-events:none}\n.design-page{position:relative;isolation:isolate}\n.design-page:before{content:\"\";position:absolute;z-index:-1;top:1.2%;bottom:1.2%;width:100%;box-sizing:border-box;pointer-events:none;background:repeating-linear-gradient(90deg,#edf0f4 0px,#edf0f4 2px,#b4c2d3 2.6px,#f6f7f9 3.7px);border-top:1px solid #d8e0eb;border-bottom:1px solid #a6b7cd}\n.design-page.recto:before{left:1.2%;right:0;width:98.8%;border-radius:16px 0 0 16px;box-shadow:-2px 2px 3px #264d7942,inset 5px 0 7px #45618524}\n.design-page.verso:before{right:1.2%;width:98.8%;border-radius:0 16px 16px 0;box-shadow:2px 2px 3px #264d7942,inset -5px 0 7px #45618524}\n.design-page.recto .paper{box-shadow:-3px 0 6px #304b7052,inset 0 0 0 1px #dae2ee}\n.design-page.verso .paper{box-shadow:3px 0 6px #304b7052,inset 0 0 0 1px #dae2ee}\n.design-page:before{display:none}\n.design-page.recto .paper,.design-page.verso .paper{box-shadow:inset 0 0 0 1px #dae2ee}\n.design-page:after{content:\"\";position:absolute;top:1%;bottom:1%;width:11%;pointer-events:none;background:url(art/lace.webp) center/100% 100% no-repeat;filter:drop-shadow(0 1px 1px #37618b35)}\n.design-page.recto:after{left:1%}.design-page.verso:after{right:1%;transform:scaleX(-1)}\n#stage #close{display:none}\n#slots .shelf-title{position:absolute;top:2.5%;left:31%;right:11%;text-align:center;color:#355f91;font:600 44px/1.3 \"Microsoft YaHei\",sans-serif;letter-spacing:0;margin:0}\n.album-close{padding:0;border:0;background:none;cursor:pointer;min-width:44px;min-height:44px}.album-close img{width:100%;height:100%;object-fit:contain;pointer-events:none}.album-close:hover{filter:drop-shadow(0 2px 3px #315c8745)}.album-close:focus-visible{outline:2px solid #326caa;outline-offset:2px}\n.months button{border:0;background:none;color:inherit;font:inherit;padding:.45cqw;cursor:pointer}.months button.current{border-radius:3cqw;background:#3463a0;color:white;padding:.7cqw 1.6cqw}.months button:disabled{opacity:.4;cursor:default}.months button:focus-visible{outline:2px solid #326caa}\n.moment-link{display:flex;flex-direction:column;width:100%;height:100%;color:#294e72;text-decoration:none;touch-action:none;-webkit-user-drag:none}.moment-link img{min-height:0;flex:1;object-fit:contain;user-select:none}.moment-caption{display:flex;align-items:center;gap:1cqw;justify-content:space-between;font:500 1.9cqw/1.35 \"Microsoft YaHei\",sans-serif;padding:.8cqw 0 .1cqw;flex-shrink:0}.moment-caption b{font-weight:500}.moment-caption time{font-size:1.6cqw}.moment-link:hover .moment-caption b{text-decoration:underline}\n.mobile-album-close,.mobile-months{display:none}\n@media(max-width:699px){#slots .shelf-title{font-size:23px;top:0}.mobile-album-close{display:block;position:absolute;left:3%;top:1%;width:16%;height:9%;z-index:4}.mobile-album-close .album-close{position:static;width:100%;height:100%;min-width:44px;min-height:44px}.mobile-months{display:block;position:absolute;left:32%;right:4%;top:1%;height:5%}.mobile-months .months{left:0;right:0;top:0;height:100%;font-size:2.8cqw}.verso .months{top:12%}.moment-caption{font-size:2.4cqw}}\n.moment-link img,.moment-caption,.moment-caption *{pointer-events:none}\n.moment-caption{font-size:clamp(10px,2.2cqw,14px)}.moment-caption time{font-size:clamp(9px,1.8cqw,12px)}\n@media(max-width:699px){.moment-caption{font-size:10px}.moment-caption time{font-size:9px}.mobile-months{height:30px;left:31%;right:3%;top:1%}.mobile-months .months,.verso .months{overflow-x:auto;justify-content:flex-start;gap:2px;font-size:11px;scrollbar-width:thin}.months button{flex:0 0 30px;min-height:26px}.recto .team,.recto .year{top:11%}.verso .months{height:30px}.months button.current{padding:4px}}\n\r\n\n.auto-photo{position:absolute;margin:0;box-sizing:border-box;background:#fff;border:1px solid #dbe2e9;border-radius:2px;padding:var(--rim) var(--rim) 0;transform:rotate(var(--angle));box-shadow:0 2px 5px #24476b25,0 7px 14px #24476b14;container-type:inline-size}\n.auto-photo .moment-link{height:100%;width:100%;display:flex;flex-direction:column;gap:0;overflow:hidden}\n.auto-photo img{display:block;width:100%;height:auto;flex:0 0 auto;object-fit:contain;image-orientation:from-image}\n.auto-photo figcaption{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;min-width:0;gap:1px;line-height:1.2;pointer-events:none}\n.auto-photo figcaption b{font-family:'LXGW WenKai',serif;font-size:clamp(8px,5.1cqw,17px);font-weight:400;color:#24476B;letter-spacing:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%;text-align:center}\n.auto-photo time{color:#8295aa;font:400 clamp(7px,3.6cqw,11px)/1.2 Georgia,serif}\n.photo-tape{position:absolute;left:37%;top:-3%;width:26%;height:6%;background:#96b9f5;opacity:.85;transform:rotate(-2deg);pointer-events:none;clip-path:polygon(0 4%,97% 0,100% 18%,98% 34%,100% 55%,98% 75%,100% 98%,0 100%,2% 70%,0 50%,2% 26%)}\n.auto-photo:not(.lead) .photo-tape{display:none}\n#album-import{position:fixed;right:12px;top:58px;z-index:9;font:13px/1.4 system-ui;color:#24476b;background:#fff;border:1px solid #b9cde3;border-radius:6px;padding:8px;max-width:calc(100vw - 24px);max-height:70svh;overflow:auto}\n#album-import summary{cursor:pointer}#album-import label{display:flex;gap:8px;align-items:center;margin-top:8px}#album-import input:not([type=file]){width:150px}#album-import button{margin:5px 3px;padding:5px 8px;border:1px solid #b9cde3;border-radius:3px;background:#f4f8fc;color:#24476b}#album-import ol{padding-left:24px;max-width:310px}#album-import output{display:block;max-width:300px}#album-import select{max-width:200px}\n#annual-theme{position:fixed;right:12px;top:100px;z-index:9;background:white;color:#24476b;border:1px solid #b9cde3;border-radius:6px;padding:8px;font:13px/1.5 system-ui;max-height:65svh;max-width:calc(100vw - 24px);overflow:auto}#annual-theme summary{cursor:pointer}#annual-theme label{display:flex;flex-direction:column;gap:4px;margin:8px 0}#annual-theme input{max-width:240px}#annual-theme button{padding:5px;margin:3px;border:1px solid #b9cde3;background:#f1f6fc;color:#24476b}#annual-theme a{color:#32618d}#annual-theme output{display:block;max-width:270px}.year-tabs{position:absolute;top:18%;left:33%;right:12%;display:flex;justify-content:center;gap:8px;overflow-x:auto}.year-tabs button{border:1px solid #bdcede;color:#24476b;background:#f8fbff;padding:5px 12px;border-radius:4px}.year-tabs button[aria-pressed=true]{background:#d5e8fa}\n.jacket{background-image:var(--annual-front,url(art/front.webp))}.volume .spine,.return-binding{background-image:var(--annual-spine,url(art/binding.webp))!important}.recto .paper{background-image:var(--annual-left,url(art/paper.webp))}.verso .paper{background-image:var(--annual-right,url(art/paper.webp))}\n.custom-year{height:100%;display:grid;place-content:center;gap:12px;text-align:center;font:500 32px/1.4 'LXGW WenKai',serif;color:#24476b}.custom-year b{font:italic 64px Georgia,serif}\n.album-root:not([data-album-year=\"2026\"]) .spine-year{color:#24476b}.album-root:not([data-album-year=\"2026\"]) .year{background:none;font:italic 6cqw Georgia,serif;color:#24476b}\n@media(max-width:699px){.year-tabs{top:19%;left:30%;right:7%}.year-tabs button{font-size:11px;padding:2px 6px}}\n.album-root[data-front-custom=true] .custom-year{visibility:hidden}\n.paper{background-size:100% 100%}\n#slots .shelf-title{left:41%;right:5%;font-family:'LXGW WenKai',serif;font-weight:400;text-shadow:0 1px 0 #fff,0 2px 3px #5d84aa20}\n.shelf-year-book{position:absolute;bottom:18%;height:54%;width:auto;aspect-ratio:166/934;transform:translateX(-50%);padding:0;border:0;background:none;cursor:pointer}\n.shelf-year-book .volume .spine{transform:translateZ(calc(-1 * var(--depth,32px))) rotateY(-90deg)}\n.shelf-year-book .volume .back{transform:translateZ(calc(-1 * var(--depth,32px))) rotateY(180deg)}\n.shelf-year-book .volume .fore{transform:rotateY(90deg)}\n.volume .spine,.return-binding{border-radius:calc(var(--depth,32px)*.16);overflow:hidden;background-color:#a4c8e7!important}\n@media(max-width:699px){#slots .shelf-title{left:41%;right:5%}}\n.volume .fore{backface-visibility:hidden!important}\n#slots{background-image:url(art/crown-clean.png),url(art/ledge.webp)}\n#shelf-reveal{width:min(92vw,1280px,167svh)}#shelf-reveal #slots{width:100%}\n.album-public-view main#shelf{min-height:100svh}\n\r\n\n";
export function mountMomentsAlbum(host, publicRecords, annualThemes={}, previewOptions={}){
 const root=host.shadowRoot||host.attachShadow({mode:'open'});root.replaceChildren();
 const document=host.ownerDocument,window=document.defaultView,St={PageFlip},listeners=[];
 const themes=normalizeAnnualAlbums(annualThemes),themeImage=url=>'url('+JSON.stringify(previewOptions.assetUrls?.[url]||url)+')';
 const listen=(target,type,callback,options)=>{target.addEventListener(type,callback,options);listeners.push(()=>target.removeEventListener(type,callback,options))};
 const style=document.createElement('style');let css=(pageFlipCss+rawCss).replaceAll("'LXGW WenKai'","'Album WenKai','LXGW WenKai'");for(const [name,url]of Object.entries(assets))css=css.split('art/'+name).join(url);style.textContent=css+'\n.album-root:not([data-album-year="2026"]) .return-binding{color:#24476b!important}'+inlineCss;root.append(style);
 const viewBody=document.createElement('div');viewBody.className='album-root album-public-view';viewBody.innerHTML='<main id="shelf"><div id="shelf-reveal"><section id="slots" aria-label="年份相册"></section></div></main><div id="stage" role="region" aria-label="精彩瞬间相册" hidden><div id="reader"></div><button id="close" hidden></button><output id="counter"></output></div>';root.append(viewBody);
 const audioAssets=Object.fromEntries(['draw','open','turn1','turn2','turn3','close','seat'].map(k=>[k,assets[k+'.wav']]));
const albumModel=(()=>{
 const clean=s=>String(s||'').replaceAll('~','').trim();
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function date(photo,fallback,year,month){const taken=String(photo.takenAt||'').match(/^(\d{4})[:-](\d{2})[:-](\d{2})/),entered=String(fallback||'').match(/^(\d{4})[.-](\d{2})[.-](\d{2})$/),ym=String(fallback||'').match(/^(\d{4})[.-](\d{2})/);return taken?taken.slice(1).join('-'):entered?entered.slice(1).join('-'):ym?ym[1]+' · '+ym[2]:year+' · '+String(month).padStart(2,'0')}
 // All candidates are fitted using oriented image dimensions, including white paper and caption space.
 function pack(items,side,screenWidth=500){
  const area=side?{x:60,y:185,w:650,h:415}:{x:90,y:325,w:630,h:390},gap=22;
  const bottomMin=26*785/screenWidth;
  function fit(photo,box){const ratio=photo.width/photo.height;let w=Math.min(box.w,(box.h-bottomMin)/(.92/ratio+.04));w=Math.min(w,box.h/(.92/ratio+.20));const bottom=Math.max(.16*w,bottomMin),h=.92*w/ratio+.04*w+bottom;return {...photo,x:box.x+(box.w-w)/2,y:box.y+(box.h-h)/2,w,h,border:w*.04,bottom}}
  const cells=n=>n===1?[area]:n===2?[
   [0,1].map(i=>({x:area.x+i*(area.w+gap)/2,y:area.y,w:(area.w-gap)/2,h:area.h})),
   [0,1].map(i=>({x:area.x,y:area.y+i*(area.h+gap)/2,w:area.w,h:(area.h-gap)/2}))
  ]:[
   [{x:area.x,y:area.y,w:area.w*.58-gap/2,h:area.h},... [0,1].map(i=>({x:area.x+area.w*.58+gap/2,y:area.y+i*(area.h+gap)/2,w:area.w*.42-gap/2,h:(area.h-gap)/2}))],
   [{x:area.x,y:area.y,w:area.w,h:area.h*.55-gap/2},... [0,1].map(i=>({x:area.x+i*(area.w+gap)/2,y:area.y+area.h*.55+gap/2,w:(area.w-gap)/2,h:area.h*.45-gap/2}))]
  ];
  if(!items.length)return [];
  const candidates=(items.length===1?[cells(1)]:cells(items.length)).map(boxes=>items.map((photo,i)=>fit(photo,{...boxes[i],x:boxes[i].x+5,y:boxes[i].y+5,w:boxes[i].w-10,h:boxes[i].h-10})));
  candidates.sort((a,b)=>b.reduce((s,p)=>s+p.w*p.h,0)-a.reduce((s,p)=>s+p.w*p.h,0));
  return candidates[0];
 }
 let records=[],pages=[];
 function generate(){
  pages=[];const annual=records.filter(p=>Number(p.date.slice(0,4))===activeYear),monthOf=p=>p.date.slice(0,7).replace('.','-'),months=[...new Set(annual.map(monthOf))].sort();
  for(const month of months){const photos=annual.filter(p=>monthOf(p)===month);const n=Math.max(2,Math.ceil(photos.length/3));let pos=0;
   const screenWidth=paperWidth(pages.length%2);
   let group=0;
   while(pos<photos.length){let count=Math.min(3,Math.max(1,Math.floor((photos.length-pos)/Math.max(1,n-group))));
    while(count>1&&pack(photos.slice(pos,pos+count),pages.length%2,screenWidth).some(p=>p.w/785*screenWidth<72))count--;
    pages.push({date:photos[0].date,month:Number(photos[0].date.slice(5,7)),photos:photos.slice(pos,pos+count)});pos+=count;group++;
   }
   if(pages.length%2)pages.push({date:photos[0].date,month:Number(photos[0].date.slice(5,7)),photos:[]});
  }if(!pages.length)pages=[0,1].map(()=>({date:activeYear+'-01',month:1,photos:[]}));return pages;
 }
 function seed(){if(!records.length)records=structuredClone(publicRecords)}
 function render(page,index){
  const side=index%2,placed=pack(page.photos,side,Math.max(200,paperWidth(side)));
  const largest=placed.reduce((a,p)=>!a||p.w*p.h>a.w*a.h?p:a,null);
  return placed.map(p=>{
   const title=escape(clean(p.title)),caption=date(p,p.date,2026,page.month);
   const href=p.url?' href="'+escape(p.url)+'" target="_blank" rel="noopener noreferrer"':'';
   return '<figure class="auto-photo '+(p===largest?'lead':'')+'" data-photo-id="'+escape(p.id)+'" style="left:'+p.x/785*100+'%;top:'+p.y/830*100+'%;width:'+p.w/785*100+'%;height:'+p.h/830*100+'%;--rim:'+p.border/785*100+'cqw;--caption:'+p.bottom/785*100+'cqw;--angle:'+(p===largest?-1.5:1)+'deg"><a class="moment-link"'+href+' draggable="false"><img src="'+escape(p.src)+'" alt="'+title+'" draggable="false"><figcaption><b title="'+title+'">'+title+'</b><time>'+caption+'</time></figcaption></a>'+(p===largest?'<span class="photo-tape"></span>':'')+'</figure>'
  }).join('');
 }
 return {seed,generate,pack,render,date,get records(){return records},set records(v){records=v},get pages(){return pages}};
})();


function albumPage(title,date,files,i){
 const right=i%2,month=Number(date.slice(5,7)),mm=String(month).padStart(2,'0');
 const custom=!!themes[activeYear]?.[right?'right':'left'];
 const sticker='<img class="sticker" src="'+assets['trio.webp']+'" alt="">';
 const close='<button class="sticker album-close" aria-label="合上相册" title="合上相册"><img src="'+assets['trio.webp']+'" alt=""></button>';
 const months='<nav class="months" aria-label="相册月份">'+Array.from({length:12},(_,n)=>{const page=photos.findIndex(p=>Number(p[1].slice(5,7))===n+1);return '<button type="button" '+(page<0?'disabled':'data-month-page="'+(page+1)+'"')+' class="'+(month===n+1?'current':'')+'" aria-label="'+(n+1)+'月'+(page<0?'（暂无照片）':'')+'">'+String(n+1).padStart(2,'0')+'</button>'}).join('')+'</nav>';
 const heading=right?months+'<div class="mobile-album-close">'+close+'</div>':
 close+'<div class="team">'+(custom?'<strong>我们学会</strong><small>OUR TEAM</small>':'')+'</div><div class="year">'+(custom||activeYear!==2026?activeYear:'')+'</div><div class="month"><em>'+mm+'</em><span>/</span><b>'+['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'][month-1]+'<i>'+['January','February','March','April','May','June','July','August','September','October','November','December'][month-1]+'</i></b></div>'+(custom?'':'<div class="cloud"></div>')+'<div class="mobile-months">'+months+'</div>';
 const pics=albumModel.render(albumModel.pages[i],i);
 return '<div class="leaf"><div class="design-page '+(right?'verso':'recto')+(custom?' custom-artwork':'')+'" aria-label="'+title+' '+date+'"><div class="paper">'+heading+pics+(right&&!custom?sticker+'<div class="marks"></div>':'')+(custom?'':'<div class="land"></div>')+'</div></div></div>';
}
const foley=(()=>{
 let unlocked=false,last=0;
 const clips=Object.fromEntries(['draw','open','turn1','turn2','turn3','close','seat'].map(k=>[k,new Audio(audioAssets[k])]));
 const volume={draw:.32,open:.45,seat:.38,close:.48};
 listen(window,'click',()=>{unlocked=true},{once:true,capture:true});
 function play(k,rate=1){if(!unlocked)return;const a=clips[k];a.currentTime=0;a.volume=(volume[k]||.42)*rate;a.playbackRate=rate;a.play().catch(()=>{})}
 return {play,stop(){Object.values(clips).forEach(clip=>clip.pause())},turn(ms){last=(last+1+Math.floor(Math.random()*2))%3;play('turn'+(last+1),Math.max(.91,Math.min(1.09,750/Math.max(1,ms))))}};
})();


'use strict';
const motion = Object.freeze({ hover:.25, drop:.22, flight:.7, pause:.15, cover:.7, paper:.72, ease:'power2.inOut', hoverEase:'power2.out', shadow:.22,
 return:{close:.8,travel:1.2}, slow:.25 });
const $=s=>root.querySelector(s), gs=gsap, reduce=matchMedia('(prefers-reduced-motion: reduce)');
const duration=k=>reduce.matches?.01:motion[k];
const shelf=$('#shelf'), slots=$('#slots'), stage=$('#stage'), reader=$('#reader'), closeBtn=$('#close'), counter=$('#counter');
const shelfDepth=()=>book.getBoundingClientRect().height*166/934;
function pageSize(year=activeYear){const theme=themes[year]||{};return theme.front||theme.left||theme.right?ANNUAL_ALBUM_PARTS.left:{width:972,height:910}}
const defaultAlbum=momentsAlbumDefault(publicRecords);
const previewYear=validAlbumYear(previewOptions.previewYear)?Number(previewOptions.previewYear):null;
const savedYears=Object.entries(themes).filter(([,design])=>Object.keys(design).length).map(([year])=>Number(year));
const years=[...new Set([...defaultAlbum.years,...savedYears,...(previewYear?[previewYear]:[])])].sort((a,b)=>a-b);
let activeYear=previewYear??(years.includes(defaultAlbum.year)?defaultAlbum.year:years.at(-1)??defaultAlbum.year);
const coverSource=y=>String(previewOptions.assetUrls?.[themes[y].front]||themes[y].front).replaceAll('&','&amp;').replaceAll('"','&quot;');
const jacket=y=>'<div class="jacket" role="img" aria-label="'+y+' 最好的我们">'+(themes[y]?.front?'<img class="custom-cover-image" src="'+coverSource(y)+'" alt="" draggable="false">':y===2026?'':'<div class="custom-year"><b>'+y+'</b><span>精彩瞬间</span></div>')+'</div>';
const albumEntries=[];
let photos=[];
slots.innerHTML='<button class="slot" aria-label="打开 2026 年相册"><span class="volume"><span class="back"></span><span class="fore"></span><span class="spine">2026<i>华文学会</i></span><span class="face">'+jacket(activeYear)+'</span></span><span class="contact"></span></button>';
slots.insertAdjacentHTML('afterbegin','<h1 class="shelf-title">精彩瞬间</h1>');
const book=$('.slot'), vol=book.firstElementChild, contact=$('.contact'), slow=$('#slow')||{checked:false};
let mode='shelf', pf, flyer, home, phase=0, centering, turning=false, autoObserver, disposed=false, flightTween, pauseTween, closingTween;
function state(value){mode=value;viewBody.dataset.state=value}
state('shelf');gs.set(root.querySelectorAll('.volume'),{rotationY:90,x:shelfDepth()});
const shelfObserver=new ResizeObserver(()=>{if(mode==='shelf'){vol.style.setProperty('--depth',shelfDepth()+'px');gs.set(vol,{x:shelfDepth()})}});shelfObserver.observe(book);
function hover(on,volume=vol,shadow=contact){if(mode!=='shelf')return;
 const opts={duration:duration(on?'hover':'drop')/(slow.checked?motion.slow:1),ease:motion.hoverEase,overwrite:true};
 gs.to(volume,{y:on?-18:0,...opts});gs.to(shadow,{opacity:on?.15:.38,scaleX:on?1.45:1,...opts})}
function bindHover(button){const volume=button.querySelector('.volume'),shadow=button.querySelector('.contact');button.onpointerenter=e=>{if(e.pointerType==='mouse')hover(true,volume,shadow)};button.onpointerleave=()=>hover(false,volume,shadow)}
bindHover(book);
function bounds(){return {width:viewBody.clientWidth,height:viewBody.clientHeight}}
function localRect(element){const r=element.getBoundingClientRect(),base=viewBody.getBoundingClientRect();return {left:r.left-base.left,right:r.right-base.left,top:r.top-base.top,width:r.width,height:r.height}}
function size(){const {width,height}=bounds(),page=pageSize(),ratio=page.width/page.height,single=width<700,w=Math.max(1,Math.floor(Math.min((width-24)/(single?1:2),(height-40)*ratio,570)));return{single,w,h:w/ratio}}
function paperWidth(side){return themes[activeYear]?.[side?'right':'left']?size().w:size().h*.946}
function layout(){const {single,w,h}=size(),{width,height}=bounds();Object.assign(reader.style,{width:(single?w:2*w)+'px',height:h+'px',left:(width-(single?w:2*w))/2+'px',top:(height-h)/2+'px'});if(pf){Object.assign(pf.getSettings(),{width:pageSize().width,height:pageSize().height,minWidth:single?w:w-1});pf.update()}}
function centerShift(){const {single,w}=size();return single?0:-w/2}
function aim(){const {w,h}=size(),{width,height}=bounds();return{x:(width-w)/2,y:(height-h)/2,w,h}}
function origin(){const b=localRect(book);return{x:b.left,y:b.top,h:b.height}}
function makeFly(){flyer=vol.cloneNode(true);flyer.style.visibility='visible';flyer.classList.add('flight');viewBody.append(flyer);flyer.style.width=vol.offsetWidth+'px';flyer.style.height=vol.offsetHeight+'px';flyer.style.left=flyer.style.top='0';gs.set(flyer,{clearProps:'transform'});flyer.style.transformOrigin='0 0'}
function place(t){if(disposed)return;const a=origin(),b=aim(),s=a.h/b.h;
 if(flyer.offsetHeight!==b.h||flyer.offsetWidth!==b.w){flyer.style.width=b.w+'px';flyer.style.height=b.h+'px'}
 // Use the reader's native cover dimensions, scaling the whole binding as one object.
 gs.set(flyer,{x:a.x+home.x+(b.x-a.x-home.x)*t,y:a.y+home.y+(b.y-a.y-home.y)*t,scale:s+(1-s)*t,rotationY:home.r*(1-t)});
 flyer.style.setProperty('--depth',shelfDepth()/s+'px');
}
async function flight(to){const p={v:phase};flightTween=gs.to(p,{v:to,duration:duration('flight'),ease:motion.ease,onUpdate:()=>place(phase=p.v)});await flightTween}
function loadRange(){return Promise.all([...reader.querySelectorAll('.custom-cover-image'),...reader.querySelectorAll('.auto-photo img')].slice(0,6).map(img=>img.decode().catch(()=>{})))}
function albumMarkup(){albumModel.seed(photos,albumEntries);photos=albumModel.generate().map(p=>[p.photos[0]?.title||'',p.date,[]]);return '<div class="leaf cover" data-density="hard">'+jacket(activeYear)+'</div>'+photos.map(([title,date,files],i)=>albumPage(title,date,files,i)).join('')+'<div class="leaf cover" data-density="hard">'+jacket(activeYear)+'</div>'}
function reflowAlbum(){if(!pf)return;const temp=document.createElement('div');temp.innerHTML=albumMarkup();pf.turnToPage(0);pf.updateFromHtml([...temp.children]);layout();if(mode==='reading')pf.turnToPage(1)}
function build(){reader.innerHTML=albumMarkup();
 layout();const {w,single}=size();
 pf=new St.PageFlip(reader,{width:pageSize().width,height:pageSize().height,size:'stretch',minWidth:single?w:w-1,minHeight:1,maxWidth:1000,maxHeight:1400,autoSize:false,usePortrait:true,showCover:true,flippingTime:duration('paper')*1000,maxShadowOpacity:motion.shadow,showPageCorners:false,useMouseEvents:false,swipeDistance:24});
 let prev=-1,start=0;pf.on('flip',e=>{if(mode==='reading'&&prev!==e.data)foley.turn(performance.now()-start);prev=e.data;loadRange(e.data);counter.value=e.data>0&&e.data<=photos.length?e.data+' / '+photos.length:''});
 pf.on('changeState',e=>{if(!turning&&e.data!=='read')start=performance.now();turning=e.data!=='read'});
 pf.loadFromHTML(reader.querySelectorAll('.leaf'));layout();
}
function animateCenter(x,key){centering?.kill();centering=gs.to(reader,{x,duration:duration(key),ease:motion.ease});return centering}
const frame=()=>new Promise(r=>requestAnimationFrame(r));
async function turn(action){if(disposed)return;action();await frame();while(!disposed&&pf.getState()!=='read')await frame()}
async function openBook(month=null){if(disposed||mode!=='shelf')return;autoObserver?.disconnect();stopReveal?.();foley.play('draw');state('retrieving');gs.killTweensOf(vol);home={x:+gs.getProperty(vol,'x'),y:+gs.getProperty(vol,'y'),r:+gs.getProperty(vol,'rotationY')};stage.hidden=false;shelf.inert=true;reader.style.pointerEvents='none';closeBtn.style.visibility='hidden';
 if(!pf)build();else{layout();pf.turnToPage(0)}gs.set(reader,{opacity:0,x:centerShift()});makeFly();place(phase=0);vol.style.visibility='hidden';
 gs.to(shelf,{opacity:.06,duration:duration('flight')});await Promise.all([loadRange(1),flight(1)]);if(disposed)return;await new Promise(r=>{pauseTween=gs.delayedCall(duration('pause'),r)});if(disposed)return;
 gs.set(reader,{opacity:1});flyer.remove();flyer=null;state('opening');foley.play('open');pf.getSettings().flippingTime=duration('cover')*1000;
 await Promise.all([animateCenter(0,'cover'),turn(()=>pf.flipNext('bottom'))]);if(disposed)return;pf.getSettings().flippingTime=duration('paper')*1000;
 const monthPage=typeof month==='number'?photos.findIndex(photo=>Number(photo[1].slice(5,7))===month):-1;
 if(monthPage>0)await turn(()=>pf.flip(monthPage+1,'bottom'));
 if(disposed)return;
 state('reading');reader.style.pointerEvents='auto';closeBtn.style.visibility='visible';reader.querySelector('.leaf.--simple .album-close')?.focus({preventScroll:true})}
function closeBook(){
 if(mode!=='reading'||turning)return;
 const pages=[...reader.querySelectorAll('.leaf.--simple')].filter(e=>e.getBoundingClientRect().width).sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left);
 if(!pages.length)return;
 const rightPage=pages.at(-1),leftPage=pages.length>1?pages[0]:null,r=localRect(rightPage);
 const endScale=book.getBoundingClientRect().height/r.height,depth=shelfDepth()/endScale,idx=pf.getCurrentPageIndex();
 const left=depth*idx/(photos.length+1),right=depth-left,mid=leftPage?(localRect(leftPage).left+r.right)/2:r.left+r.width/2;
 const original=[...vol.childNodes],originalStyle=vol.getAttribute('style');
 state('closing');closeBtn.style.visibility='hidden';counter.value='';reader.style.pointerEvents='none';
 viewBody.append(vol);vol.classList.add('return-volume');vol.replaceChildren();
 Object.assign(vol.style,{position:'absolute',left:'0',top:'0',width:r.width+'px',height:r.height+'px',visibility:'visible',transformOrigin:'0 0',zIndex:5});
 function part(parent,cls,style,html=''){const el=document.createElement('div');el.className=cls;el.style.cssText=style;el.innerHTML=html;parent.append(el);return el}
 const base=part(vol,'stack',''),hinge=part(vol,'stack','');
 part(base,'sheet','',rightPage.innerHTML);
 part(base,'board','transform:translateZ(-'+right+'px) rotateY(180deg)');
 part(base,'page-edge','left:100%;width:'+right+'px;transform:rotateY(90deg)');
 part(hinge,'sheet','transform:rotateY(180deg)',leftPage?.innerHTML||'');
 part(hinge,'board','transform:translateZ('+left+'px)',jacket(activeYear));
 part(hinge,'page-edge','left:100%;width:'+left+'px;transform:rotateY(-90deg)');
 const binding=part(vol,'return-binding','width:'+depth+'px;transform:translateZ(-'+right+'px) rotateY(-90deg);font-size:'+24/endScale+'px',themes[activeYear]?.spine?'':activeYear+'<i style="font-size:'+12/endScale+'px">华文学会</i>');
 const p={fold:0,u:0},startAngle=leftPage?-180:-90,clip=x=>Math.max(0,Math.min(1,x));
 function render(){
  const angle=startAngle*(1-p.fold),rad=angle*Math.PI/180;
  const min=leftPage?Math.min(0,r.width*Math.cos(rad),left*Math.sin(rad),r.width*Math.cos(rad)+left*Math.sin(rad)):0;
  const u=p.u,t=clip(u/.75),rot=clip((u-.15)/.6)*90,s=1+(endScale-1)*(1-(1-t)**2);
  const dest=localRect(book),x0=mid-(min+r.width)/2,y0=r.top;
  const endX=dest.left+right*endScale, tail=(1-t)**2;
  const x=endX+(x0-endX)*tail+3*t*tail*r.width*.19;
  const y=dest.top+12*(1-u)+(y0-dest.top-12)*tail-3*t*tail*r.height*.12;
  vol.style.transform='translate3d('+x+'px,'+y+'px,'+((1-u)*16)+'px) scale('+s+') rotateY('+rot+'deg)';
  hinge.style.transform='rotateY('+angle+'deg)';binding.style.opacity=String(clip((p.fold-.95)/.05));
  shelf.style.opacity=String(.06+.94*u);contact.style.opacity=String(.12+.26*u);
 }
 render();reader.style.opacity='0';
 const tl=closingTween=gs.timeline({onUpdate:render,onComplete:()=>{
  foley.play('seat');vol.replaceChildren(...original);book.prepend(vol);vol.classList.remove('return-volume');vol.setAttribute('style',originalStyle);vol.style.visibility='visible';
  gs.set(vol,{x:shelfDepth(),y:0,rotationY:90});gs.set(contact,{scaleX:1,opacity:.38});stage.hidden=true;shelf.inert=false;state('shelf');book.focus({preventScroll:true});
 }});
 tl.to(p,{fold:1,duration:motion.return.close,ease:'sine.inOut'}).call(()=>{state('returning');foley.play('close')}).to(p,{u:1,duration:motion.return.travel,ease:'sine.inOut'});
 tl.timeScale(reduce.matches?20:slow.checked?motion.slow:1);
}
book.onclick=()=>openBook(activeYear===defaultAlbum.year&&defaultAlbum.autoOpen?defaultAlbum.month:null);closeBtn.onclick=closeBook;
reader.addEventListener('click',e=>{
 if(mode!=='reading'||turning||viewBody.classList.contains('editing-photos'))return;
 if(e.target.closest('.album-close'))closeBook();
 const month=e.target.closest('[data-month-page]');
 if(month)pf.flip(Number(month.dataset.monthPage),'bottom');
});
let gesture=null,suppressClickUntil=0;
const inputPoint=e=>{const r=pf.getUI().getDistElement().getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
reader.addEventListener('pointerdown',e=>{
 if(mode!=='reading'||turning||e.target.closest('button')||!e.isPrimary)return;
 gesture={x:e.clientX,y:e.clientY,point:inputPoint(e),started:false,vertical:false,id:e.pointerId};
});
reader.addEventListener('pointermove',e=>{
 if(!gesture||gesture.id!==e.pointerId)return;
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
 if(!gesture.started){
  if(Math.hypot(dx,dy)<10)return;
  if(Math.abs(dy)>=Math.abs(dx)){gesture.vertical=true;return}
  if(gesture.vertical)return;
  const direction=dx<0?1:-1,index=pf.getCurrentPageIndex();
  if(direction<0&&index<=1||direction>0&&index>=last())return;
  gesture.point.x=direction>0?pf.getUI().getDistElement().clientWidth-2:2;
  pf.startUserTouch(gesture.point);gesture.started=true;reader.setPointerCapture(e.pointerId);
 }
 e.preventDefault();const travel=pf.getOrientation()==='portrait'?2:1;pf.userMove({x:gesture.point.x+dx*travel,y:gesture.point.y+dy},true);
});
function stopGesture(e){
 if(!gesture||gesture.id!==e.pointerId)return;
 if(gesture.started){const travel=pf.getOrientation()==='portrait'?2:1;pf.userStop({x:gesture.point.x+(e.clientX-gesture.x)*travel,y:gesture.point.y+e.clientY-gesture.y});suppressClickUntil=performance.now()+500}
 if(gesture.vertical)suppressClickUntil=performance.now()+500;
 gesture=null;
}
reader.addEventListener('pointerup',stopGesture);
reader.addEventListener('pointercancel',stopGesture);
reader.addEventListener('click',e=>{
 if(performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();return}
 if(mode!=='reading'||turning||e.target.closest('a,button'))return;
 const r=reader.getBoundingClientRect();step(e.clientX<r.left+r.width/2?-1:1);
},true);
function last(){return pf.getOrientation()==='portrait'?photos.length:Math.max(1,photos.length-1)}
function step(dir){if(mode!=='reading'||turning)return;const i=pf.getCurrentPageIndex();if(dir<0&&i<=1||dir>0&&i>=last())return;dir>0?pf.flipNext():pf.flipPrev()}
listen(window,'keydown',e=>{if(mode==='shelf'||e.repeat)return;if(e.key==='Escape')closeBook();if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)});
listen(window,'resize',()=>{if(!stage.hidden){layout();if(flyer&&mode==='retrieving')place(phase);if(mode==='reading')gs.set(reader,{x:0})}});


const stopReveal=(()=>{
 const host=root.querySelector('#shelf-reveal');
 if(!host||!window.IntersectionObserver||!host.animate)return;
 const preferences=matchMedia('(prefers-reduced-motion: reduce)');
 const config={duration:1000,mobileDuration:850,distance:24,mobileDistance:14,easing:'cubic-bezier(0.22,1,0.36,1)'};
 let animation,observer,done=false;
 host.dataset.reveal='waiting';
 host.style.opacity='0';
 function finish(){
  if(done)return;done=true;observer?.disconnect();animation?.cancel();
  host.style.removeProperty('opacity');host.style.removeProperty('transform');host.style.removeProperty('will-change');
  host.dataset.reveal='complete';
 }
 function enter(){
  if(done||animation)return;observer.disconnect();host.dataset.reveal='entering';
  const mobile=matchMedia('(max-width:699px)').matches,quiet=preferences.matches;
  host.style.willChange=quiet?'opacity':'transform, opacity';
  const frames=quiet?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY('+(mobile?config.mobileDistance:config.distance)+'px)'},{opacity:1,transform:'translateY(0)'}];
  animation=host.animate(frames,{duration:quiet?180:mobile?config.mobileDuration:config.duration,easing:config.easing,fill:'both'});
  animation.finished.then(finish).catch(()=>{});
 }
 observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))enter()},{threshold:.18,rootMargin:'0px 0px -5% 0px'});
 observer.observe(host);
 // Finish before origin coordinates are read for picking up a book.
 host.addEventListener('pointerdown',finish,{capture:true});
 host.addEventListener('focusin',finish,{capture:true});
 preferences.addEventListener('change',()=>{if(animation)finish()});
 listen(window,'pagehide',finish,{once:true});return finish;
})();



 /* Artwork changes paint only; page geometry and physical animation stay shared. */
 albumModel.seed();
 let neighbors=[];
 function styleVolume(volume,year){
  const theme=themes[year]||{};
  const page=pageSize(year);volume.style.aspectRatio=page.width+'/'+page.height;
  volume.classList.toggle('has-custom-front',!!theme.front);
  volume.classList.toggle('has-custom-spine',!!theme.spine);
  volume.style.setProperty('--annual-front',theme.front?themeImage(theme.front):year===2026?themeImage(assets['front.webp']):'none');
  volume.style.setProperty('--annual-spine',theme.spine?themeImage(theme.spine):year===2026?themeImage(assets['binding.webp']):'none');
  const spine=volume.querySelector('.spine');
  spine.replaceChildren();
  if(!theme.spine&&year!==2026){const label=document.createElement('span');label.className='spine-year';label.textContent=String(year);spine.append(label)}
  spine.style.setProperty('background-image','var(--annual-spine)','important');
  spine.style.setProperty('color',theme.spine?'transparent':year===2026?'':'#24476b','important');
 }
 function applyYearTheme(){
  const theme=themes[activeYear]||{};
  for(const part of ['front','spine','left','right'])viewBody.style.setProperty('--annual-'+part,theme[part]?themeImage(theme[part]):part==='front'||part==='spine'?activeYear===2026?themeImage(assets[part==='front'?'front.webp':'binding.webp']):'none':themeImage(assets['paper.webp']));
  viewBody.dataset.albumYear=activeYear;viewBody.dataset.frontCustom=String(!!theme.front);viewBody.dataset.spineCustom=String(!!theme.spine);
  book.ariaLabel='打开 '+activeYear+' 年相册';stage.ariaLabel=activeYear+' 精彩瞬间';
  vol.querySelector('.face').innerHTML=jacket(activeYear);
  styleVolume(vol,activeYear);
 }
 function refreshBooks(){
  neighbors.forEach(b=>{gs.killTweensOf([b.firstElementChild,b.querySelector('.contact')]);b.remove()});neighbors=[];const depth=shelfDepth();styleVolume(vol,activeYear);
  years.forEach((year,i)=>{
   const x=(i-(years.length-1)/2)*depth*1.25;
   if(year===activeYear){book.style.left='calc(50% + '+x+'px)';return}
   const el=document.createElement('button');el.className='shelf-year-book';el.type='button';el.ariaLabel='打开 '+year+' 年相册';el.style.left='calc(50% + '+x+'px)';
   el.innerHTML='<span class="volume"><span class="back"></span><span class="fore"></span><span class="spine">'+year+'</span><span class="face">'+jacket(year)+'</span></span><span class="contact"></span>';
   const volume=el.firstElementChild;gs.set(volume,{rotationY:90,x:depth});volume.style.setProperty('--depth',depth+'px');styleVolume(volume,year);
   bindHover(el);
   el.onclick=()=>{if(mode!=='shelf')return;const lift=+gs.getProperty(volume,'y');gs.killTweensOf([vol,contact]);gs.set(vol,{y:lift});activeYear=year;applyYearTheme();reflowAlbum();refreshBooks();book.click()};slots.append(el);neighbors.push(el);
  });
 }
 applyYearTheme();
 refreshBooks();listen(window,'resize',()=>{if(mode==='shelf')refreshBooks()});
 if(!years.length){book.hidden=true;slots.insertAdjacentHTML('beforeend','<p class="album-empty" role="status">精彩瞬间整理中</p>')}
 if(defaultAlbum.autoOpen&&!previewYear){
  autoObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)&&mode==='shelf')openBook(defaultAlbum.month)},{threshold:.35});
  autoObserver.observe(host);
 }
 return {isReading:()=>mode!=='shelf',destroy(){disposed=true;flightTween?.kill();pauseTween?.kill();closingTween?.kill();centering?.kill();foley.stop();autoObserver?.disconnect();stopReveal?.();shelfObserver.disconnect();listeners.forEach(off=>off());pf?.destroy();gs.killTweensOf([vol,shelf,reader,contact,flyer]);host.style.zIndex='';root.replaceChildren();}};
}
