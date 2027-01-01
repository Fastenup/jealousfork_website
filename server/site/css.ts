// Kian Sites v2 design system. Colours, fonts and radii come from the site theme.
// Inlined into every page (no render-blocking request). Motion is opt-in and respects reduced motion.
import { SITE } from "./config";

const { colors: c, fonts: f, radius, radiusSmall } = SITE.theme;
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",");
const rgb = { ink: channels(c.ink), paper: channels(c.paper), cream: channels(c.cream), shade: channels(c.shade) };
/** Colours in :root are written short when possible, as CSS allows. */
const short = (hex: string) => (/^#(.)\1(.)\2(.)\3$/i.test(hex) ? `#${hex[1]}${hex[3]}${hex[5]}` : hex);

const fontFaces = [
  `@font-face{font-family:${f.display.family};src:url(${f.display.src}) format("woff2");font-weight:${f.display.weight};font-display:swap}`,
  `@font-face{font-family:${f.fallback.family};src:${f.fallback.local.map((n) => `local("${n}")`).join(",")};size-adjust:${f.fallback.sizeAdjust};ascent-override:${f.fallback.ascent};descent-override:${f.fallback.descent}}`,
  ...f.body.faces.map((b) => `@font-face{font-family:${f.body.family};src:url(${b.src}) format("woff2");font-weight:${b.weight};font-display:swap}`),
].join("\n");

const rootVars = `:root{--ink:${c.ink};--paper:${c.paper};--oat:${c.oat};--oat2:${c.oat2};--cream:${c.cream};--white:${short(c.white)};--mute:${c.mute};--dmute:${c.dmute};--line:rgba(${rgb.ink},.13);--dline:rgba(${rgb.cream},.16);
--display:"${f.display.family}","${f.fallback.family}",system-ui,sans-serif;--sans:${f.body.family},system-ui,-apple-system,"Segoe UI",sans-serif;--pad:clamp(20px,4.4vw,72px);--r:${radius};--rs:${radiusSmall};--ease:cubic-bezier(.2,.7,.2,1)}`;

export const CSS = `
${fontFaces}
${rootVars}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-padding-top:88px}
body{background:var(--paper);color:var(--ink);font:400 16px/1.6 var(--sans);-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%;height:auto}
a{color:inherit;text-decoration-thickness:1px;text-underline-offset:4px}
:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:6px}
h1,h2,h3{font-family:var(--display);font-weight:640;line-height:.9;letter-spacing:-.012em;text-wrap:balance}
h1{font-size:clamp(3.3rem,12.6vw,10.5rem)}
h2{font-size:clamp(2.7rem,8.2vw,7rem)}
h3{font-size:1.55rem;line-height:1;font-weight:600}
h1 em,h2 em{font-style:normal;color:var(--mute)}
p{text-wrap:pretty}
.wrap{max-width:1480px;margin:0 auto;padding-inline:var(--pad)}
.sec{padding-block:clamp(72px,10vw,152px)}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font:600 .78rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.eyebrow::before{content:"";width:22px;height:1.5px;background:currentColor}
.lead{font-size:clamp(1.06rem,1.35vw,1.28rem);line-height:1.55;max-width:52ch;color:var(--mute)}
.skip{position:absolute;left:-999px}.skip:focus{left:8px;top:8px;background:var(--white);padding:10px 14px;z-index:99;border-radius:10px}

/* buttons: solid pills, never outlines */
.btn{--bg:var(--ink);--fg:var(--white);display:inline-flex;align-items:center;gap:12px;min-height:54px;padding:0 9px 0 26px;border-radius:999px;background:var(--bg);color:var(--fg);font:600 1rem/1 var(--sans);text-decoration:none;white-space:nowrap;transition:transform .35s var(--ease)}
.btn i{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--fg);color:var(--bg);transition:transform .45s var(--ease)}
.btn i svg{width:15px;height:15px}
.btn:hover i{transform:rotate(-45deg)}
.btn:active{transform:scale(.98)}
.btn.light{--bg:var(--white);--fg:var(--ink)}
.btn.oat{--bg:var(--oat);--fg:var(--ink)}
.btn.glass{--bg:rgba(255,255,255,.16);--fg:var(--white);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.btn.glass i{background:var(--white);color:var(--ink)}
.btn.sm{min-height:44px;padding:0 20px;font-size:.92rem}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:34px}
.status{display:inline-flex;align-items:center;gap:10px;min-height:36px;padding:0 16px 0 14px;border-radius:999px;background:var(--oat);font:600 .82rem/1 var(--sans)}
.status::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor;opacity:.45}
.status.open::before{opacity:1;animation:ping 2.4s infinite}
@keyframes ping{0%{box-shadow:0 0 0 0 rgba(${rgb.ink},.35)}70%,100%{box-shadow:0 0 0 9px rgba(${rgb.ink},0)}}

/* header */
header.top{position:sticky;top:0;z-index:40;transition:background .4s,color .4s,box-shadow .4s;background:rgba(${rgb.paper},.88);-webkit-backdrop-filter:saturate(1.4) blur(16px);backdrop-filter:saturate(1.4) blur(16px);box-shadow:0 1px 0 var(--line)}
header.top.over{position:fixed;left:0;right:0;background:transparent;color:var(--white);box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
header.top.over .logo img{filter:invert(1)}
header.top:has(details[open]){-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
header.top.over.solid{background:rgba(${rgb.paper},.9);color:var(--ink);box-shadow:0 1px 0 var(--line);-webkit-backdrop-filter:saturate(1.4) blur(16px);backdrop-filter:saturate(1.4) blur(16px)}
header.top.over.solid .logo img{filter:none}
.bar{display:flex;align-items:center;gap:20px;height:74px}
.logo{margin-right:auto;display:block;padding:4px 0}
.logo img{height:54px;width:auto;transition:filter .4s}
nav.main{display:none;gap:4px;font:600 .94rem/1 var(--sans)}
nav.main a{text-decoration:none;padding:12px 15px;border-radius:999px;transition:background .3s}
nav.main a:hover{background:rgba(127,120,110,.16)}
nav.main a[aria-current]{background:rgba(127,120,110,.22)}
.top .btn{display:none}
.top.over:not(.solid) .btn{--bg:var(--white);--fg:var(--ink)}
details.mm summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;min-height:44px;padding:0 5px 0 16px;border-radius:999px;font:600 .94rem/1 var(--sans);position:relative;z-index:62}
details.mm summary::-webkit-details-marker{display:none}
details.mm summary b{display:grid;gap:5px;width:36px;height:36px;place-content:center;border-radius:50%;background:currentColor}
details.mm summary b::before,details.mm summary b::after{content:"";width:14px;height:1.6px;background:var(--paper);transition:transform .35s var(--ease)}
.top.over:not(.solid) details.mm summary b::before,.top.over:not(.solid) details.mm summary b::after{background:var(--ink)}
details.mm[open] summary{color:var(--cream)}
details.mm[open] summary b::before,details.mm[open] summary b::after{background:var(--ink)!important}
details.mm[open] summary b::before{transform:translateY(3.3px) rotate(45deg)}
details.mm[open] summary b::after{transform:translateY(-3.3px) rotate(-45deg)}
.sheet{position:fixed;inset:0;z-index:61;background:var(--ink);color:var(--cream);padding:104px var(--pad) 120px;display:flex;flex-direction:column;overflow:auto}
.sheet a{font:640 clamp(2.4rem,11vw,4rem)/1.08 var(--display);text-decoration:none;padding:3px 0}
.sheet p{margin-top:auto;padding-top:32px;color:var(--dmute);font-size:.95rem}
@media(min-width:900px){.top .btn{display:inline-flex}}
@media(min-width:1040px){nav.main{display:flex}details.mm{display:none}}

/* home hero */
.hero{position:relative;min-height:max(640px,100svh);color:var(--white);background:var(--ink);overflow:hidden;isolation:isolate}
.hero picture,.hero picture img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.hero::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(${rgb.shade},.6) 0%,rgba(${rgb.shade},.22) 40%,rgba(${rgb.shade},.12) 55%,rgba(${rgb.shade},.78) 100%)}
.hero .in{display:flex;flex-direction:column;justify-content:space-between;gap:32px;padding-top:100px;padding-bottom:96px;min-height:max(640px,100svh)}
.hero h1{font-size:clamp(3.7rem,15.6vw,12.4rem);max-width:10ch;margin-top:20px;text-shadow:0 2px 30px rgba(0,0,0,.16)}
.hero h1 em{color:rgba(255,255,255,.8)}
@media(min-width:900px){.hero::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,rgba(${rgb.shade},.5),rgba(${rgb.shade},0) 70%)}}
.hero .status{background:rgba(255,255,255,.16);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.hero .status.open::before{animation:pingw 2.4s infinite}
@keyframes pingw{0%{box-shadow:0 0 0 0 rgba(255,255,255,.5)}70%,100%{box-shadow:0 0 0 9px rgba(255,255,255,0)}}
.hero .foot{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:28px}
.hero .lead{color:rgba(255,255,255,.9)}
.hero .actions{margin-top:24px}
.laurel{display:flex;align-items:center;gap:14px}
.laurel img{width:96px;height:auto;filter:invert(1)}
.laurel span{font:600 .82rem/1.35 var(--sans);max-width:16ch}
@media(min-width:900px){.hero .in{padding-bottom:52px}.hero h1{max-width:none}}
@media(max-width:899px){.hero .laurel{display:none}}
@media(prefers-reduced-motion:no-preference){.hero picture img{animation:settle 2.4s var(--ease) both}.hero h1,.phead h1{animation:rise 1.1s var(--ease) both}@keyframes settle{from{transform:scale(1.08)}}@keyframes rise{from{transform:translateY(30px)}}}

/* facts row */
.facts{display:grid;border-bottom:1px solid var(--line)}
.facts>div{padding:22px 0;border-top:1px solid var(--line)}
.facts dt{font:600 .74rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:8px}
.facts dd{font:600 1.05rem/1.4 var(--sans)}
.facts a{text-decoration:none}
@media(min-width:900px){.facts{grid-template-columns:repeat(3,1fr)}.facts>div{padding:30px 28px 30px 0}.facts>div+div{border-left:1px solid var(--line);padding-left:28px}}

/* intro statement */
.statement{font:600 clamp(2.1rem,5.6vw,4.8rem)/1.02 var(--display);letter-spacing:-.01em;max-width:19ch}
.statement .pic{display:inline-block;vertical-align:middle;width:1.9em;height:.92em;border-radius:999px;overflow:hidden;margin:0 .05em;transform:translateY(-.05em);background:var(--oat)}
.statement .pic img{width:100%;height:100%;object-fit:cover}
.statement span{color:var(--mute)}
.intro{display:grid;gap:44px;align-items:end}
@media(min-width:1100px){.intro{grid-template-columns:1fr auto}}
.award{display:flex;align-items:center;gap:20px;padding:18px 28px 18px 18px;border-radius:var(--r);background:var(--white);max-width:430px}
.award img{width:108px;height:auto;flex:none}
.award b{display:block;font:640 1.6rem/1 var(--display)}
.award span{display:block;margin-top:6px;font-size:.95rem;line-height:1.4;color:var(--mute)}

/* marquee */
.marquee{overflow:hidden;background:var(--ink);color:var(--cream);padding-block:24px;white-space:nowrap}
.marquee div{display:inline-flex;animation:slide 52s linear infinite}
.marquee span{font:600 clamp(1.7rem,3.6vw,3rem)/1 var(--display);padding-left:.55em;display:inline-flex;align-items:center;gap:.55em}
.marquee span::after{content:"";width:.3em;height:.3em;border-radius:50%;background:var(--oat2)}
@keyframes slide{to{transform:translateX(-50%)}}
@media(prefers-reduced-motion:reduce){.marquee div{animation:none}}

/* section heads */
.shead{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:24px 40px;margin-bottom:clamp(36px,5vw,64px)}
.shead .lead{margin-top:18px}
.shead h2{margin-top:18px}

/* media and cards */
.media{position:relative;overflow:hidden;border-radius:var(--r);background:var(--oat);isolation:isolate}
.media img{width:100%;height:100%;object-fit:cover;transition:transform 1.1s var(--ease)}
a:hover .media img,.card:hover .media img{transform:scale(1.045)}
.tag{position:absolute;left:14px;top:14px;z-index:1;display:inline-flex;align-items:center;min-height:32px;padding:0 13px;border-radius:999px;background:var(--white);color:var(--ink);font:600 .88rem/1 var(--sans)}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:min(76vw,360px);gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:var(--pad);padding-inline:var(--pad);margin-inline:calc(var(--pad)*-1);padding-bottom:6px;scrollbar-width:none}
.rail::-webkit-scrollbar{display:none}
.rail>*{scroll-snap-align:start}
.card{display:block;text-decoration:none}
.card .media{aspect-ratio:4/5}
.card .cname{margin-top:16px;font-size:1.55rem;line-height:1;font-weight:600}
.card p{margin-top:8px;color:var(--mute);font-size:.95rem}
@media(min-width:900px){.rail{grid-auto-flow:row;grid-template-columns:repeat(4,1fr);overflow:visible;margin:0;padding:0;gap:22px}.rail.stagger>:nth-child(even){margin-top:80px}.rail.three{grid-template-columns:repeat(3,1fr)}}

/* index list */
.index{list-style:none;border-top:1px solid var(--line)}
.index a{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:8px 18px;padding:22px 0;border-bottom:1px solid var(--line);text-decoration:none}
.index .n{font:600 .82rem/1 var(--sans);color:var(--mute);align-self:start;padding-top:.6em;min-width:2.2ch}
.index h3{font-size:clamp(2.5rem,8vw,6.4rem);line-height:.9;transition:transform .5s var(--ease)}
.index p{grid-column:2;color:var(--mute);font-size:.98rem;max-width:42ch}
.index .media{grid-row:1/span 2;grid-column:3;width:84px;aspect-ratio:1;border-radius:var(--rs)}
@media(min-width:900px){.index a{grid-template-columns:70px 1.15fr 1fr 220px;padding:26px 0}.index p{grid-column:3}.index .media{grid-row:auto;grid-column:4;width:220px;aspect-ratio:3/2;justify-self:end}.index a:hover h3{transform:translateX(14px)}}

/* tone sections */
.dark{background:var(--ink);color:var(--cream)}
.dark .lead,.dark .eyebrow,.dark h2 em{color:var(--dmute)}
.oat{background:var(--oat)}
.white{background:var(--white)}
.oat .status,.white .status{background:var(--paper)}
.split{display:grid;gap:44px;align-items:center}
.split .media{aspect-ratio:4/5}
.split .media.wide{aspect-ratio:3/2}
@media(min-width:960px){.split{grid-template-columns:1.1fr 1fr;gap:clamp(48px,7vw,120px)}.split.flip>:first-child{order:2}}
.band{position:relative;height:min(86vh,62vw);min-height:420px;overflow:hidden;background:var(--ink)}
.band img{width:100%;height:100%;object-fit:cover}

/* page hero (inner pages) */
.phead{padding-top:clamp(28px,5vw,64px);padding-bottom:clamp(40px,5vw,72px)}
.crumbs{display:flex;gap:8px;font-size:.86rem;color:var(--mute);margin-bottom:24px}
.crumbs a{text-decoration:none}
.phead h1{margin-top:22px;max-width:13ch}
.phead .meta{display:grid;gap:26px;margin-top:clamp(28px,4vw,52px)}
.phead .actions{margin-top:0}
@media(min-width:960px){.phead .meta{grid-template-columns:1fr auto;align-items:end;gap:48px}}
.strip{padding-bottom:clamp(72px,9vw,136px)}
@media(min-width:900px){.strip .rail{grid-template-columns:1.3fr 1fr 1fr 1fr;align-items:start}.strip .rail>:nth-child(2){margin-top:96px}.strip .rail>:nth-child(3){margin-top:36px}.strip .rail>:nth-child(4){margin-top:132px}.strip .rail.n3{grid-template-columns:1.3fr 1fr 1fr}}

/* dish tables */
.tables{display:grid;gap:64px}
table.dishes{width:100%;border-collapse:collapse}
table.dishes caption{text-align:left;font:640 clamp(2rem,4.4vw,3.4rem)/1 var(--display);padding-bottom:20px}
table.dishes thead,table.hours thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
table.dishes tr{border-top:1px solid var(--line)}
table.dishes tbody tr:last-child{border-bottom:1px solid var(--line)}
table.dishes th,table.dishes td{text-align:left;vertical-align:baseline;padding:20px 0}
table.dishes tbody th{font:600 1.12rem/1.3 var(--sans);padding-right:24px;width:34%}
table.dishes td.desc{color:var(--mute);font-size:.95rem;padding-right:24px}
table.dishes td.p{text-align:right;white-space:nowrap;font:640 1.5rem/1 var(--display)}
@media(max-width:700px){table.dishes,table.dishes tbody{display:block}table.dishes caption{display:block}table.dishes tr{display:grid;grid-template-columns:1fr auto;column-gap:16px;padding:16px 0}table.dishes th,table.dishes td{padding:0}table.dishes tbody th{width:auto}table.dishes td.p{grid-row:1;grid-column:2}table.dishes td.desc{grid-column:1/-1;margin-top:6px}table.dishes td.desc:empty{display:none}}

/* full menu */
.chips{position:sticky;top:74px;z-index:20;background:rgba(${rgb.paper},.9);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border-block:1px solid var(--line)}
.chips .wrap{display:flex;gap:8px;overflow-x:auto;padding-block:12px;scrollbar-width:none}
.chips .wrap::-webkit-scrollbar{display:none}
.chips a{flex:none;display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:999px;background:var(--oat);font:600 .9rem/1 var(--sans);text-decoration:none;transition:background .3s,color .3s}
.chips a.on,.chips a:hover{background:var(--ink);color:var(--white)}
.msec{padding-top:clamp(56px,7vw,96px)}
.msec>header{display:flex;align-items:baseline;justify-content:space-between;gap:20px;padding-bottom:20px;border-bottom:1.5px solid var(--ink)}
.msec h2{font-size:clamp(2.5rem,6vw,4.8rem)}
.msec .count{font:600 .85rem var(--sans);color:var(--mute);white-space:nowrap}
.list{display:grid;column-gap:56px}
@media(min-width:960px){.list{grid-template-columns:1fr 1fr}}
.dish{display:grid;grid-template-columns:1fr auto;gap:6px 18px;padding:20px 0;border-bottom:1px solid var(--line);align-items:start}
.dish.pic{grid-template-columns:76px 1fr auto}
.dish img{width:76px;height:76px;object-fit:cover;border-radius:var(--rs);grid-row:span 2}
.dish h3{font:600 1.08rem/1.3 var(--sans);letter-spacing:0}
.dish .price{font:640 1.4rem/1 var(--display);grid-row:1;grid-column:-2;white-space:nowrap}
.dish p{grid-column:1/-1;font-size:.92rem;color:var(--mute);line-height:1.5}
.dish.pic p{grid-column:2/4}

/* hours and visit */
.addr{font:640 clamp(2.7rem,6.8vw,6rem)/.92 var(--display);letter-spacing:-.01em;margin-top:22px}
table.hours{width:100%;border-collapse:collapse;margin-top:36px}
table.hours caption{text-align:left;font:600 .74rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute);padding-bottom:14px}
table.hours th,table.hours td{text-align:left;padding:13px 0;border-top:1px solid var(--line);font-weight:400}
table.hours td{text-align:right}
table.hours tr.today th,table.hours tr.today td{font-weight:600}
table.hours tr.today th::after{content:"Today";margin-left:10px;padding:3px 9px;border-radius:999px;background:var(--ink);color:var(--white);font-size:.72rem;vertical-align:2px}

/* faq */
.faq{border-top:1px solid var(--line)}
.qa{border-bottom:1px solid var(--line)}
.qa summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:24px;padding:24px 0}
.qa summary::-webkit-details-marker{display:none}
.qa h3{font:600 clamp(1.1rem,1.6vw,1.3rem)/1.35 var(--sans);letter-spacing:0}
.qa summary i{flex:none;position:relative;width:38px;height:38px;border-radius:50%;background:var(--oat);transition:background .3s}
.qa summary i::before,.qa summary i::after{content:"";position:absolute;left:50%;top:50%;width:13px;height:1.6px;margin:-.8px 0 0 -6.5px;background:var(--ink)}
.qa summary i::after{transform:rotate(90deg);transition:transform .4s var(--ease)}
.qa[open] summary i{background:var(--ink)}.qa[open] summary i::before,.qa[open] summary i::after{background:var(--white)}
.qa[open] summary i::after{transform:rotate(0)}
.qa p{padding:0 56px 26px 0;color:var(--mute);max-width:70ch}
.faqgrid{display:grid;gap:40px}
@media(min-width:960px){.faqgrid{grid-template-columns:1fr 1.5fr;gap:96px}.faqgrid>div:first-child{position:sticky;top:110px;align-self:start}}
.links{display:flex;flex-wrap:wrap;gap:8px;margin-top:44px}
.links a{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:var(--oat);font:600 .92rem/1 var(--sans);text-decoration:none;transition:background .3s,color .3s}
.links a:hover{background:var(--ink);color:var(--white)}

/* gallery and prose */
.masonry{columns:2 150px;column-gap:12px}
.masonry figure{break-inside:avoid;margin-bottom:12px}
@media(min-width:900px){.masonry{columns:3;column-gap:22px}.masonry figure{margin-bottom:22px}}
.narrow{max-width:900px}
.prose h1{font-size:clamp(2.6rem,6vw,4.4rem);margin-bottom:24px}.prose h2{font:640 1.9rem/1 var(--display);margin:44px 0 14px}.prose h3{margin:22px 0 8px;font:600 1.1rem var(--sans)}.prose p,.prose ul{margin-bottom:14px}.prose ul{padding-left:20px}

/* cta + footer */
footer{background:var(--ink);color:var(--cream);font-size:.95rem;padding-bottom:96px}
.cta{display:grid;gap:30px;align-items:end;padding-block:clamp(72px,9vw,128px);border-bottom:1px solid var(--dline)}
.cta p.d{font:640 clamp(3rem,10vw,8.6rem)/.9 var(--display);letter-spacing:-.012em;max-width:12ch}
.cta p.d span{color:var(--dmute)}
@media(min-width:960px){.cta{grid-template-columns:1fr auto}}
footer .cols{display:grid;gap:40px;padding-block:56px}
@media(min-width:900px){footer .cols{grid-template-columns:1.4fr 1fr 1fr 1fr}footer{padding-bottom:0}}
footer h2{font:600 .74rem/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--dmute);margin-bottom:16px}
footer ul{list-style:none}footer li a{display:inline-block;padding:6px 0;text-decoration:none}
footer li a:hover{text-decoration:underline}
footer p a{text-decoration:none}
footer .base{padding-block:22px 28px;border-top:1px solid var(--dline);display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between;color:var(--dmute);font-size:.84rem}
footer .base a{color:var(--cream)}

/* quick add and the order bar */
.add{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:84px;padding:0 16px;border:0;border-radius:999px;background:var(--ink);color:var(--white);font:600 .92rem/1 var(--sans);text-decoration:none;white-space:nowrap;cursor:pointer}
.add:active{transform:scale(.96)}
.dish .add{grid-column:1/-1;justify-self:end}
.dish.pic .add{grid-column:2/4}
.card .add{margin-top:12px}
table.dishes td.a{text-align:right;padding-left:16px;width:1%;vertical-align:middle}
@media(max-width:700px){table.dishes td.a{grid-column:1/-1;justify-self:end;width:auto;padding:10px 0 0}}
.vieworder{position:fixed;left:10px;right:10px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:50;display:flex;align-items:center;justify-content:space-between;min-height:56px;padding:0 24px;border-radius:999px;background:var(--white);color:var(--ink);border:1.5px solid var(--ink);box-shadow:0 10px 40px rgba(0,0,0,.22);font:600 1rem/1 var(--sans);text-decoration:none}
.vieworder[hidden]{display:none}
.has-order footer{padding-bottom:180px}
@media(min-width:900px){.vieworder{left:auto;right:24px;bottom:24px;min-width:300px}.has-order footer{padding-bottom:100px}}

/* phone dock */
.dock{position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:50;display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:4px;padding:5px;border-radius:999px;background:rgba(${rgb.ink},.92);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 10px 40px rgba(0,0,0,.22)}
.dock a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:50px;border-radius:999px;color:var(--cream);font:600 .92rem/1 var(--sans);text-decoration:none}
.dock a:first-child{background:var(--cream);color:var(--ink)}
.dock svg{width:17px;height:17px}
@media(min-width:900px){.dock{display:none}}
/* Kian floating button (only present when KIAN_EMBED=on): sit above the phone dock */
@media(max-width:899px){button[data-kian-reserve]{bottom:calc(80px + env(safe-area-inset-bottom))!important;right:10px!important}}

/* scroll reveal: only when JS runs and motion is welcome */
@media(prefers-reduced-motion:no-preference){.js .rv{opacity:0;transform:translateY(34px);transition:opacity .9s var(--ease),transform .9s var(--ease)}.js .rv.in{opacity:1;transform:none}.js .rv.d1{transition-delay:.08s}.js .rv.d2{transition-delay:.16s}.js .rv.d3{transition-delay:.24s}}
@media(prefers-reduced-motion:reduce){.media img{transition:none}}
`;

/** Styles only some sites use, so the others do not ship them. */
export const REVIEWS_CSS = `.quotes{display:grid;gap:22px}@media(min-width:900px){.quotes{grid-template-columns:repeat(3,1fr)}}.quotes figure{background:var(--white);border-radius:var(--r);padding:28px}.quotes blockquote{font:600 1.35rem/1.3 var(--display)}.quotes figcaption{margin-top:16px;color:var(--mute);font-size:.9rem}`;
export const DEMO_CSS = `.demo-label{position:fixed;left:12px;bottom:84px;z-index:80;padding:9px 16px;border-radius:999px;background:#ffd400;color:#111;font:600 .85rem/1 var(--sans);box-shadow:0 4px 18px rgba(0,0,0,.25)}@media(min-width:900px){.demo-label{bottom:16px}}`;
