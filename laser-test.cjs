const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1366,height:820}})
 p.setDefaultTimeout(3000)
 p.on('pageerror',e=>console.error(e))
 await p.goto('http://127.0.0.1:8080')
 await p.locator('.levy img').waitFor()
 await p.waitForTimeout(400)
 for(const flip of [false,true]){
 if(flip) await p.getByTitle('Перевернуть').click()
 await p.keyboard.press('ArrowRight')
 await p.locator('.lasers').waitFor()
 const box=await p.locator('.board').boundingBox()
 const line=p.locator('.lasers line').first()
 assert(Math.abs(+await line.getAttribute('x2')-box.x-box.width*(flip?6.5:1.5)/8)<1)
 assert(Math.abs(+await line.getAttribute('y2')-box.y-box.height*(flip?7.5:.5)/8)<1)
 if(!flip){await p.waitForTimeout(160);await p.screenshot({path:'laser.png'})}
 await p.locator('.lasers').waitFor({state:'detached'})
 await p.keyboard.press('ArrowRight')
 await p.waitForTimeout(150)
 assert.equal(await p.locator('.lasers').count(),0)
 await p.keyboard.press('ArrowLeft')
 await p.keyboard.press('ArrowLeft')
 }
 console.log('OK: capture, rotation, timeout, quiet move')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
