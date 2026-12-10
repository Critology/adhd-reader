<script>
(function(){
  function rep(){
    try{
      var book=document.getElementById('book');
      book.scrollTop=book.scrollHeight;
      var lines=book.querySelectorAll('.line');
      var last=lines[lines.length-1];
      var bar=document.querySelector('.ctlbar');
      var badge=document.getElementById('lineBadge');
      var gear=document.querySelector('.gear');
      var btn=document.getElementById('btnLineDown');
      var lr=last.getBoundingClientRect();
      var bb=badge.getBoundingClientRect();
      var gr=gear.getBoundingClientRect();
      var bn=btn.getBoundingClientRect();
      var align=Math.abs((bn.top+bn.bottom)/2-(gr.top+gr.bottom)/2)<=2;
      var clear=lr.bottom<=bb.top+0.5;
      var hnovl=bb.right<=gr.left;
      document.title='CTL align='+(align?1:0)+' clear='+(clear?1:0)+' hnovl='+(hnovl?1:0)+' lb='+Math.round(lr.bottom)+' bbtop='+Math.round(bb.top)+' done';
    }catch(err){ document.title='CTL ERR '+err.message; }
  }
  if(document.readyState==='complete') setTimeout(rep,400);
  else window.addEventListener('load',function(){setTimeout(rep,400);});
})();
</script>