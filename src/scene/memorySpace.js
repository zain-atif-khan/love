import * as THREE from 'three'

export function randomSequence(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

export const mix = (a,b,t) => a+(b-a)*t
export function ease(a,b,t) {
  const x = Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

// A world unit at distance one projects to one viewport height.
export function memorySpace(canvas, count) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:false})
  const camera = new THREE.PerspectiveCamera(2*Math.atan(.5)*180/Math.PI,1,.08,220)
  const scene = new THREE.Scene()
  const random = randomSequence(712)
  const positions = [], light = [], depth = []
  // Nearby motes, intermediate field and a deep sky beyond the final stop.
  for (const [n,spread,near,far,size] of [
    [3400,14,0,12*count+14,2.7], [5200,42,12,12*count+50,1.68], [5100,124,12*count+54,192,1.24]
  ]) {
    for (let i=0;i<n;i++) {
      depth.push(spread*1.6)
      positions.push((random()-.5)*spread*2.2,(random()-.5)*spread,-mix(near,far,random()))
      light.push(size*(.55+random()**3),.34+.66*random()**2,random())
    }
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.setAttribute('light',new THREE.Float32BufferAttribute(light,3))
  geo.setAttribute('range',new THREE.Float32BufferAttribute(depth,1))
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    uniforms:{ratio:{value:1}, brightness:{value:1}},
    vertexShader:`
      attribute vec3 light;
      attribute float range;
      uniform float ratio;
      varying vec3 tint;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float z=max(.1,-p.z);
        gl_Position=projectionMatrix*p;
        gl_PointSize=ratio*clamp(light.x*(1.15+6./z),1.75,8.);
        tint=mix(vec3(1.,.48,.62),vec3(1.,.97,.93),light.z)*light.y*smoothstep(.15,1.6,z)*(1.-smoothstep(.55*range,range,z));
      }`,
    fragmentShader:`
      varying vec3 tint;
      uniform float brightness;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=dot(p,p);
        gl_FragColor=vec4(tint,brightness*(exp(-14.*r)+.14*exp(-6.*r)));
      }`
  })
  scene.add(new THREE.Points(geo,material))
  const stops=Array.from({length:count+1},(_,i)=>new THREE.Vector3(
    Math.sin(i*2.3)*2,Math.sin(i*1.65)*.86,-12*i))
  const route=new THREE.CatmullRomCurve3(stops)
  const stars=stops.slice(1).map(p=>p.clone())
  const projected = new THREE.Vector3()
  const pullback = new THREE.Vector3(0,0,3)
  return {
    resize(w,h,dpr,layouts) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w,h,false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
      material.uniforms.ratio.value=dpr
      stars.forEach((p,i)=>{
        const {x,y}=layouts[i]
        p.copy(stops[i+1])
        p.x+=3*(x-w/2)/h
        p.y-=3*(y-h/2)/h
        p.z-=3
      })
    },
    draw(progress,retreat,brightness) {
      route.getPoint(progress,camera.position)
      camera.position.lerp(pullback,retreat)
      material.uniforms.brightness.value=brightness
      renderer.render(scene,camera)
    },
    project(i,w,h) {
      const distance=camera.position.z-stars[i].z
      if(distance<=.1) return null
      projected.copy(stars[i]).project(camera)
      return {x:(1+projected.x)*w/2,y:(1-projected.y)*h/2,distance}
    },
    dispose() {
      geo.dispose()
      material.dispose()
      renderer.dispose()
    }
  }
}
