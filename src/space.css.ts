/* Estilos de "Mi espacio". Sin backdrop-filter en los paneles grandes: el vidrio se logra con
   degradados y luces, que no hay que recalcular en cada cuadro. */
export const css = (TAG: string) => `
${TAG}{display:block;color:#fff;font-family:inherit;padding:18px 22px 150px;box-sizing:border-box}
${TAG} *,.mes-imm *{box-sizing:border-box}
.mes-col{display:flex;flex-direction:column;gap:20px;max-width:1500px;margin:0 auto}
.mes-col>section{content-visibility:auto;contain-intrinsic-size:auto 440px}
.mes-col :is(h1,h2,h3,p){margin:0}
${TAG} :is(button,input):focus-visible,.mes-imm button:focus-visible{outline:2px solid #fff;outline-offset:2px}

.mes-glass{position:relative;isolation:isolate;border-radius:24px;overflow:hidden;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.055)}
.mes-mono{font-size:13px;color:rgba(255,255,255,.78)}
.mes-note{font-size:14px;color:rgba(255,255,255,.75);line-height:1.45;max-width:70ch}
.mes-t{font-size:28px;font-weight:700;letter-spacing:-.4px;line-height:1.2}
.mes-blur{position:absolute;inset:0;width:100%;height:100%;z-index:-3;pointer-events:none}
.mes-shade{position:absolute;inset:0;z-index:-1;pointer-events:none}

.mes-top{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:20px;height:430px}
.mes-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;height:370px}
@media (max-width:980px){.mes-top,.mes-duo{grid-template-columns:minmax(0,1fr);height:auto}.mes-top>*,.mes-duo>*{height:360px}}

.mes-stars{position:absolute;inset:0;pointer-events:none;z-index:-2;background:
  radial-gradient(1.6px 1.6px at 23px 41px,#fff,transparent),radial-gradient(1.6px 1.6px at 97px 163px,#fff,transparent),
  radial-gradient(2px 2px at 151px 77px,#dfe6ff,transparent),radial-gradient(1.2px 1.2px at 61px 121px,#fff,transparent),
  radial-gradient(1.6px 1.6px at 199px 257px,#fff,transparent),linear-gradient(180deg,#08080b,#1a1a20);
  background-size:211px 211px,263px 263px,307px 307px,173px 173px,239px 239px,100% 100%}
.mes-shoot{position:absolute;top:30px;left:88%;width:220px;height:1.5px;border-radius:99px;pointer-events:none;z-index:-1;
  background:linear-gradient(90deg,#fff,rgba(190,205,255,.55) 25%,transparent);opacity:0;animation:mes-sh 8s linear infinite}
.mes-shoot.b{top:-10px;left:104%;animation-duration:11s;animation-delay:3s}
@keyframes mes-sh{0%{opacity:0;transform:rotate(-30deg) translateX(0)}2%{opacity:1}14%,100%{opacity:0;transform:rotate(-30deg) translateX(-900px)}}

/* inicio */
.mes-hero .mes-blur{opacity:.62}
.mes-hero .mes-shade{background:linear-gradient(0deg,rgba(8,8,11,.82),rgba(8,8,11,.3) 60%,rgba(8,8,11,.45))}
.mes-hero-in{display:flex;flex-direction:column;justify-content:space-between;gap:12px;padding:26px 28px;height:100%}
.mes-row{display:flex;justify-content:space-between;align-items:center;gap:12px}
.mes-h1{font-size:54px;letter-spacing:-.8px;line-height:1.12;padding-bottom:.06em;overflow-wrap:anywhere;
  background:linear-gradient(100deg,var(--g1,#fff),var(--g2,#c9d6ff));-webkit-background-clip:text;background-clip:text;color:transparent}
.mes-np{display:flex;align-items:center;gap:18px;min-width:0}
.mes-np button{flex:none;padding:0;border:0;background:none;cursor:zoom-in;border-radius:18px;transition:transform .3s cubic-bezier(.22,1,.36,1)}
.mes-np button:hover{transform:scale(1.05)}
.mes-np img{display:block;width:96px;height:96px;border-radius:18px;object-fit:cover;box-shadow:0 12px 30px rgba(0,0,0,.5)}
.mes-np .t{font-size:20px;font-weight:700;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mes-np .a{font-size:15px;color:rgba(255,255,255,.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mes-hero-viz{position:absolute;left:0;bottom:0;width:100%;height:110px;z-index:-2;opacity:.4;pointer-events:none}
.mes-btn{min-height:40px;padding:0 16px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.14);color:#fff;font:inherit;font-weight:600;
  font-size:14px;cursor:pointer;white-space:nowrap;transition:background-color .2s,transform .15s}
.mes-btn:hover{background-color:rgba(255,255,255,.24)}
.mes-btn:active{transform:scale(.97)}
.mes-btn.main{background:#fff;color:#111114;border-color:#fff}
.mes-btn.main:hover{background:#e4e4e8}
.mes-pop{position:absolute;top:20px;right:20px;bottom:20px;z-index:5;width:min(390px,calc(100% - 40px));padding:18px;display:flex;flex-direction:column;gap:14px;overflow-y:auto;scrollbar-width:thin;
  border-radius:20px;border:1px solid rgba(255,255,255,.18);background:rgba(26,26,30,.98);box-shadow:0 20px 50px rgba(0,0,0,.55)}
.mes-pop>*{flex:none}
.mes-pop-head{display:flex;justify-content:space-between;align-items:center;font-size:16px}
.mes-x{width:36px;height:36px;border-radius:12px;border:0;background:rgba(255,255,255,.12);color:#fff;cursor:pointer}
.mes-field{display:flex;flex-direction:column;gap:7px;font-size:13px;color:rgba(255,255,255,.85)}
.mes-field input[type=text]{min-height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.28);color:#fff;padding:0 12px;font:inherit;font-size:15px}
.mes-pop input{accent-color:var(--mes-acc,#fa586a)}
.mes-chips{display:flex;flex-wrap:wrap;gap:7px}
.mes-chips button{min-height:36px;padding:0 12px;border-radius:11px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.07);color:#fff;cursor:pointer;font-size:14px}
.mes-chips button.on{background:rgba(255,255,255,.24);border-color:rgba(255,255,255,.55)}
.mes-chips button.sw{width:36px;padding:0;border-radius:50%}
.mes-chips button.sw.on{outline:2px solid #fff;outline-offset:2px}
.mes-check{display:flex;align-items:center;gap:9px;font-size:14px;cursor:pointer}

.mes-amb{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.mes-amb button{display:flex;flex-direction:column;gap:6px;padding:0;border:0;background:none;color:rgba(255,255,255,.8);font:inherit;font-size:12px;cursor:pointer;text-align:center;align-items:center}
.mes-amb i{display:block;width:100%;height:52px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background-size:cover}
.mes-amb .on{color:#fff;font-weight:700}
.mes-amb .on i{outline:2px solid #fff;outline-offset:2px}

/* portada ampliada */
.mes-zoom{position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:24px;color:#fff;cursor:zoom-out;text-align:center}
.mes-zoom .bk{position:absolute;inset:0;background:rgba(6,6,8,.86)}
.mes-zoom img{position:relative;width:min(74vh,86vw);aspect-ratio:1;border-radius:22px;object-fit:cover;box-shadow:0 30px 80px rgba(0,0,0,.6)}
.mes-zoom div:last-child{position:relative;font-size:17px;color:rgba(255,255,255,.75)}
.mes-zoom b{display:block;font-size:24px;color:#fff}

/* letra pequeña */
.mes-lyr{display:flex;flex-direction:column;height:100%;padding:22px 24px 0}
.mes-lyr .lab{margin-bottom:10px}
.mes-lyr .vp,.mes-imm-lyr .vp{position:relative;flex:1;overflow:hidden}
.mes-lyr .vp{-webkit-mask-image:linear-gradient(180deg,transparent,#000 16%,#000 74%,transparent);mask-image:linear-gradient(180deg,transparent,#000 16%,#000 74%,transparent)}
.mes-lyr .tr,.mes-imm-lyr .tr{position:absolute;left:0;right:0;top:0;will-change:transform;transition:transform .75s cubic-bezier(.22,1,.36,1)}
.mes-lyr .tr{padding-top:44px}
.mes-lyr p{margin:0 0 15px;font-size:22px;font-weight:700;line-height:1.25;color:#fff;opacity:.36;transform-origin:left center;transform:scale(.96);
  transition:opacity .5s,transform .6s cubic-bezier(.22,1,.36,1)}
.mes-lyr p.d1{opacity:.52}
.mes-lyr p.now .s,.mes-imm-lyr p.now .s,.mes-imm-lyr p.now .w{color:transparent;-webkit-background-clip:text;background-clip:text;
  background-image:linear-gradient(90deg,#fff calc(var(--p,0)*100%),rgba(255,255,255,.45) calc(var(--p,0)*100% + 8%))}
.mes-lyr p.now{opacity:1;transform:none}
.mes-lyr .msg,.mes-imm-lyr .msg{font-size:17px;line-height:1.4;color:rgba(255,255,255,.82)}
.mes-imm-lyr .msg{padding-top:38vh}
.mes-lyr .dots{display:none}

/* modo solo letra */
.mes-imm{position:relative;isolation:isolate;overflow:hidden;border-radius:28px;height:min(78vh,760px);min-height:500px;background:#0b0b0e;color:#fff;border:1px solid rgba(255,255,255,.1)}
.mes-imm .bg{position:absolute;left:-25%;top:50%;width:150%;aspect-ratio:1;margin-top:-75%;z-index:-4;animation:mes-drift 60s linear infinite;will-change:transform}
@keyframes mes-drift{from{transform:rotate(0) scale(1.1)}to{transform:rotate(360deg) scale(1.1)}}
.mes-imm .cover{position:absolute;left:0;top:0;bottom:0;width:60%;z-index:-3;background:center/cover no-repeat;
  -webkit-mask-image:linear-gradient(90deg,#000 48%,transparent 96%);mask-image:linear-gradient(90deg,#000 48%,transparent 96%)}
.mes-imm .mes-shade{z-index:-2;background:linear-gradient(90deg,rgba(0,0,0,.12) 30%,rgba(0,0,0,.42) 62%,rgba(0,0,0,.5)),linear-gradient(0deg,rgba(0,0,0,.35),transparent 35%)}
.mes-imm .imm-viz{position:absolute;left:0;bottom:0;width:100%;height:150px;z-index:-1;opacity:.5;pointer-events:none}
.mes-imm-lyr{position:absolute;top:0;bottom:0;right:3%;width:47%;display:flex;flex-direction:column}
.mes-imm-lyr .vp{-webkit-mask-image:linear-gradient(180deg,transparent,#000 14%,#000 80%,transparent);mask-image:linear-gradient(180deg,transparent,#000 14%,#000 80%,transparent)}
.mes-imm-lyr .tr{transition-duration:.95s}
.mes-imm-lyr p{margin:0 0 30px;font-size:clamp(28px,3vw,50px);font-weight:800;line-height:1.16;letter-spacing:-.6px;color:#fff;transform-origin:left center;transform:scale(.93);
  transition:filter .7s,opacity .7s,transform .8s cubic-bezier(.2,.9,.25,1);overflow-wrap:anywhere}
.mes-imm-lyr p.d1{opacity:.6;filter:blur(1px)}
.mes-imm-lyr p.d2{opacity:.46;filter:blur(2px)}
.mes-imm-lyr p.d3{opacity:.34;filter:blur(3px)}
.mes-imm-lyr p.d4{opacity:.22;filter:blur(4px)}
.mes-imm-lyr p.far{opacity:0;visibility:hidden}
.mes-imm-lyr p.now{transform:none}
.mes-imm-lyr p.now.has-w{color:rgba(255,255,255,.45)}
.mes-imm-lyr p.now .w{display:inline-block;transition:transform .35s cubic-bezier(.2,.9,.25,1)}
.mes-imm-lyr p.now .w.act{transform:translateY(-3px)}
.mes-imm-lyr .dots{position:absolute;left:4px;top:38%;display:flex;gap:12px;opacity:0;transition:opacity .6s}
.mes-imm-lyr .dots.on{opacity:1}
.mes-imm-lyr .dots i{width:14px;height:14px;border-radius:50%;background:#fff}
.mes-imm-lyr .dots.on i{animation:mes-br 1.8s ease-in-out infinite}
.mes-imm-lyr .dots i:nth-child(2){animation-delay:.25s}.mes-imm-lyr .dots i:nth-child(3){animation-delay:.5s}
@keyframes mes-br{0%,100%{opacity:.3;transform:scale(.8)}50%{opacity:1;transform:scale(1.1)}}
.imm-tools,.imm-card{position:absolute;display:flex;align-items:center;border-radius:20px;border:1px solid rgba(255,255,255,.18);background:rgba(20,20,24,.72)}
.imm-tools{left:20px;top:20px;gap:4px;padding:5px;border-radius:17px}
.imm-card{left:24px;bottom:24px;width:min(460px,46%);padding:12px 12px 12px 18px;gap:12px}
.mes-imm :is(.imm-tools,.imm-card) button{width:42px;height:42px;border-radius:12px;border:0;background:transparent;color:#fff;font-size:17px;cursor:pointer;transition:background-color .2s}
.mes-imm :is(.imm-tools,.imm-card) button:hover,.imm-tools button.on{background-color:rgba(255,255,255,.18)}
.imm-card .meta{flex:1;min-width:0}
.imm-card .t{font-size:16px;font-weight:700}
.imm-card .a{font-size:14px;color:rgba(255,255,255,.8)}
.imm-card :is(.t,.a){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mes-imm.mes-full{position:fixed;inset:0;z-index:99999;height:100vh;border-radius:0;border:0}
.mes-imm.mes-full .mes-imm-lyr p{font-size:clamp(32px,3.4vw,62px)}

/* tiras */
.mes-sec{display:flex;flex-direction:column;gap:12px;padding:12px 6px}
.mes-sec h2{font-size:24px;font-weight:700;letter-spacing:-.3px}
.mes-arrows{display:flex;gap:8px}
.mes-round{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.12);color:#fff;font-size:18px;cursor:pointer;
  transition:background-color .2s,transform .15s}
.mes-round:hover{background-color:rgba(255,255,255,.24)}
.mes-round:active{transform:scale(.95)}
.mes-strip{display:flex;gap:16px;overflow-x:auto;scrollbar-width:none;padding:6px 2px}
.mes-strip::-webkit-scrollbar{display:none}
.mes-card{flex:0 0 180px;min-width:0;display:flex;flex-direction:column;gap:4px;background:none;border:0;color:inherit;text-align:left;padding:0;cursor:pointer;font:inherit}
.mes-card img{width:180px;height:180px;margin-bottom:6px;border-radius:16px;object-fit:cover;background:#1c1c22;box-shadow:0 8px 20px rgba(0,0,0,.4);transition:transform .25s cubic-bezier(.22,1,.36,1)}
.mes-card:hover img{transform:translateY(-4px)}
.mes-card :is(.t,.a),.ell{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mes-card .t{font-size:14px;font-weight:600}
.mes-card .a{font-size:13px;color:rgba(255,255,255,.75)}

/* tu imagen y video */
.mes-tile{height:100%}
.mes-tile>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}
.mes-mid{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:24px}
.mes-tools{position:absolute;bottom:16px;right:16px;display:flex;gap:8px}
.mes-tile .mes-btn{background:rgba(24,24,28,.72)}
.mes-tile .mes-btn:hover{background:rgba(64,64,72,.9)}
.mes-seg{position:absolute;top:16px;left:16px;display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(24,24,28,.72);border:1px solid rgba(255,255,255,.16)}
.mes-seg button{min-height:34px;padding:0 12px;border-radius:10px;border:0;background:transparent;color:#fff;font:inherit;font-weight:600;font-size:13px;cursor:pointer}
.mes-seg button.on{background:rgba(255,255,255,.24)}
.mes-cap{position:absolute;bottom:18px;left:20px;font-size:14px;font-weight:600}
.mes-cover{width:230px;height:230px;border-radius:20px;object-fit:cover;box-shadow:0 20px 50px rgba(0,0,0,.5)}

/* tu semana */
.mes-week{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr);gap:20px}
@media (max-width:1100px){.mes-week{grid-template-columns:minmax(0,1fr)}}
.mes-wk{padding:24px;display:flex;flex-direction:column;gap:14px;min-height:320px}
.mes-n{font-size:76px;font-weight:800;line-height:1;letter-spacing:-2px;font-variant-numeric:tabular-nums}
.mes-n small{font-size:22px;letter-spacing:0;margin-left:8px}
.mes-kpis{display:flex;gap:26px;flex-wrap:wrap;font-size:14px;color:rgba(255,255,255,.82)}
.mes-kpis b{display:block;font-size:23px;color:#fff}
.mes-line{display:grid;align-items:center;gap:12px;width:100%;border:0;background:none;color:inherit;font:inherit;font-size:14px;text-align:left;cursor:pointer;padding:5px;border-radius:14px;transition:background-color .2s}
.mes-line:hover{background-color:rgba(255,255,255,.1)}
.mes-line img{object-fit:cover;background:#1c1c22}
.mes-song{grid-template-columns:62px minmax(0,1fr);margin-top:auto;padding:10px;background-color:rgba(255,255,255,.08)}
.mes-song img{width:62px;height:62px;border-radius:12px}
.mes-artist{grid-template-columns:20px 42px minmax(0,1fr) auto}
.mes-artist img{width:42px;height:42px;border-radius:50%}
.mes-artist .n,.mes-artist .m{color:rgba(255,255,255,.75);font-variant-numeric:tabular-nums}
.mes-meter{height:6px;border-radius:9px;background:rgba(255,255,255,.1);margin-top:6px;overflow:hidden}
.mes-meter i{display:block;height:100%;border-radius:9px;background:var(--mes-acc,#fa586a);transform-origin:left;transform:scaleX(0);transition:transform 1.1s cubic-bezier(.22,1,.36,1)}
.mes-genres{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.mes-genres span{border-radius:999px;padding:6px 12px;background:rgba(255,255,255,.11);font-weight:600;white-space:nowrap}
.mes-days{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;height:120px}
.mes-days div{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:6px;font-size:12px;color:rgba(255,255,255,.78)}
.mes-days i{flex:0 0 auto;width:100%;max-width:34px;border-radius:9px 9px 4px 4px;background:var(--mes-acc,#fa586a);transform-origin:bottom;transform:scaleY(0);transition:transform 1s cubic-bezier(.22,1,.36,1)}
.mes-week.in i{transform:none}
.mes-hours{display:grid;grid-template-columns:repeat(24,1fr);gap:3px}
.mes-hours b{height:18px;border-radius:4px;background:color-mix(in srgb,var(--mes-acc,#fa586a) calc(var(--a)*100%),rgba(255,255,255,.07))}
.mes-hours-l{display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,.75);margin-top:-8px}

/* constelación */
.mes-const{padding:12px 6px}
.mes-const .sky{position:relative}
.mes-const-cv{display:block;width:100%;height:440px}
.mes-const-tip{position:absolute;pointer-events:none;opacity:0;transition:opacity .2s;padding:9px 13px;border-radius:12px;max-width:240px;background:rgba(26,26,30,.97);border:1px solid rgba(255,255,255,.2);
  display:flex;flex-direction:column;gap:2px;font-size:14px}
.mes-const-tip span{color:rgba(255,255,255,.8);font-size:12px}
.mes-const-empty{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;color:rgba(255,255,255,.8);padding:30px;pointer-events:none}

/* recorrido: la portada ocupa todo el cuadro */
.mes-trail{display:flex;flex-direction:column;gap:22px}
.mes-alb{position:relative;isolation:isolate;overflow:hidden;height:300px;border-radius:28px;background:#141418;border:1px solid rgba(255,255,255,.12);box-shadow:0 18px 40px rgba(0,0,0,.36);
  content-visibility:auto;contain-intrinsic-size:auto 300px}
.mes-alb.tall{height:420px;contain-intrinsic-size:auto 420px}
.mes-alb .cov{position:absolute;top:0;bottom:0;left:0;width:auto;height:100%;aspect-ratio:1.12;z-index:-2;padding:0;border:0;cursor:pointer;background:center/cover no-repeat;
  --m:linear-gradient(90deg,#000 52%,transparent);-webkit-mask-image:var(--m);mask-image:var(--m)}
.mes-alb .cov:focus-visible{outline-offset:-6px}
.mes-alb .mes-shade{z-index:-2;background:linear-gradient(90deg,rgba(8,8,11,0) 18%,rgba(8,8,11,.6) 46%,rgba(8,8,11,.68))}
.mes-alb.rev .cov{left:auto;right:0;--m:linear-gradient(270deg,#000 52%,transparent)}
.mes-alb.rev .mes-shade{transform:scaleX(-1)}
.mes-alb .cov{z-index:0}
.mes-alb .body{position:absolute;z-index:1;top:0;bottom:0;left:max(38%,340px);right:0;padding:28px 32px;display:flex;flex-direction:column;justify-content:center;gap:12px;pointer-events:none}
.mes-alb.tall .body{left:max(42%,430px)}
.mes-alb.rev .body{left:0;right:max(38%,340px)}
.mes-alb.rev.tall .body{right:max(42%,430px)}
.mes-alb .body>*{pointer-events:auto}
.mes-alb h3{font-size:30px;font-weight:750;line-height:1.18;letter-spacing:-.4px;text-shadow:0 1px 14px rgba(0,0,0,.45);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;flex:none}
.mes-alb .who{font-size:16px;color:rgba(255,255,255,.92)}
.mes-alb .meta{font-size:14px;color:rgba(255,255,255,.82)}
.mes-tracks{display:flex;flex-direction:column;gap:1px;min-height:0;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.35) transparent;margin:2px -12px 0;overscroll-behavior:auto}
.mes-trk{flex:none;display:grid;grid-template-columns:24px minmax(0,1fr) auto;align-items:center;gap:12px;min-height:42px;padding:0 12px;border-radius:12px;border:0;background:transparent;
  color:inherit;font:inherit;font-size:15px;text-align:left;cursor:pointer}
.mes-trk:hover{background:rgba(255,255,255,.14)}
.mes-trk.on{background:rgba(255,255,255,.22);font-weight:700}
.mes-trk :is(.n,.d){font-size:13px;color:rgba(255,255,255,.8);text-align:right;font-variant-numeric:tabular-nums}
@media (max-width:900px){.mes-alb .cov{width:100%;aspect-ratio:auto;-webkit-mask-image:none;mask-image:none}.mes-alb .mes-shade{background:rgba(8,8,11,.66);z-index:0;pointer-events:none}.mes-alb .body{left:0!important;right:0!important}}

@media (prefers-reduced-motion:reduce){.mes-shoot,.mes-imm .bg,.mes-imm-lyr .dots i{animation:none!important}.mes-lyr .tr,.mes-lyr p,.mes-imm-lyr .tr,.mes-imm-lyr p,.mes-week i{transition:none!important}}
`;
