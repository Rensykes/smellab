import { Color, type ColorRepresentation, MeshPhysicalMaterial } from 'three';
import { isCalm } from '@scripts/motion';
import { clock } from './clock';

interface SoftMaterialOptions {
  /** Quanto ondeggiano le parti lontane dal corpo. */
  sway?: number;
  /** Distanza dal centro da cui comincia l'ondeggiamento. */
  swayFrom?: number;
  /** Sfasa l'ondeggiamento, così le cellule non si muovono tutte insieme. */
  phase?: number;
  /** Forza del bordo luminoso. */
  rim?: number;
  roughness?: number;
  clearcoat?: number;
}

export interface SoftMaterial extends MeshPhysicalMaterial {
  /** Distanza dal centro a cui si trova l'onda di calcio. */
  wave: { value: number };
}

const WAVE_GLOW: ColorRepresentation = '#fff3a8';
/** Posizione dell'onda quando non c'è: abbastanza lontana da non vedersi. */
export const WAVE_OFF = -9;

/** Materiale morbido delle cellule: ondeggia, ha un bordo luminoso e può essere attraversato da un'onda. */
export function softMaterial({
  sway = 0,
  swayFrom = 1,
  phase = 0,
  rim = 0.35,
  roughness = 0.5,
  clearcoat = 0.35,
}: SoftMaterialOptions = {}): SoftMaterial {
  const wave = { value: WAVE_OFF };
  const material = Object.assign(
    new MeshPhysicalMaterial({ vertexColors: true, roughness, clearcoat, clearcoatRoughness: 0.45 }),
    { wave },
  );
  const uniforms = {
    uTime: clock,
    uWave: wave,
    uPhase: { value: phase },
    uSway: { value: isCalm ? 0 : sway },
    uSwayFrom: { value: swayFrom },
    uGlow: { value: new Color(WAVE_GLOW) },
    uRim: { value: new Color('#ffffff').multiplyScalar(rim) },
  };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      'uniform float uTime, uPhase, uSway, uSwayFrom;\nvarying float vDistance;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        vDistance = length(position);
        float swayAmount = smoothstep(uSwayFrom, uSwayFrom + 2.2, vDistance) * uSway;
        transformed += swayAmount * vec3(
          sin(uTime * 1.3 + uPhase + position.y * 1.3),
          sin(uTime * 1.1 + uPhase * 2.0 + position.x * 1.2),
          sin(uTime * 0.9 + position.z + uPhase)
        );`,
      );
    shader.fragmentShader =
      'uniform float uWave;\nuniform vec3 uGlow, uRim;\nvarying float vDistance;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        float fromWave = (vDistance - uWave) * 1.9;
        totalEmissiveRadiance += uGlow * exp(-fromWave * fromWave) * 0.5;
        totalEmissiveRadiance += uRim * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6);`,
      );
  };
  return material;
}
