// Invisible guides in reference pixels. Coordinates are cubic control points.
// The silhouette masks hide the stems and petals behind each foreground bloom.
const outline = 'M359 248 Q369 185 423 177 L428 125 Q491 85 525 94 Q579 55 626 55 L710 85 L725 112 Q790 108 803 169 Q847 188 854 233 L813 276 Q837 338 760 385 Q678 448 590 452 Q402 421 388 279Z'

export const blooms = [
  // name, center, width, height, rotation, primary, tilt, curl offset
  ['crown',601,240,468,374,0,'en',-17,0],
  ['left',295,367,294,266,-.22,'es',-10,-21],
  ['right',906,367,294,266,.19,'it',-5,16],
  
  ['front left',426,565,317,284,-.15,'ko',-1,-17],
  ['front right',775,565,328,287,.11,'de',0,10],
]

export function layout(surface, occlude) {
  let group
  const line = (part,curve,height,light,id,shade='red') =>
    surface(group,part,curve,height,light,id,shade)
  group = 'stems'
  for(const [i,c] of [
    [302,457,567,718,615,818,525,1040],
    [564,401,603,743,573,891,571,1043],
    [636,401,555,744,601,900,618,1043],
    [904,457,569,777,610,890,650,1043],
    [366,693,486,728,524,723,576,839],
    [822,691,715,707,666,729,595,839]
  ].entries()) {
    for(const d of [-7,0,7]) line(i+1,c.map((x,k)=>k%2?x:x+d),d?7:14,d?.32:.84,null,'green')
  }
  for(const [name,top,bottom,id] of [
    ['left tip',[201,566,266,543,312,590,364,657],[201,566,263,596,258,652,364,657]],
    ['right tip',[852,659,902,580,948,538,1007,575],[852,659,937,656,968,590,1007,575]],
    ['left leaf',[248,756,309,654,368,684,477,726],[248,756,334,741,332,818,477,726],'es'],
    ['right leaf',[704,721,803,690,853,692,908,788],[704,721,795,828,848,757,908,788],'ru'],
  ]) {
    group=name
    for(let j=0;j<=7;j++) {
      const c=top.map((v,k)=>v+(bottom[k]-v)*j/7)
      line('blade',c,9,[.83,.25,.45,.3,.63,.39,.28,.56][j],null,'green')
    }
    if(id) line('vein',id==='es'?[292,738,326,722,362,728,402,734]:[750,735,787,742,843,763,876,764],14,.65,id,'green')
  }
  group='bow'
  for(const side of [-1,1]) {
    const mirror=c=>c.map((v,i)=>i%2?v:587+side*(587-v))
    const part=side<0?'left':'right'
    for(const d of [-1,0,1]) {
      line(part+' loop',mirror([421+d*5,817,456,737+d*12,505,808+d*10,578,835+d*8]),d?5:16,d?.34:.86,null,'pink')
      line(part+' return',mirror([421+d*5,817,421,889+d*9,532,849+d*9,578,840+d*7]),d?6:13,d?.39:.83,null,'pink')
    }
    for(let j=0;j<7;j++) {
      const u=j/6
      line(part+' tail',mirror([569+u*12,838+u*5,502+u*28,870,442+u*34,903,427+42*u,1006+22*u-28*Math.sin(Math.PI*u)]),
        10, [.86,.33,.66,.37,.7,.31,.8][j],null,'pink')
    }
  }
  for(let i=0;i<5;i++) line('knot',[569+i*9,819,565+i*9,832,565+i*9,845,570+i*9,855],10,i%2?.62:1,null,'pink')

  for(const [layer,[name,cx,cy,w,h,a,hero,tilt,offset]] of blooms.entries()) {
    group=name
    const transform=new DOMMatrix().translate(cx,cy).rotate(a*180/Math.PI).scale(w/500,h/398).translate(-606,-254)
    occlude(outline,transform,layer+1)
    const place=(part,c,size,light,id)=>{
      const path=[]
      for(let i=0;i<8;i+=2) {
        const p=transform.transformPoint({x:c[i],y:c[i+1]})
        path.push(p.x,p.y)
      }
      surface(group,part,path,size*w/500,light,id,'red',layer+1)
    }
    // Each pair spans a separate lip and its recessed base.
    function fold(part,rim,base,n,brightness=1) {
      n = Math.ceil(n*.72)
      for(let j=0;j<n;j++) {
        const u=j/n
        const curve=rim.map((v,k)=>v+(base[k]-v)*u)
        place(part,curve,j===0?19:12,brightness*(j===0?1:j===1?.43:.31-.15*u))
      }
    }
    fold('outer left',[360,244,397,133,437,179,482,262],[412,276,448,216,461,244,510,290],6,.77)
    fold('outer right',[739,251,755,166,806,133,852,234],[686,310,777,226,788,213,818,262],6,.84)
    fold('back left',[429,129,472,125,494,78,539,101],[432,218,469,152,514,116,566,145],6)
    fold('back right',[688,103,721,136,781,94,798,157],[664,177,733,195,758,151,771,225],6,.85)
    fold('crown',[512,120,558,64,621,33,711,86],[508,159,579,118,672,104,743,169],5,.94)
    fold('left curl',[477,228,448,184,497,130,540,114],[535,253,483,230,511,176,558,151],6,.85)
    fold('right curl',[691,233,760,193,722,116,684,93],[741,235,795,192,782,158,742,143],5,.91)

    const x=615+offset
    fold('heart',[531,157,x-73,84,x+53,98,697,150],[554,184,x-50,153,x+46,120,672,184],4,.83)
    fold('bud',[575,162,x-28,121,x+58,118,662,160],[590,173,x,151,x+33,140,633,177],3,.97)
    fold('spiral',[601,177,x+38,167,x+8,133,596,161],[610,191,x+37,174,x+35,150,603,169],2,.86)
    fold('furled left',[522,155,552,197,x-4,177,656,209],[508,194,550,219,614,197,652,241],4,.71)
    fold('furled right',[606,201,667,177,690,163,686,132],[624,227,692,200,729,184,697,151],4,.75)
    fold('cupped face',[437,204,488,300,617,316,713,232],[466,187,527,219,640,203,713,168],7,.39)
    fold('left sweep',[372,237,430,293,483,290,594,310],[406,301,474,335,503,345,590,367],7,.96)
    fold('right sweep',[540,350,631,259,753,299,774,150],[582,393,688,352,804,269,802,210],7,.9)
    fold('front left',[391,282,464,358,529,337,635,421],[475,377,511,421,553,436,632,449],7,.76)
    fold('front right',[561,393,686,319,750,329,850,222],[629,444,717,379,792,363,812,267],8,1)
    if(!layer) {
      place('lower fold',[499,345,548,370,612,366,676,341],33,1.52,'fr')
    }
    place('base',[425,342,517,458,697,467,796,321],13,.73)
    const half={en:119,es:107,it:106,ko:101,de:158}[hero]
    const y=hero==='de'?253:layer?242:214
    place('face',[615-half,y+9-tilt,560,y+9,675,y+2,615+half,y-8+tilt],hero==='de'?63:69,1.7,hero)
  }
  group='caption'
  line('number',[398,1113,430,1113,490,1113,526,1113],92,1,'143','caption')
  line('languages',[540,1120,630,1120,728,1120,822,1120],66,1,'languages.','caption')
  line('dedication',[352,1206,500,1206,700,1206,848,1206],56,.94,'One feeling. Only you.','caption')
}








