const {chromium} = require('playwright-core')
const assert = require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try {
  for(const black of [false,true]){
   const p=await browser.newPage()
   p.setDefaultTimeout(3500)
   await p.route('**/api/game/*', async route=>{
     const response=await route.fetch()
     const game=await response.json()
     if(black)game.black='demo'
     const tags=['mistake','mistake','blunder','blunder','miss','miss','inaccuracy','inaccuracy']
     tags.forEach((tag,i)=>game.rows[i].tag=tag)
     await route.fulfill({response,json:game})
   })
   await p.goto('http://127.0.0.1:8080')
   await p.locator('.levy img').waitFor()
   await p.getByTitle('В начало').click()
   await p.getByTitle('Перевернуть').click()
   for(let i=0;i<8;i++){
     await p.keyboard.press('ArrowRight')
     const angry=i<6 && i%2===Number(black)
     await p.locator('.levy img').evaluate(img=>img.decode())
     assert.equal(await p.locator('.levy .brows').count(),0)
     assert.equal(await p.locator('.levy img').getAttribute('src'),angry?'/levy.png':'/levy-calm.png')
   }
   await p.close()
  }
  console.log('OK: both colors, flipped board, mistakes, blunders, misses and inaccuracies')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
