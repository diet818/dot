const ready=Promise.all(['strip',...types,...people,...gear.slice(1)].map(load)).then(()=>{
 setupCity();cam.position.set(2,2.6,12);cam.lookAt(2,5,-20);draw(0);draw(1);$('play').textContent='ENTER THE STRIP'
}).catch(e=>console.error(e.stack))
