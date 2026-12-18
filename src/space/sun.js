import * as T from "three";
export function makeSun(root, r, mesh, blue = false) {
  const material = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: `varying vec3 v;varying vec3 N;void main(){v=position;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;varying vec3 N;uniform float t;
float h(vec3 a){a=fract(a*.1031);a+=dot(a,a.zyx+31.32);return fract((a.x+a.y)*a.z);}
float n(vec3 a){vec3 p=floor(a),f=fract(a);f=f*f*(3.-2.*f);
return mix(mix(mix(h(p),h(p+vec3(1,0,0)),f.x),mix(h(p+vec3(0,1,0)),h(p+vec3(1,1,0)),f.x),f.y),mix(mix(h(p+vec3(0,0,1)),h(p+vec3(1,0,1)),f.x),mix(h(p+vec3(0,1,1)),h(p+1.),f.x),f.y),f.z);}
uniform bool blue;void main(){vec3 a=v*6.+t*.09;float f=n(a)*.42+n(a*4.+n(a)*2.)*.29+n(a*15.)*.19+n(a*39.)*.1;float b=smoothstep(.18,.85,f+.14*N.z);gl_FragColor=vec4(blue ? mix(vec3(.13,.26,.82),vec3(.5,.89,1.),b) : mix(vec3(1.,.32,.07),vec3(1.,1.,.72),b),1.);}`,
  });

  material.uniforms.blue = { value: blue };
  return mesh(root, new T.SphereGeometry(r, 68, 48), material);
}
