import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const read = file=>fs.readFileSync('src/'+file,'utf8').trim().replaceAll('export ','').replace(/^import .*$/gm,'')
fs.writeFileSync('scratch/check.html','<meta charset=utf-8><body style="margin:0;background:black"><canvas width=1520 height=2080 style="width:532px;height:728px"></canvas><script>'+read('config/languages143.js')+read('scene/createBouquet.js')+';createBouquet(document.querySelector("canvas"))(14)</script>')
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-gpu','--no-first-run','--user-data-dir='+process.cwd()+'/scratch/profile143','--window-size=532,728','--screenshot='+process.cwd()+'/scratch/check.png','file:///'+process.cwd().replaceAll('\\','/')+'/scratch/check.html'],{timeout:15000})

