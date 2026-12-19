import type { PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
/** One final-image pass: subtle edge shading, followed by ACES and sRGB output. */
export function createPostprocessing(renderer:WebGLRenderer,scene:Scene,camera:PerspectiveCamera) {
 const composer=new EffectComposer(renderer);
 const render=new RenderPass(scene,camera);
 const output=new OutputPass();
 output.material.fragmentShader=output.material.fragmentShader.replace('// tone mapping',`vec2 edge = vUv - vec2(0.5);
 gl_FragColor.rgb *= 1.0 - 0.24 * smoothstep(0.12, 0.65, length(edge));
 // tone mapping`);
 composer.addPass(render);composer.addPass(output);
 return {composer,dispose:()=>{render.dispose();output.dispose();composer.dispose();}};
}