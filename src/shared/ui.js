// Stateless shared templates; text escaping and markup preserved.
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
fmt=s=>esc(s).replace(/\n/g,'<br>'),
arr=a=>Array.isArray(a)?a:[],
button=(a,t,extra='')=>'<button type="button" data-action="'+a+'" '+extra+'>'+esc(t)+'</button>',
heading=(t,sub='',right='')=>'<div class="pagehead"><div><h1>'+esc(t)+'</h1><p class="sub">'+esc(sub)+'</p></div>'+right+'</div>',
list=a=>arr(a).length?'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="muted">未提供</p>',
panel=(t,body)=>'<section class="card"><h2>'+esc(t)+'</h2>'+body+'</section>';
