// Data > Roadmap and issues: the ideas, problems and data sources the owner marked public in the admin panel.
// Anyone can read it, signed in or not (submissions with public = true; see docs/admin-setup.md). Who sent
// each item is not shown here, since they did not agree to be named publicly.
(function(){
"use strict";
var esc=App.esc;
var COLS=[["new","Being looked at"],["accepted","Planned"],["in_progress","In progress"],["done","Done"]];

App.page("data/roadmap",{title:"Roadmap and issues",render:function(root){
  var A=App.auth;
  root.innerHTML='<h1>Roadmap and issues</h1><p class="loading">Loading…</p>';
  if(!A.on){root.innerHTML='<h1>Roadmap and issues</h1><p class="muted">Not set up on this site yet.</p>';return}
  A.api("/rest/v1/submissions?select=id,kind,title,body,links,status,admin_note,updated_at&public=is.true&status=neq.rejected&order=updated_at.desc&limit=300").then(function(rows){
    rows=rows||[];
    function of(kind){return rows.filter(function(r){return r.kind===kind})}
    function item(r){return '<li class="rm"><b>'+esc(r.title)+'</b>'+(r.body?'<p class="muted">'+esc(r.body.length>220?r.body.slice(0,220)+'…':r.body)+'</p>':'')+(r.admin_note?'<p class="rmnote">'+esc(r.admin_note)+'</p>':'')+'<span class="muted rmdate">Updated '+esc(App.SUB.date(r.updated_at))+'</span></li>'}
    var ideas=of("idea"),probs=of("problem"),srcs=of("source");
    var h='<h1>Roadmap and issues</h1><p class="sub">What is planned, what is being worked on and what has been fixed. Have an idea or found something wrong? <a href="#/data/feedback">Suggest or report it</a>.</p>';
    h+='<section class="card"><h2>Roadmap</h2>'+(ideas.length?'<div class="board">'+COLS.map(function(c){
      var l=ideas.filter(function(r){return r.status===c[0]});
      return '<div class="col card glass st-'+c[0]+'"><h3>'+c[1]+' <small>'+l.length+'</small></h3>'+(l.length?'<ul>'+l.map(item).join("")+'</ul>':'<p class="muted">Nothing here yet.</p>')+'</div>';
    }).join("")+'</div>':'<p class="muted">Nothing on the roadmap yet.</p>')+'</section>';
    var open=probs.filter(function(r){return r.status!=="done"}),fixed=probs.filter(function(r){return r.status==="done"});
    h+='<section class="card"><h2>Known issues</h2>'+(open.length?'<ul class="issues">'+open.map(function(r){return item(r).replace('<li class="rm">','<li class="rm"><span class="st st-'+esc(r.status)+'">'+esc(App.SUB.status[r.status]||r.status)+'</span> ')}).join("")+'</ul>':'<p class="muted">No known issues right now.</p>')+
      (fixed.length?'<details><summary>Fixed ('+fixed.length+')</summary><ul class="issues">'+fixed.map(item).join("")+'</ul></details>':'')+'</section>';
    if(srcs.length)h+='<section class="card"><h2>Sources we check against</h2><p class="muted" style="margin-top:-6px">Sites and sheets people sent in to compare our numbers with.</p><ul class="issues">'+srcs.map(function(r){return '<li class="rm"><b>'+esc(r.title)+'</b>'+(r.links&&r.links.length?'<p>'+App.SUB.links(r.links)+'</p>':'')+(r.admin_note?'<p class="rmnote">'+esc(r.admin_note)+'</p>':'')+'</li>'}).join("")+'</ul></section>';
    root.innerHTML=h;
  },function(e){root.innerHTML='<h1>Roadmap and issues</h1><p class="err">Could not load the roadmap ('+esc(App.SUB.why(e))+'). Try again later.</p>'});
}});
})();
