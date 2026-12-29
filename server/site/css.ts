// Editorial black, white and beige system. Inlined into every page (no render-blocking request).
export const CSS = `
@font-face{font-family:Fraunces;src:url(/fonts/fraunces-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Fraunces;src:url(/fonts/fraunces-latin-400-italic.woff2) format("woff2");font-weight:400;font-style:italic;font-display:swap}
@font-face{font-family:Inter;src:url(/fonts/inter-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Inter;src:url(/fonts/inter-latin-600-normal.woff2) format("woff2");font-weight:600;font-display:swap}
:root{--ink:#11100e;--paper:#f5f0e7;--sand:#e9e1d2;--line:#d8cdb9;--mute:#5c564c;--white:#fff;--serif:Fraunces,Georgia,serif;--sans:Inter,system-ui,sans-serif;--pad:clamp(20px,5vw,64px)}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{background:var(--paper);color:var(--ink);font:400 16px/1.6 var(--sans)}
img{display:block;max-width:100%;height:auto}
a{color:inherit;text-underline-offset:3px}
h1,h2,h3{font-family:var(--serif);font-weight:400;line-height:1.05;letter-spacing:-.015em;text-wrap:balance}
h1{font-size:clamp(2.6rem,7vw,5.5rem)}
h2{font-size:clamp(2rem,4.4vw,3.4rem)}
h3{font-size:1.4rem;line-height:1.2}
em{font-style:italic}
.wrap{max-width:1320px;margin:0 auto;padding-inline:var(--pad)}
.sec{padding-block:clamp(56px,8vw,112px)}
.kicker{font:600 .72rem/1.4 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--mute);margin-bottom:16px}
.lead{font-size:clamp(1.05rem,1.6vw,1.25rem);max-width:56ch;margin-top:20px}
.skip{position:absolute;left:-999px}.skip:focus{left:8px;top:8px;background:var(--white);padding:8px 12px;z-index:99}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 26px;border:1px solid var(--ink);font:600 .76rem/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;text-decoration:none;background:var(--ink);color:var(--white)}
.btn.alt{background:transparent;color:var(--ink)}
.btn:hover{background:#3a362f;color:var(--white)}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:32px}
header.top{border-bottom:1px solid var(--line);background:var(--paper);position:sticky;top:0;z-index:20}
.bar{display:flex;align-items:center;justify-content:space-between;height:68px;gap:16px}
.logo img{height:52px;width:auto}
nav.main{display:none;gap:28px;font:600 .74rem/1 var(--sans);letter-spacing:.14em;text-transform:uppercase}
nav.main a{text-decoration:none;padding:12px 0}
nav.main a[aria-current]{border-bottom:1px solid var(--ink)}
.bar .btn{display:none;min-height:42px}
details.menu summary{list-style:none;cursor:pointer;font:600 .74rem/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;padding:16px 0 16px 16px}
details.menu summary::-webkit-details-marker{display:none}
details.menu div{position:absolute;left:0;right:0;top:68px;background:var(--paper);border-bottom:1px solid var(--line);padding:8px var(--pad) 24px;display:grid}
details.menu div a{font:400 1.6rem/1.2 var(--serif);text-decoration:none;padding:10px 0;border-bottom:1px solid var(--line)}
@media(min-width:1000px){nav.main{display:flex}.bar .btn{display:inline-flex}details.menu{display:none}}
.hero{display:grid;gap:0}
.hero .copy{padding:40px var(--pad) 48px;align-self:center}
.hero figure img{width:100%;aspect-ratio:4/5;object-fit:cover;max-height:72vh}
@media(min-width:900px){.hero{grid-template-columns:1.05fr .95fr;min-height:calc(100vh - 68px)}.hero figure img{height:100%;max-height:calc(100vh - 68px);aspect-ratio:auto}.hero .copy{padding:64px var(--pad)}}
.status{display:inline-flex;align-items:center;gap:10px;font:600 .72rem/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;margin-bottom:24px}
.status::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ink)}
.strip{background:var(--ink);color:var(--paper);font-size:.9rem}
.strip .wrap{display:flex;flex-wrap:wrap;gap:8px 40px;justify-content:space-between;padding-block:18px}
.grid{display:grid;gap:36px 20px;grid-template-columns:repeat(2,minmax(0,1fr));margin-top:40px}
@media(min-width:900px){.grid{grid-template-columns:repeat(4,minmax(0,1fr))}.grid.three{grid-template-columns:repeat(3,minmax(0,1fr))}}
.card img{width:100%;aspect-ratio:4/5;object-fit:cover;background:var(--sand)}
.card h3{margin-top:14px;font-size:clamp(1.1rem,2vw,1.4rem)}
.card p{font-size:.9rem;color:var(--mute);margin-top:6px}
.price{font:600 .85rem var(--sans);margin-top:8px;display:block}
.tile{text-decoration:none;display:block}
.split{display:grid;gap:32px;align-items:center}
@media(min-width:900px){.split{grid-template-columns:1fr 1fr;gap:72px}.split.flip>:first-child{order:2}}
.split img{width:100%;object-fit:cover}
.sand{background:var(--sand)}
.white{background:var(--white)}
.dark{background:var(--ink);color:var(--paper)}
.dark .kicker{color:#c9bfae}.dark .btn{background:var(--paper);color:var(--ink);border-color:var(--paper)}.dark .btn.alt{background:transparent;color:var(--paper)}
table{width:100%;border-collapse:collapse;margin-top:32px;font-size:.95rem}
caption{text-align:left;font:600 .72rem/1.4 var(--sans);letter-spacing:.18em;text-transform:uppercase;color:var(--mute);padding-bottom:12px}
th,td{text-align:left;vertical-align:top;padding:14px 12px 14px 0;border-bottom:1px solid var(--line)}
thead th{font:600 .72rem var(--sans);letter-spacing:.14em;text-transform:uppercase;border-bottom:1px solid var(--ink)}
tbody th{font:400 1.12rem/1.3 var(--serif);width:42%}
td:last-child,th:last-child{text-align:right;white-space:nowrap;padding-right:0}
table.hours tbody th{width:auto;font:400 1rem var(--sans)}
.qa{border-top:1px solid var(--line);padding:24px 0;max-width:760px}
.qa h3{font-size:1.3rem}.qa p{margin-top:8px;color:var(--mute)}
.narrow{max-width:860px}
.crumbs{font-size:.8rem;color:var(--mute);padding-top:24px}
.chips{position:sticky;top:68px;z-index:10;background:var(--paper);border-bottom:1px solid var(--line)}
.chips .wrap{display:flex;gap:24px;overflow-x:auto;padding-block:14px;white-space:nowrap;font:600 .72rem var(--sans);letter-spacing:.14em;text-transform:uppercase;scrollbar-width:none}
.chips a{text-decoration:none;padding:4px 0}
.msec{padding-top:56px;scroll-margin-top:110px}
.dishes{display:grid;gap:0 48px;margin-top:16px}
@media(min-width:900px){.dishes{grid-template-columns:1fr 1fr}}
.dish{display:grid;grid-template-columns:1fr auto;gap:4px 16px;padding:18px 0;border-bottom:1px solid var(--line)}
.dish.pic{grid-template-columns:88px 1fr auto}
.dish img{width:88px;height:88px;object-fit:cover;grid-row:span 2}
.dish h3{font-size:1.15rem}.dish p{grid-column:auto;font-size:.88rem;color:var(--mute)}
.dish .price{margin:2px 0 0;grid-row:1;grid-column:-2}
.dish.pic p{grid-column:2/4}
.prose h2{font-size:1.5rem;margin:40px 0 12px}.prose h3{margin:20px 0 8px;font-size:1.15rem}.prose p,.prose ul{margin-bottom:14px}.prose ul{padding-left:20px}
.links{display:flex;flex-wrap:wrap;gap:12px 28px;margin-top:28px;font-family:var(--serif);font-size:1.3rem}
footer{background:var(--ink);color:var(--paper);padding-block:64px 120px;font-size:.92rem}
footer .cols{display:grid;gap:40px}
@media(min-width:900px){footer .cols{grid-template-columns:1.3fr 1fr 1fr 1fr}footer{padding-bottom:48px}}
footer h2{font:600 .72rem var(--sans);letter-spacing:.18em;text-transform:uppercase;color:#c9bfae;margin-bottom:14px}
footer ul{list-style:none}footer li a{display:inline-block;padding:5px 0;text-decoration:none}
footer .logo img{height:96px}
footer .base{margin-top:48px;padding-top:20px;border-top:1px solid #35322c;display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between;color:#b8ae9c;font-size:.8rem}
.dock{position:fixed;bottom:0;left:0;right:0;z-index:30;display:grid;grid-template-columns:1.4fr 1fr 1fr;background:var(--ink);padding-bottom:env(safe-area-inset-bottom)}
.dock a{color:var(--paper);text-align:center;padding:17px 4px;font:600 .72rem var(--sans);letter-spacing:.14em;text-transform:uppercase;text-decoration:none;border-left:1px solid #35322c}
.dock a:first-child{background:var(--white);color:var(--ink)}
@media(min-width:900px){.dock{display:none}}
`;
