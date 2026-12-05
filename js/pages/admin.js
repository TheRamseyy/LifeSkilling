// Admin > Admin panel: every submission (ideas, problems, data sources) and the status of the services the site
// relies on. Only admins see it in the menu, and Supabase itself only hands the data to admins (my_role()).
// The owner can change status, mark items public, reply and delete; collaborators can read.
(function(){
"use strict";
var esc=App.esc;
var STATUS=[["GitHub (hosts the site)","https://www.githubstatus.com",["Pages","Git Operations"]],
  ["Supabase (sign-in and saves)","https://status.supabase.com",[]],["Discord (sign-in)","https://discordstatus.com",[]]];
var VIEWS={open:["new","accepted","in_progress"],done:["done"],rejected:["rejected"],all:null};

App.page("admin",{title:"Admin panel",render:function(root){
  var A=App.auth,tab="inbox",kind="all",view="open",items=[],err="",stat=null;
  function owner(){return A.role()==="owner"}
  function load(){
    if(!A.role()){draw();return}
    A.api("/rest/v1/submissions?select=*&order=created_at.desc&limit=500").then(function(r){items=r||[];err="";draw()},function(e){err=App.SUB.why(e);draw()});
  }
  function loadStatus(){
    stat=null;draw();
    Promise.all(STATUS.map(function(s){return fetch(s[1]+"/api/v2/summary.json").then(function(r){return r.json()}).catch(function(){return null})}))
      .then(function(r){stat=r;stat.at=new Date();draw()});
  }
  function card(s){
    var o=owner();
    return '<article class="card glass subm" data-id="'+s.id+'"><header><span class="b plain">'+esc(App.SUB.kinds[s.kind]||s.kind)+'</span><b>'+esc(s.title)+'</b>'+
      '<span class="st st-'+esc(s.status)+'">'+esc(App.SUB.status[s.status]||s.status)+'</span>'+(s.public?'<span class="b plain">Public</span>':'')+'</header>'+
      '<p class="muted">From '+esc(s.author_name||"someone")+', '+esc(App.SUB.date(s.created_at))+(s.page?', page: '+esc(s.page):'')+'</p>'+
      (s.body?'<p class="subbody">'+esc(s.body)+'</p>':'')+(s.links&&s.links.length?'<p>'+App.SUB.links(s.links)+'</p>':'')+
      (o?'<div class="subedit"><label>Status <select data-f="status">'+Object.keys(App.SUB.status).map(function(k){return '<option value="'+k+'"'+(k===s.status?' selected':'')+'>'+App.SUB.status[k]+'</option>'}).join("")+'</select></label>'+
        '<label><input type="checkbox" data-f="public"'+(s.public?' checked':'')+'> Show on the public roadmap</label>'+
        '<label class="wide">Reply (the sender sees it)<textarea data-f="admin_note" rows="2" maxlength="2000">'+esc(s.admin_note||"")+'</textarea></label>'+
        '<div class="act"><button type="button" class="sm" data-act="save">Save</button><button type="button" class="sm" data-act="del">Delete</button><span class="muted" data-msg></span></div></div>'
      :(s.admin_note?'<p class="muted">Reply: '+esc(s.admin_note)+'</p>':''))+'</article>';
  }
  function draw(){
    var h='<h1>Admin panel</h1>';
    if(!A.on||!A.user()){root.innerHTML=h+'<p class="muted">Sign in with Discord to open the admin panel.</p>';return}
    if(!A.role()){root.innerHTML=h+'<p class="muted">Only admins can open this page.</p>';return}
    h+='<p class="sub">You are signed in as '+(owner()?'the owner: you can change and reply to everything':'a collaborator: you can read everything; Ramsey makes the changes')+'. Code changes go through GitHub pull requests that Ramsey approves (docs/admin-setup.md).</p>';
    h+='<nav class="seg" aria-label="Admin">'+[["inbox","Inbox"],["status","Service status"]].map(function(t){return '<button type="button" data-tab="'+t[0]+'"'+(t[0]===tab?' aria-current="true"':'')+'>'+t[1]+'</button>'}).join("")+'</nav>';
    if(tab==="status"){
      h+='<div class="statgrid">'+STATUS.map(function(s,i){
        var d=stat&&stat[i],ind=d&&d.status&&d.status.indicator||"unknown";
        var comp=d&&s[2].length?(d.components||[]).filter(function(c){return s[2].indexOf(c.name)>=0}).map(function(c){return '<li>'+esc(c.name)+': '+esc(c.status.replace(/_/g," "))+'</li>'}).join(""):"";
        return '<div class="card glass stat ind-'+esc(ind)+'"><h3>'+esc(s[0])+'</h3><p><b>'+(stat?d?esc(d.status.description):'Could not check':'Checking…')+'</b></p>'+(comp?'<ul>'+comp+'</ul>':'')+'<a href="'+s[1]+'" target="_blank" rel="noopener">Full status page</a></div>';
      }).join("")+'</div><p class="muted">'+(stat?'Checked at '+stat.at.toLocaleTimeString()+'. ':'')+'<button type="button" class="sm" data-act="recheck">Check again</button></p>';
      root.innerHTML=h;return;
    }
    var list=items.filter(function(s){return (kind==="all"||s.kind===kind)&&(!VIEWS[view]||VIEWS[view].indexOf(s.status)>=0)});
    function count(k){return items.filter(function(s){return (k==="all"||s.kind===k)&&(!VIEWS[view]||VIEWS[view].indexOf(s.status)>=0)}).length}
    h+='<div class="dfilters"><nav class="seg" aria-label="Kind">'+[["all","All"],["idea","Ideas"],["problem","Problems"],["source","Data sources"]].map(function(k){return '<button type="button" data-kind="'+k[0]+'"'+(k[0]===kind?' aria-current="true"':'')+'>'+k[1]+' <small>'+count(k[0])+'</small></button>'}).join("")+'</nav>'+
      '<label class="dq">Show <select id="view"><option value="open">Open</option><option value="done">Done</option><option value="rejected">Not doing</option><option value="all">Everything</option></select></label></div>';
    h+=(err?'<p class="err">Could not load submissions: '+esc(err)+'</p>':'')+(list.length?'<div class="sublist">'+list.map(card).join("")+'</div>':'<p class="muted">Nothing here.</p>');
    root.innerHTML=h;root.querySelector("#view").value=view;
  }
  root.addEventListener("change",function(e){if(e.target.id==="view"){view=e.target.value;draw()}});
  root.addEventListener("click",function(e){
    var t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;if(tab==="status"&&!stat)loadStatus();else draw();return}
    var k=e.target.closest("[data-kind]");if(k){kind=k.dataset.kind;draw();return}
    var a=e.target.closest("[data-act]");if(!a)return;
    if(a.dataset.act==="recheck"){loadStatus();return}
    var c=a.closest("[data-id]"),id=c&&c.dataset.id,m=c&&c.querySelector("[data-msg]");if(!id)return;
    if(a.dataset.act==="del"){
      if(!confirm("Delete this submission for good? This cannot be undone."))return;
      A.api("/rest/v1/submissions?id=eq."+id,{method:"DELETE"}).then(load,function(er){m.textContent=App.SUB.why(er)});return;
    }
    var body={status:c.querySelector('[data-f=status]').value,public:c.querySelector('[data-f=public]').checked,admin_note:c.querySelector('[data-f=admin_note]').value.trim()||null};
    a.disabled=true;
    A.api("/rest/v1/submissions?id=eq."+id,{method:"PATCH",headers:{Prefer:"return=minimal"},body:body})
      .then(function(){items.forEach(function(s){if(String(s.id)===id)Object.assign(s,body)});m.textContent="Saved";a.disabled=false},function(er){a.disabled=false;m.textContent=App.SUB.why(er)});
  });
  App.onAuth=function(){if(root.isConnected)load()};
  load();
}});
})();
