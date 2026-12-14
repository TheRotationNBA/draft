import {copyFileSync,existsSync,mkdirSync,globSync,readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
mkdirSync('www',{recursive:true})
for(const name of ['index.html','support.html','standings.html','standings.json','rotation.svg','rotation.webmanifest','full-scope.svg','carson.json'])copyFileSync('../'+name,'www/'+name)
const cap=(...args)=>execFileSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',...args],{stdio:'inherit'})
for(const platform of ['android','ios'])if(!existsSync(platform))cap('add',platform)
cap('sync')
const res='android/app/src/main/res'
const art='ios/App/App/Assets.xcassets'
const logo=readFileSync('../rotation.svg')
for(const file of globSync([res+'/*/*.png',art+'/*/*.png'])){
 if(!/\/(ic_launcher[^/]*|AppIcon[^/]*|splash[^/]*)\.png$/.test(file))continue
 const {width,height}=await sharp(file).metadata()
 const dim=Math.round(Math.min(width,height)*(file.includes('splash')?.45:file.includes('foreground')?.65:1))
 const icon=await sharp(logo,{density:320}).resize(dim,dim).png().toBuffer()
 await sharp({create:{width,height,channels:3,background:'#08090d'}}).composite([{input:icon}]).removeAlpha().png().toFile(file)
}
for(const file of ['android/app/src/main/assets/public/index.html','ios/App/App/public/index.html']){
 if(!readFileSync(file).equals(readFileSync('../index.html')))throw Error('Stale simulator in '+file)
}
