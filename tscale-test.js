<script>
// tscale-test.js - ASCII-only check for the text-scale feature.
// Append after index.html to build tscale-test.html. Phase 1: feature + remap,
// then reload into phase 2: persistence. Tokens go to the page title.
// Counts are taken from the store (drawings live on the canvas, not in DOM).
(function(){
  var ph=sessionStorage.getItem('tsph')||'1';
  function T(s){ document.title=s; }
  function x10(x){ return Math.round(x*10); }
  function store(){ try{ return JSON.parse(localStorage.getItem('adhd-reader:v1')); }catch(e){ return null; } }
  function fire(el,type){ el.dispatchEvent(new Event(type,{bubbles:true})); }

  if(ph==='1'){
    try{
      var sl=document.getElementById('textScale');
      if(!sl){ T('T1 noSlider'); return; }
      // deterministic reset: clean storage AND in-memory state
      localStorage.removeItem('adhd-reader:v1');
      try{ frags.length=0; notes.length=0; }catch(e){}
      textScale=1; applyScale();
      sl.value='1';
      renderLines(); fitCanvas(); redrawPage(); saveStore();
      var f0=x10(parseFloat(getComputedStyle(document.querySelector('.line')).fontSize));
      var n0=store().frags.length;
      // draw one stroke across the first line at default scale
      if(typeof setTool==='function') setTool('pencil');
      var cv=document.getElementById('pad');
      var r=cv.getBoundingClientRect();
      var book=document.getElementById('book');
      var br=book.getBoundingClientRect();
      var lr=document.querySelector('.line').getBoundingClientRect();
      var st=book.scrollTop;
      var midC=((lr.top-br.top+st)+(lr.bottom-br.top+st))/2;
      function pe(t,x,y){ cv.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,bubbles:true,cancelable:true})); }
      pe('pointerdown',r.left+20,r.top+midC-3);
      pe('pointermove',r.left+60,r.top+midC-1);
      pe('pointermove',r.left+90,r.top+midC+1);
      pe('pointerup',r.left+90,r.top+midC+1);
      var n1=store().frags.length;
      var fr=(n1===n0+1)?1:0;
      sessionStorage.setItem('tsf',String(n1));
      var y0=(n1>0)?store().frags[0].strokes[0][0][1]:-1;
      // scale up to 1.2
      sl.value='1.2';
      fire(sl,'input');
      fire(sl,'change');
      var f1=x10(parseFloat(getComputedStyle(document.querySelector('.line')).fontSize));
      var pct=(document.getElementById('tsVal').textContent.indexOf('120%')>=0)?1:0;
      var d2=store();
      var ts=(d2&&d2.settings)?(Math.abs(d2.settings.textScale-1.2)<0.001?1:0):0;
      var y1=(d2&&d2.frags&&d2.frags.length>0)?d2.frags[0].strokes[0][0][1]:-1;
      var rm=(y1>y0)?1:0;
      var tok='T1 f0='+f0+' f1='+f1+' pct='+pct+' ts='+ts+' fr='+fr+' rm='+rm+' y0='+x10(y0)+' y1='+x10(y1);
      T(tok);
      sessionStorage.setItem('ts1',tok);
      sessionStorage.setItem('tsph','2');
      location.reload();
    }catch(e){ T('T1 err '+((e&&e.message)?String(e.message).slice(0,50):'?')); }
    return;
  }
  if(ph==='2'){
    try{
      sessionStorage.removeItem('tsph');
      var f=x10(parseFloat(getComputedStyle(document.querySelector('.line')).fontSize));
      var d=store();
      var ts=(d&&d.settings)?(Math.abs(d.settings.textScale-1.2)<0.001?1:0):0;
      var exp=parseInt(sessionStorage.getItem('tsf')||'0',10);
      var fr=(exp>0&&d&&d.frags&&d.frags.length===exp)?1:0;
      var sv=(Math.abs(parseFloat(document.getElementById('textScale').value)-1.2)<0.001)?1:0;
      var pct=(document.getElementById('tsVal').textContent.indexOf('120%')>=0)?1:0;
      var t1=sessionStorage.getItem('ts1')||'';
      T('T2 f='+f+' ts='+ts+' sv='+sv+' fr='+fr+' pct='+pct+' done | '+t1);
    }catch(e){ T('T2 err'); }
    return;
  }
})();
</script>