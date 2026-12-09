<script>
(async function(){
  let ph=sessionStorage.getItem('ph')||'1';
  // stale phase from an earlier run? restart cleanly
  if(ph==='3'){ sessionStorage.removeItem('ph'); sessionStorage.removeItem('t1'); ph='1'; }
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const pe=(t,x,y)=>new PointerEvent(t,{clientX:x,clientY:y,pointerId:1,bubbles:true,cancelable:true});
  const T=[];
  let hb=document.getElementById('hb');
  if(!hb){ hb=document.createElement('div'); hb.id='hb';
    hb.style.cssText='position:fixed;top:0;left:0;z-index:99999;background:#111;color:#0f0;font:10px/1.4 monospace;padding:2px 5px;pointer-events:none;max-width:95vw;white-space:pre-wrap;word-break:break-all';
    document.body.appendChild(hb); }
  const mark=s=>{ try{ document.title='T '+T.join(' ')+(s?' '+s:''); hb.textContent='ph'+ph+(s?' '+s:'')+' '+T.join(' '); }catch(e){} };
  window.addEventListener('error',ev=>{ T.push('OE:'+String(ev.message||'?').slice(0,40)); mark('onerror'); });
  mark('start');
  try{
    if(ph==='1'){
      // 1) draw stroke across line 10 with pencil
      setTool('pencil');
      const l10=book.querySelector('.line[data-i="10"]');
      const r10=l10.getBoundingClientRect();
      const cy=r10.top+r10.height/2;
      canvas.dispatchEvent(pe('pointerdown',r10.left+8,cy));
      for(let i=1;i<=8;i++) canvas.dispatchEvent(pe('pointermove',r10.left+8+(r10.width-16)*i/8,cy));
      canvas.dispatchEvent(pe('pointerup',r10.left+r10.width-8,cy));
      T.push('f'+frags.length+'k'+(frags[0]?frags[0].lines.join(','):'x')+'s'+(frags[0]?frags[0].strokes.length:0)); mark();
      // 2) partial erase at middle of stroke -> should split into 2 runs
      setTool('eraser');
      const mx=r10.left+r10.width/2;
      canvas.dispatchEvent(pe('pointerdown',mx,cy));
      canvas.dispatchEvent(pe('pointerup',mx,cy));
      T.push('s'+(frags[0]?frags[0].strokes.length:0)); mark();
      setTool('none');
      // 3) real 3s hold on line 12 -> note editor -> save 'zametka'
      const l12=book.querySelector('.line[data-i="12"]');
      const r12=l12.getBoundingClientRect();
      l12.dispatchEvent(pe('pointerdown',r12.left+40,r12.top+r12.height/2));
      await sleep(3300);
      const nc=book.querySelector('.notecard');
      if(nc){ nc.querySelector('textarea').value='zametka'; nc.querySelector('.save').click(); }
      T.push('n'+notes.length+'z'+((notes[0]&&notes[0].text==='zametka')?1:0)); mark();
      // 4) sliders
      const wl=document.getElementById('winLines'); wl.value='3'; wl.dispatchEvent(new Event('input',{bubbles:true}));
      const bf=document.getElementById('bionicFrac'); bf.value='0.6'; bf.dispatchEvent(new Event('input',{bubbles:true}));
      const sp=document.getElementById('autoSpeed'); sp.value='2'; sp.dispatchEvent(new Event('input',{bubbles:true}));
      // 5) chips: bionic + mask
      document.querySelector('.chip[data-m="bionic"]').click();
      document.querySelector('.chip[data-m="mask"]').click();
      T.push('w'+winLines+'rc'+Math.round(bionicFrac*100)+'as'+autoSpeed+'b'+(modes.bionic?1:0)+'m'+(modes.mask?1:0)); mark();
      // 6) page 1, two line-down steps (winLines=3: 56->59->62)
      btnNextPage.click();
      document.getElementById('btnLineDown').click();
      document.getElementById('btnLineDown').click();
      // 7) autoscroll on (62+3=65 < 72 so startAuto proceeds)
      autoToggle.click();
      T.push('pg'+curPage+'al'+activeLine+'u'+(autoOn?1:0)); mark();
      saveStore();
      sessionStorage.setItem('t1',JSON.stringify({f:frags.length,k:(frags[0]?frags[0].strokes.length:0),n:notes.length,w:winLines,rc:Math.round(bionicFrac*100),as:autoSpeed,b:modes.bionic?1:0,m:modes.mask?1:0,pg:curPage,al:activeLine,u:autoOn?1:0}));
      sessionStorage.setItem('ph','2');
      mark('preReload');
      await sleep(300);
      location.reload();
      return;
    }
    if(ph==='2'){
      const t1=JSON.parse(sessionStorage.getItem('t1')||'{}');
      const d=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
      if(!d){ mark('NOSTORE'); return; }
      const s=d.settings;
      const checks=[
        d.frags.length===t1.f,
        (d.frags[0]?d.frags[0].strokes.length:0)===t1.k,
        d.notes.length===t1.n,
        (d.notes[0]&&d.notes[0].text==='zametka')?1:0,
        s.winLines===t1.w,
        Math.round(s.bionicFrac*100)===t1.rc,
        s.autoSpeed===t1.as,
        (s.bionic?1:0)===t1.b,
        (s.mask?1:0)===t1.m,
        d.page===t1.pg,
        d.line===t1.al,
        (s.autoOn?1:0)===t1.u,
        curPage===d.page,
        activeLine===d.line,
        document.getElementById('maskState').textContent.length===(modes.mask?3:4),
        document.getElementById('winLines').value===String(s.winLines),
        document.getElementById('bionicFrac').value===String(s.bionicFrac),
        book.classList.contains('mask')===modes.mask,
        document.querySelectorAll('.chip.active').length===(t1.b+t1.m)
      ];
      let pass=0; const fails=[]; checks.forEach((c,i)=>{ if(c) pass++; else fails.push(i); });
      T.push('M'+pass+'/'+checks.length+(fails.length?' F'+fails.join(','):''));
      T.push('t1 f'+t1.f+'k'+t1.k+'n'+t1.n+'w'+t1.w+'rc'+t1.rc+'as'+t1.as+'b'+t1.b+'m'+t1.m+'pg'+t1.pg+'al'+t1.al+'u'+t1.u); mark();
      // double-tap via synthetic taps: double -> pencil, double -> none, single -> no change
      const lt=book.querySelector('.line[data-i="'+activeLine+'"]')||book.querySelector('.line');
      const rt=lt.getBoundingClientRect(); const tx=rt.left+20, ty=rt.top+rt.height/2;
      setTool('none');
      const tap=()=>{ lt.dispatchEvent(pe('pointerdown',tx,ty)); lt.dispatchEvent(pe('pointerup',tx,ty)); };
      tap(); tap();
      T.push('D1'+(tool==='pencil'?1:0));
      tap(); tap();
      T.push('D2'+(tool==='none'?1:0));
      tap();
      T.push('D3'+(tool==='none'?1:0));
      mark();
      // scroll behavior: manual line step must NOT center the window (iPhone complaint)
      const lwin=book.querySelector('.line[data-i="'+(activeLine+winLines-1)+'"]');
      const bRect=book.getBoundingClientRect(), lRect=lwin.getBoundingClientRect();
      const winBottom=(lRect.bottom-bRect.top)+book.scrollTop;
      book.scrollTop=Math.max(0,winBottom-book.clientHeight+40); // window bottom near viewport bottom
      setActive(activeLine,false);
      const before=book.scrollTop;
      const al0=activeLine;
      document.getElementById('btnLineDown').click();
      const clicked=activeLine===al0+winLines;
      await sleep(1200); // wait for smooth scroll to settle
      const jump=Math.abs(book.scrollTop-before);
      // distance between window center and viewport center (0 = centered, bad; large = near edge, good)
      const n1=book.querySelector('.line[data-i="'+activeLine+'"]');
      const n2=book.querySelector('.line[data-i="'+(activeLine+winLines-1)+'"]');
      const r1=n1.getBoundingClientRect(), r2=n2.getBoundingClientRect(), br=book.getBoundingClientRect();
      const offCenter=Math.abs((r1.top+r2.bottom)/2-br.top-br.height/2);
      T.push('S'+(clicked&&offCenter>br.height*0.12?1:0)+'c'+(clicked?1:0)+'j'+Math.round(jump)+'o'+Math.round(offCenter)+'h'+Math.round(br.height));
      mark();
      // reset test
      window.confirm=()=>true;
      document.getElementById('btnGear').click();
      document.getElementById('btnReset').click();
      const d2=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
      T.push('X f'+frags.length+'n'+notes.length+'pg'+curPage+'al'+activeLine+'w'+winLines+'b'+(modes.bionic?1:0)+'m'+(modes.mask?1:0)+'st'+(d2?1:0)+'v'+(d2?d2.v:'x')); mark();
      // corrupt data for version-mismatch test
      localStorage.setItem(STORE_KEY,'{"v":99,"frags":[{"id":1,"strokes":[]}]}');
      sessionStorage.setItem('ph','3');
      mark('done');
      return;
    }
    if(ph==='3'){
      const d=JSON.parse(localStorage.getItem(STORE_KEY)||'null');
      T.push('C v'+(d?d.v:'x')+' f'+frags.length+' n'+notes.length+' pg'+curPage+' al'+activeLine+' w'+winLines+' b'+(modes.bionic?1:0)+' m'+(modes.mask?1:0)+' st'+(d?1:0));
      sessionStorage.removeItem('ph');
      mark('done');
    }
  }catch(e){ T.push('ERR:'+String(e&&e.message||e).slice(0,50)); }
  mark('end');
})()
</script>