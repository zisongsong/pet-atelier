// Draw after the portrait on its 1000px artboard. The stage owns floor shadows.
// Atlas views: planted, partly upturned, side, sole toward camera.
window.turnBoots=(()=>{
  'use strict'
  // view, centre, width / height, roll, ankle shear, facing, optional occlusion.
  // Paint the far boots before the near ones. Cropped rear cuffs tuck beneath
  // each haunch and the black cat's trailing tail.
  const dog=[
    [
      [0,326,846,126,95,-.04,-.07,-1,'M247 805 Q323 809 391 826 L396 900 H239 Z'],
      [0,683,846,119,95,.04,.05,1,'M626 822 Q699 811 748 804 L752 900 H617 Z'],
      [0,442,854,144,123,0,.17,-1],
      [0,582,854,143,123,0,-.20,1]
    ],[
      [2,365,824,145,110,-.37,.08,1,'M270 782 Q333 789 392 774 L449 853 L409 886 H293 Z'],
      [0,234,839,137,116,.025,.12,1],
      [1,767,813,157,147,.045,.16,1],
      [0,529,851,152,128,.008,.135,1]
    ]
  ]
  const cat=[
    [
      [0,404,864,78,67,-.035,-.05,-1,'M370 850 Q392 840 427 835 L438 900 H361 Q383 877 370 850 Z'],
      [0,596,864,78,67,.035,.05,1,'M564 835 Q595 836 631 850 L643 898 H560 Z'],
      [0,458,873,90,78,0,.08,-1],
      [0,540,873,90,78,0,-.08,1]
    ],[
      [2,574,868,137,93,-.38,.14,1,'M509 851 Q560 837 606 838 Q625 847 639 881 L635 914 H531 L523 892 Q510 868 509 851 Z'],
      [2,700,874,128,112,-.37,.19,1],
      [3,752,464,124,120,-.18,.025,1]
    ]
  ]
  function draw(g,s,view=0){
    const i=s.shoe
    if(!Number.isInteger(i)||i<0||i>3||(s.p!==0&&s.p!==5))return
    const night=s.p===5,feet=(night?cat:dog)[view===1?1:0]
    for(let n=0;n<feet.length;n++){
      const [j,x,y,w,h,angle,shear,sign,clip]=feet[n]
      const sprite=window.portraitShoes.shoe(i,j,night)
      g.save()
      // Restrict every blend operation to the boot's own vicinity, including
      // when the caller renders into a translucent premultiplied layer.
      const roi=new Path2D()
      roi.rect(x-w*.74,y-h*.74,w*1.48,Math.min(h*1.48,920-y+h*.74))
      g.clip(roi)
      g.imageSmoothingQuality='high'
      if(clip)g.clip(new Path2D(clip))
      g.translate(x,y);g.rotate(angle);g.transform(sign,0,shear,1,0,0)
      // The seam shade stays on the leg and cannot darken the floor or
      // interfere with an enclosing rig transform.
      if(j!==3){
        g.save();g.globalCompositeOperation='source-atop'
        g.translate(-w*.064,-h*.29)
        if(j===1)g.rotate(-.33)
        if(j===2)g.rotate(.41)
        g.scale(w*.39,h*.13)
        const light=g.createRadialGradient(0,0,.09,0,0,1)
        light.addColorStop(0,night?'#0702138f':'#6a2a2343')
        light.addColorStop(1,'rgba(20,9,19,0)')
        g.fillStyle=light;g.fillRect(-1,-1,2,2)
        g.restore()
      }
      if(clip)g.filter=night?'brightness(.78)':'brightness(.92)'
      if(j===3){
        // A short glimpse of the embroidered cuff beneath the near-facing sole.
        const cuff=window.portraitShoes.shoe(i,1,true)
        g.save()
        g.translate(4,15);g.rotate(3.31)
        g.drawImage(cuff,-.45*w,-.48*h,.90*w,.96*h)
        g.restore()
      }
      g.drawImage(sprite,-w/2,-h/2,w,h)
      g.restore()
    }
  }
  return {draw}
})()
