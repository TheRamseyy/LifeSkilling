// Data > Suggest or report: signed-in people send an idea, a problem or a data source to check our numbers
// against. Stored in Supabase (table submissions, see docs/admin-setup.md); each person sees their own.
(function(){
"use strict";
var esc=App.esc;
// shared with the admin panel
App.SUB={
  kinds:{idea:"Idea",problem:"Problem",source:"Data source"},
  status:{new:"New",accepted:"Accepted",in_progress:"In progress",done:"Done",rejected:"Not doing"},
  // only plain web links, opened safely in a new tab
  links:function(l){return (l||[]).filter(function(u){return /^https?:\/\/[^\s"<>]+$/i.test(u)}).map(function(u){return '<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer nofollow">'+esc(u.replace(/^https?:\/\//,"").slice(0,70))+'</a>'}).join("<br>")},
  // the readable part of a Supabase error
  why:function(e){var m=/^\d+ (.*)$/s.exec(e.message||"");try{return JSON.parse(m[1]).message}catch(x){return e.message}},
  date:function(t){return new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}
};

App.page("data/feedback",{title:"Suggest or report",render:function(root){
  var A=App.auth,mine=[],msg="";
  function load(){
    var u=A.user();if(!u){draw();return}
    A.api("/rest/v1/submissions?select=id,kind,title,status,admin_note,created_at&author_id=eq."+encodeURIComponent(u.id)+"&order=created_at.desc")
      .then(function(r){mine=r||[];draw()},function(e){msg='<p class="err">Could not load your submissions: '+esc(App.SUB.why(e))+'</p>';draw()});
  }
  function draw(){
    var h='<h1>Suggest or report</h1><p class="sub">Spotted a wrong number, have an idea, or know a source we should check against? Send it here and it goes straight to the people who run this site.</p>';
    if(!A.on){root.innerHTML=h+'<p class="muted">Sending needs Discord sign-in, which is not set up on this site yet.</p>';return}
    if(!A.user()){root.innerHTML=h+'<div class="card glass"><p style="margin:0 0 10px">Sign in with Discord so we know who sent it and can tell you what happened to it.</p><button type="button" class="discord" id="signin">Sign in with Discord</button></div>';return}
    h+='<form class="card glass fb" id="fb"><fieldset class="pick"><legend>What is it?</legend><div class="chips" role="radiogroup">'+
      Object.keys(App.SUB.kinds).map(function(k,i){return '<label><input type="radio" name="kind" value="'+k+'"'+(i?'':' checked')+'><span>'+App.SUB.kinds[k]+'</span></label>'}).join("")+'</div></fieldset>'+
      '<label>Short title<input name="title" required minlength="3" maxlength="120" placeholder="e.g. Iron Ore respawn time looks wrong"></label>'+
      '<label>Details<textarea name="body" rows="5" maxlength="4000" placeholder="What you saw, what you expected, or what you would like."></textarea></label>'+
      '<label>Links <span class="muted">(optional, one per line: pages, sheets or sites to check against)</span><textarea name="links" rows="2" maxlength="2000" placeholder="https://..."></textarea></label>'+
      '<label>Which page? <span class="muted">(optional)</span><input name="page" maxlength="200" value=""></label>'+
      '<div class="act"><button type="submit">Send</button><span id="fbmsg" role="status">'+msg+'</span></div></form>';
    h+='<section class="card"><h2>What you have sent</h2>'+(mine.length?'<ul class="mysubs">'+mine.map(function(s){
      return '<li><span class="b plain">'+esc(App.SUB.kinds[s.kind]||s.kind)+'</span> <b>'+esc(s.title)+'</b> <span class="st st-'+esc(s.status)+'">'+esc(App.SUB.status[s.status]||s.status)+'</span> <span class="muted">'+esc(App.SUB.date(s.created_at))+'</span>'+(s.admin_note?'<p class="muted">Reply: '+esc(s.admin_note)+'</p>':'')+'</li>';
    }).join("")+'</ul>':'<p class="muted">Nothing yet.</p>')+'</section>';
    root.innerHTML=h;
  }
  root.addEventListener("submit",function(e){
    if(e.target.id!=="fb")return;e.preventDefault();
    var f=e.target,b=f.querySelector("button[type=submit]");
    var links=f.links.value.split(/\s+/).map(function(s){return s.trim()}).filter(Boolean);
    if(links.some(function(u){return !/^https?:\/\//i.test(u)})){f.querySelector("#fbmsg").innerHTML='<span class="err">Links must start with http:// or https://</span>';return}
    b.disabled=true;
    A.api("/rest/v1/submissions",{method:"POST",headers:{Prefer:"return=minimal"},body:{kind:f.kind.value,title:f.title.value.trim(),body:f.body.value.trim(),links:links.slice(0,10),page:f.page.value.trim()||null}})
      .then(function(){msg='<span class="ok">Sent. Thank you!</span>';load()},function(err){b.disabled=false;f.querySelector("#fbmsg").innerHTML='<span class="err">'+esc(App.SUB.why(err))+'</span>'});
  });
  App.onAuth=function(){if(root.isConnected)load()};
  load();
}});
})();
