// Legal: terms, privacy and cookies, disclaimer and security, one tab each (#/legal/terms and so on).
// Written to match what the site actually does: no cookies or tracking, settings kept in the browser, and
// Discord sign-in, saves and submissions kept in Supabase. Update this page if any of that changes.
(function(){
"use strict";
var UPDATED="5 December 2026";
var TABS=[["terms","Terms of use"],["privacy","Privacy and cookies"],["disclaimer","Disclaimer"],["security","Security"]];
var TEXT={
terms:'<p>Aeternum Crafting is a free fan tool for players of New World: Aeternum on the Project Azoth server. By using it you agree to these terms.</p>'+
  '<h3>Using the site</h3><ul><li>It is provided as it is, free of charge, with no guarantee that it is complete, correct or always available. It can change or go offline at any time.</li>'+
  '<li>Do not try to break it, overload it, get into parts you are not given access to, or use it to bother other people.</li></ul>'+
  '<h3>Your account</h3><ul><li>Signing in is optional and uses your Discord account. Keep your Discord account secure; you are responsible for what is done with it here.</li>'+
  '<li>Accounts that misuse the site can be removed without notice.</li></ul>'+
  '<h3>Ideas, problems and sources you send</h3><ul><li>Keep them on topic and polite: no spam, insults, adverts or other people’s personal details.</li>'+
  '<li>By sending one, you agree it can be used to improve the site, and that its text (never your name) can be shown on the public <a href="#/data/roadmap">Roadmap and issues</a> page.</li>'+
  '<li>Submissions can be edited, hidden or deleted at the site owner’s choice.</li></ul>'+
  '<h3>Other sites</h3><p>Links to other sites, including Noxie’s build planner, nwdb, NW Buddy and gaming.tools, are given for convenience. Those sites are run by others, under their own terms.</p>',
privacy:'<p>This site collects as little as it can. There are no adverts, no analytics and no tracking.</p>'+
  '<h3>Cookies</h3><p>This site sets <b>no cookies</b>. If you sign in, Discord’s own sign-in page uses Discord’s cookies, under <a href="https://discord.com/privacy" target="_blank" rel="noopener">Discord’s privacy policy</a>.</p>'+
  '<h3>Kept in your browser only</h3><p>Your craft list, prices, choices, gathering levels, levelling plans, attribute settings, saved recipes and the last page you visited are stored in your browser (local storage), on your device. They are not sent anywhere unless you sign in. Clearing this site’s data in your browser removes them.</p>'+
  '<h3>If you sign in with Discord</h3><p>Sign-in is handled by Supabase, the service that stores accounts for this site. It keeps:</p>'+
  '<ul><li>your Discord user ID, display name and profile picture link, given by Discord when you sign in;</li><li>your saved recipes, so they follow you to other devices;</li>'+
  '<li>anything you send through <a href="#/data/feedback">Suggest or report</a>, with your display name. Only the people who run the site see who sent it.</li></ul>'+
  '<p>Your sign-in is kept in your browser until you press <b>Sign out</b>. This data is only used to run this site; it is never sold or shared, apart from the services that run it.</p>'+
  '<h3>Services this site uses</h3><ul><li><b>GitHub Pages</b> hosts the site and, like any web host, sees visitors’ IP addresses (<a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">GitHub privacy statement</a>).</li>'+
  '<li><b>Supabase</b> stores accounts, saves and submissions (<a href="https://supabase.com/privacy" target="_blank" rel="noopener">Supabase privacy policy</a>).</li>'+
  '<li><b>Discord</b> handles sign-in and serves profile pictures.</li></ul>'+
  '<h3>Removing your data</h3><p>Sign out to remove the sign-in from your browser. To have your account, saves and submissions deleted, ask through <a href="#/data/feedback">Suggest or report</a> or message the site owner on Discord; deleting your account deletes your saves and submissions with it.</p>',
disclaimer:'<ul><li>This is an unofficial fan site. It is not made, endorsed or supported by Amazon Games. New World and New World: Aeternum are trademarks of Amazon; game names and data belong to their owners.</li>'+
  '<li>Game data is read from the Season 10 game files and checked against community sites where possible. Project Azoth may change things, so numbers may not match what you see in game. Anything not fully confirmed is marked “not 100%”.</li>'+
  '<li>The game files contain no drop chances or amounts, so the site says what <i>can</i> drop, never how often.</li>'+
  '<li>Use the numbers as a guide, at your own risk. The site owner is not responsible for in-game losses, wasted materials or decisions made using this site.</li></ul>',
security:'<p>How this site keeps you and your data safe:</p>'+
  '<ul><li>It is plain files on GitHub Pages, served over HTTPS. There is no server of its own to break into.</li>'+
  '<li>A strict content security policy: the page only runs its own code and only talks to the services listed under Privacy.</li>'+
  '<li>Your saves and submissions are protected inside the database by row-level security: each person can only read and change their own saves, and only the site’s admins can see who sent a submission.</li>'+
  '<li>No passwords: sign-in is through Discord, and this site never sees your Discord password.</li>'+
  '<li>No secret keys in the site’s code; only public keys that are designed to be public.</li></ul>'+
  '<h3>Found a security problem?</h3><p>Please report it privately through <a href="#/data/feedback">Suggest or report</a> (choose <b>Problem</b> and start the title with <b>Security</b>), or message the site owner on Discord. Only the site’s admins can read these. Please do not post details publicly until it is fixed.</p>'
};

App.page("legal",{title:"Legal",render:function(root,param){
  var tab=TABS.some(function(t){return t[0]===param})?param:"terms";
  root.innerHTML='<h1>Legal</h1><nav class="seg" aria-label="Legal">'+TABS.map(function(t){return '<a href="#/legal/'+t[0]+'"'+(t[0]===tab?' aria-current="page"':'')+'>'+t[1]+'</a>'}).join("")+'</nav>'+
    '<div class="prose legal"><h2>'+TABS.filter(function(t){return t[0]===tab})[0][1]+'</h2>'+TEXT[tab]+'<p class="muted">Last updated '+UPDATED+'.</p></div>';
}});
})();
