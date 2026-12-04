import * as THREE from 'three'

/**
 * Affiche un plan d'architecte (traits sombres sur fond blanc) sur une dalle colorée :
 * le blanc devient la couleur de la dalle, les traits prennent la couleur d'encre.
 * Fonctionne avec n'importe quel plan uploadé, sans prétraitement.
 */
export function createPlanMaterial(texture: THREE.Texture, rect: [number, number, number, number] = [0, 0, 1, 1]) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      map: { value: texture },
      paper: { value: new THREE.Color('#fbf6ea') },
      ink: { value: new THREE.Color('#1d2b44') },
      opacity: { value: 1 },
      rect: { value: new THREE.Vector4(...rect) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform vec3 paper;
      uniform vec3 ink;
      uniform float opacity;
      uniform vec4 rect;
      varying vec2 vUv;
      void main() {
        // vUv : coordonnées du cadrage commun ; on les ramène dans l'image calée
        vec2 n = vec2(vUv.x, 1.0 - vUv.y);
        vec2 iuv = vec2((n.x - rect.x) / (rect.z - rect.x), 1.0 - (n.y - rect.y) / (rect.w - rect.y));
        bool outside = any(lessThan(iuv, vec2(0.0))) || any(greaterThan(iuv, vec2(1.0)));
        float lum = outside ? 1.0 : dot(texture2D(map, iuv).rgb, vec3(0.299, 0.587, 0.114));
        float line = smoothstep(0.95, 0.35, lum);
        gl_FragColor = vec4(mix(paper, ink, line), opacity);
        #include <colorspace_fragment>
      }
    `,
  })
}
