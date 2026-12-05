// Admin > Admin panel: every submission (ideas, problems, data sources) and the status of the services the site
// relies on. Only admins see it in the menu, and Supabase itself only hands the data to admins (my_role()).
// The owner can change status, mark items public, reply and delete; collaborators can read.
(function(){
"use strict";
var esc=App.esc;
var STATUS=[["GitHub (hosts the site)","https://www.githubstatus.com",["Pages","Git Operations"]],
  ["Supabase (sign-in and saves)","https://status.supabase.com",[]],["Discord (sign-in)","https://discordstatus.com",[]]];
var VIEWS={open:["new","accepted","in_progress"],done:["done"],rejected:["rejected"],all:null};
var REPO="TheRamseyy/LifeSkilling",GH="https://api.github.com/repos/"+REPO;
var KINDS={fix:"Fix something wrong",feature:"Add or change a feature",data:"Correct or add game data",text:"Change wording or layout"};

// The prompt a collaborator pastes into Claude Code, with the house rules from CLAUDE.md in short.
// own: the owner (Ramsey) changing his own site: straight to main, no "(by name)"; otherwise a collaborator's pull request
function prompt(f,own){
  var branch=(f.name||"me").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"/"+(f.what||"change").toLowerCase().replace(/[^a-z0-9]+/g,"-").slice(0,40).replace(/^-|-$/g,"");
  return [(own?"You are helping "+(f.name||"me")+", who owns and runs it, make a change to my Aeternum Crafting website":"You are helping "+(f.name||"a collaborator")+" propose a change to the Aeternum Crafting website")+" (https://github.com/"+REPO+", live at https://theramseyy.github.io/LifeSkilling/).",
    "",
    "What I want: "+(f.what||"(describe the change)"),
    "Type: "+(KINDS[f.kind]||f.kind),
    f.page?"Where on the site: "+f.page:"",
    f.why?"Why / source to check against: "+f.why:"",
    "",
    "Rules (read CLAUDE.md in the repo first; it has the full rules):",
    own?"- This is my site: commit to main and push when it is done and checked.":"- Work on a new branch called "+branch+". Never push to main: Ramsey reviews and merges.",
    "- Plain HTML, CSS and JavaScript, no frameworks or build step, no new libraries. Keep the existing structure (js/pages one file per page, js/lib logic without page code).",
    "- Escape all text put into the page. No inline scripts or onclick attributes (the site's security policy blocks them). No secrets.",
    "- Game numbers come from the game files (tools/ scripts); mark anything unconfirmed with App.unsure(\"why\").",
    own?"- Add one plain-English line about the change to js/pages/changelog.js under today's date.":"- Add one line to js/pages/changelog.js under today's date that ends with (by "+(f.name||"your name")+").",
    "- Change the ?v= tag in index.html so browsers load the new files.",
    "- Run the site locally (python -m http.server 8765, then open http://localhost:8765/) and check the pages you changed, on a phone-sized window too. Run the tests in tests/ if you touched js/lib or data.",
    own?"- Commit with a plain-English message and push.":"- Commit with a plain-English message, push the branch, and open a pull request that says what changed and how you checked it.",
    "",
    "Make the smallest change that does the job, and tell me in plain English what you changed and what to look at."].filter(function(l,i,a){return l!==""||a[i-1]!==""}).join("\n");
}

App.page("admin",{title:"Admin panel",render:function(root){
  var A=App.auth,tab="inbox",kind="all",view="open",items=[],err="",stat=null,prs=null,req={kind:"fix"};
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
  // open pull requests with their size, and the last few merged ones (GitHub's public API, 60 calls an hour)
  function loadPRs(){
    prs=null;draw();
    Promise.all([fetch(GH+"/pulls?state=open&per_page=20").then(function(r){if(!r.ok)throw new Error("GitHub "+r.status);return r.json()}),
      fetch(GH+"/pulls?state=closed&sort=updated&direction=desc&per_page=8").then(function(r){return r.ok?r.json():[]})])
      .then(function(r){
        var open=r[0];
        return Promise.all(open.map(function(p){return fetch(GH+"/pulls/"+p.number).then(function(x){return x.ok?x.json():p})})).then(function(full){prs={open:full,merged:r[1].filter(function(p){return p.merged_at}).slice(0,5)};draw()});
      }).catch(function(e){prs={err:e.message};draw()});
  }
  function prRow(p){
    return '<li class="pr"><a href="'+esc(p.html_url)+'/files" target="_blank" rel="noopener"><b>#'+p.number+' '+esc(p.title)+'</b></a>'+(p.draft?' <span class="b plain">Draft</span>':'')+
      '<span class="muted">by '+esc(p.user&&p.user.login||"?")+', branch '+esc(p.head&&p.head.ref||"?")+', '+esc(App.SUB.date(p.created_at))+'</span>'+
      (p.additions!=null?'<span class="diff"><b class="add">+'+p.additions+'</b> <b class="del">\u2212'+p.deletions+'</b> in '+p.changed_files+' file'+(p.changed_files===1?'':'s')+'</span>':'')+'</li>';
  }
  function card(s){
    var o=owner();
    return '<article class="card glass subm" data-id="'+s.id+'"><header><span class="b plain">'+esc(App.SUB.kinds[s.kind]||s.kind)+'</span><b>'+esc(s.title)+'</b>'+
      '<span class="st st-'+esc(s.status)+'">'+esc(App.SUB.status[s.status]||s.status)+'</span>'+(s.public?'<span class="b plain">Public</span>':'')+'</header>'+
      '<p class="muted">From '+esc(s.author_name||"someone")+', '+esc(App.SUB.date(s.created_at))+(s.page?', page: '+esc(s.page):'')+'</p>'+
      (s.body?'<p class="subbody">'+esc(s.body)+'</p>':'')+(s.links&&s.links.length?'<p>'+App.SUB.links(s.links)+'</p>':'')+
      (o?'<div class="subedit"><label>Status <select data-f="status">'+Object.keys(App.SUB.status).map(function(k){return '<option value="'+k+'"'+(k===s.status?' selected':'')+'>'+App.SUB.status[k]+'</option>'}).join("")+'</select></label>'+
        '<label><input type="checkbox" data-f="public"'+(s.public?' checked':'')+'> Show publicly (Roadmap and issues page, without the sender’s name)</label>'+
        '<label class="wide">Reply (the sender sees it)<textarea data-f="admin_note" rows="2" maxlength="2000">'+esc(s.admin_note||"")+'</textarea></label>'+
        '<div class="act"><button type="button" class="sm" data-act="save">Save</button><button type="button" class="sm" data-act="del">Delete</button><span class="muted" data-msg></span></div></div>'
      :(s.admin_note?'<p class="muted">Reply: '+esc(s.admin_note)+'</p>':''))+'</article>';
  }
  function draw(){
    var h='<h1>Admin panel</h1>';
    if(!A.on||!A.user()){root.innerHTML=h+'<p class="muted">Sign in with Discord to open the admin panel.</p>';return}
    if(!A.role()){root.innerHTML=h+'<p class="muted">Only admins can open this page.</p>';return}
    h+='<p class="sub">You are signed in as '+(owner()?'the owner: you can change and reply to everything':'a collaborator: you can read everything; Ramsey makes the changes')+'. Code changes go through GitHub pull requests that Ramsey approves (docs/admin-setup.md).</p>';
    h+='<nav class="seg" aria-label="Admin">'+[["inbox","Inbox"],["prs","Pull requests"],["req","Request a change"],["status","Service status"]].map(function(t){return '<button type="button" data-tab="'+t[0]+'"'+(t[0]===tab?' aria-current="true"':'')+'>'+t[1]+'</button>'}).join("")+'</nav>';
    if(tab==="prs"){
      h+='<p class="muted">Changes Noxie and Giz have proposed. Open one to see every file with the lines added (green) and removed (red); nothing goes live until you approve and merge it on GitHub.</p>';
      if(!prs)h+='<p class="loading">Loading\u2026</p>';
      else if(prs.err)h+='<p class="err">Could not reach GitHub ('+esc(prs.err)+'). It allows 60 checks an hour; try again later.</p>';
      else h+='<section class="card glass"><h2>Waiting for your review ('+prs.open.length+')</h2>'+(prs.open.length?'<ul class="prs">'+prs.open.map(prRow).join("")+'</ul>':'<p class="muted">None right now.</p>')+'</section>'+
        '<section class="card glass"><h2>Recently merged</h2>'+(prs.merged.length?'<ul class="prs">'+prs.merged.map(prRow).join("")+'</ul>':'<p class="muted">None yet.</p>')+'</section>';
      h+='<p><a href="https://github.com/'+REPO+'/pulls" target="_blank" rel="noopener">All pull requests on GitHub</a> \u00b7 <button type="button" class="sm" data-act="reprs">Check again</button></p>';
      root.innerHTML=h;return;
    }
    if(tab==="req"){
      if(!req.name){var u=A.user(),m=(u&&u.user_metadata)||{};req.name=m.custom_claims&&m.custom_claims.global_name||m.full_name||m.name||""}
      h+='<p class="muted">'+(owner()?'Describe the change, then copy the prompt into Claude Code in your copy of the repo. As the owner, your change goes straight to the live site once it is checked.':'Describe the change, then copy the prompt into Claude Code (or another AI coding tool) in your copy of the repo. It makes the change on its own branch and opens a pull request for Ramsey to review.')+' Ideas or problems you do not want to code yourself go in <a href="#/data/feedback">Suggest or report</a> instead.</p>';
      h+='<form class="card glass fb" id="req"><label>Your name (goes in the changelog)<input name="who" maxlength="40" value="'+esc(req.name)+'"></label>'+
        '<fieldset class="pick"><legend>Type of change</legend><div class="chips">'+Object.keys(KINDS).map(function(k){return '<label><input type="radio" name="kind" value="'+k+'"'+(req.kind===k?' checked':'')+'><span>'+KINDS[k]+'</span></label>'}).join("")+'</div></fieldset>'+
        '<label>What do you want to change?<textarea name="what" rows="4" maxlength="2000" placeholder="e.g. On the Mining gear page, show the respawn time next to each node.">'+esc(req.what||"")+'</textarea></label>'+
        '<label>Which page? <span class="muted">(optional)</span><input name="page" maxlength="200" value="'+esc(req.page||"")+'" placeholder="e.g. Gather > Gathering gear by level"></label>'+
        '<label>Why, or a source to check against <span class="muted">(optional)</span><textarea name="why" rows="2" maxlength="1000">'+esc(req.why||"")+'</textarea></label></form>';
      var text=prompt(req,owner()),lines=text.split("\n").length;
      h+='<section class="card glass"><h2>Prompt to copy <span class="act"><button type="button" class="sm" data-act="copy">Copy</button></span></h2><pre class="prompt" id="ptext">'+esc(text)+'</pre><p class="muted" id="cmsg">'+lines+' lines. Paste it into Claude Code opened in your copy of the repo.</p></section>';
      h+='<details class="card glass"><summary><b>First time? How to get set up</b></summary><ol class="steps-how"><li>Accept the GitHub collaborator invite from your email.</li><li>Install <a href="https://desktop.github.com/" target="_blank" rel="noopener">GitHub Desktop</a> and clone <code>'+REPO+'</code>.</li><li>Install <a href="https://claude.com/claude-code" target="_blank" rel="noopener">Claude Code</a> and open it in that folder.</li><li>Paste the prompt. It works on its own branch and opens a pull request.</li><li>Ramsey sees it under Pull requests, checks it and merges it. Then it is live.</li></ol></details>';
      root.innerHTML=h;return;
    }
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
  // the prompt updates as you type (only the prompt box is redrawn, so typing is not interrupted)
  root.addEventListener("input",function(e){
    var f=e.target.form;if(!f||f.id!=="req")return;
    req={name:f.who.value.trim(),kind:f.kind.value,what:f.what.value.trim(),page:f.page.value.trim(),why:f.why.value.trim()};
    var t=prompt(req,owner());root.querySelector("#ptext").textContent=t;root.querySelector("#cmsg").textContent=t.split("\n").length+" lines. Paste it into Claude Code opened in your copy of the repo.";
  });
  root.addEventListener("click",function(e){
    var t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;if(tab==="status"&&!stat)loadStatus();else if(tab==="prs"&&!prs)loadPRs();else draw();return}
    var k=e.target.closest("[data-kind]");if(k){kind=k.dataset.kind;draw();return}
    var a=e.target.closest("[data-act]");if(!a)return;
    if(a.dataset.act==="recheck"){loadStatus();return}
    if(a.dataset.act==="reprs"){loadPRs();return}
    if(a.dataset.act==="copy"){var pt=root.querySelector("#ptext").textContent;(navigator.clipboard?navigator.clipboard.writeText(pt):Promise.reject()).then(function(){root.querySelector("#cmsg").textContent="Copied."},function(){var sel=getSelection(),r=document.createRange();r.selectNodeContents(root.querySelector("#ptext"));sel.removeAllRanges();sel.addRange(r);root.querySelector("#cmsg").textContent="Your browser blocked copying, so the text is selected: press Ctrl+C (or long-press on a phone)."});return}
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
