if(location.protocol==='https:'&&(!location.hash||['#home','#magazines'].includes(location.hash))&&!new URLSearchParams(location.search).has('sport')){
 location.replace('./football.html'+location.search+(location.hash||'#home'))
}
