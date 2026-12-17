// Analytic sky reflection on tiny moving pieces. This shares the scene's
// light uniforms instead of allocating a second HDR capture or an environment
// render. A derivative window fades the brushed finish beyond one texel.
const declarations=`
  varying vec3 alloyPosition; // Local metre coordinates for radial scratches.
  uniform vec3 uSky;          // Current zenith colour.
  uniform vec3 uCloud;        // Bright edge of the horizon.
  uniform vec3 uFog;          // Distant terrain reflection.
  uniform vec3 uSun;          // Linear key radiance.
  uniform vec3 uToward;       // Normalized world direction to the sun.
  uniform float uShelter;     // Indoor occlusion of the upper hemisphere.
  uniform float uNight;       // Day through sunset to moonlight.
`;
const reflectSky=`
  vec3 eyeDirection=normalize(vViewPosition);
  vec3 ray=transformDirectionByInverseViewMatrix(reflect(-eyeDirection,normal),viewMatrix);
  float visibleSky=smoothstep(-.13,.11,ray.y);
  float horizon=exp(-abs(ray.y)*9.);
  vec3 terrain=uFog*.297;
  vec3 reflectedSky=mix(terrain,uSky,visibleSky)+uCloud*horizon*.436;
  float sunglint=pow(max(0.,dot(ray,uToward)),mix(139.,9.,material.roughness));
  reflectedSky+=uSun*sunglint*.58;
  reflectedSky*=mix(1.,.39,uShelter)*mix(1.,.66,uNight);
  float viewFalloff=pow(1.-clamp(dot(normal,eyeDirection),0.,1.),4.);
  float stripe=dot(alloyPosition,vec3(537.,17.,862.));
  float brushed=1.+sin(stripe)*.082*(1.-smoothstep(.42,2.8,fwidth(stripe)));
  // Two interrupted scores in the clear coat. Anchor the masks to each
  // casting so the scratches move with the aircraft and the player's hand.
  vec2 grain=vec2(alloyPosition.x+.42*alloyPosition.z,alloyPosition.y-.37*alloyPosition.z);
  float groove=137.*grain.x+42.*sin(1.37*grain.y);
  float density=sin(grain.y*96.)*sin(grain.x*116.)*.5+.5;
  float resolvable=1.-smoothstep(.23,1.36,fwidth(groove));
  float wear=smoothstep(.964,.996,sin(groove))*resolvable*density;
  reflectedLight.directDiffuse*=1.-wear*.236;
  brushed+=wear*.41;
  vec3 polish=mix(diffuseColor.rgb,vec3(.89),.051+viewFalloff*.469);
  reflectedLight.indirectSpecular+=brushed*polish*reflectedSky*metalnessFactor;
`;

export function reflectMetal(surface,world) {
  const {state}=world.lights;
  surface.onBeforeCompile=shader=>{
    for(const key of ['uSky','uCloud','uFog','uSun','uToward','uShelter','uNight'])shader.uniforms[key]=state[key];
    shader.vertexShader='varying vec3 alloyPosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nalloyPosition=position;');
    shader.fragmentShader=declarations+shader.fragmentShader.replace(
      '#include <lights_fragment_end>','#include <lights_fragment_end>\n'+reflectSky);
  };
  surface.customProgramCacheKey=()=> 'highwater-brushed-metal';
  return surface;
}
