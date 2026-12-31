const scopePrivateAccount=new URLSearchParams(location.search).get('account')==='manage';
if(scopePrivateAccount){const meta=document.createElement('meta');meta.name='robots';meta.content='noindex,nofollow';document.head.append(meta)}
if(!scopePrivateAccount&&location.protocol==='https:'&&(!location.hash||['#home','#magazines'].includes(location.hash))&&!new URLSearchParams(location.search).has('sport')){
 location.replace('./football.html'+location.search+(location.hash||'#home'))
}
