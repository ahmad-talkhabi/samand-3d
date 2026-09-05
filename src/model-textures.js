import { SRGBColorSpace, TextureLoader } from 'three';
import tireUrl from '../textures/Pars_Tire.jpeg?url';
import glassColorUrl from '../textures/plane_divided_DefaultMaterial_BaseColor-plane_divided_Defaul.png?url';
import glassNormalUrl from '../textures/plane_divided_DefaultMaterial_Normal.jpeg?url';
import glassRoughnessUrl from '../textures/plane_divided_DefaultMaterial_Roughness@channels=G.png?url';
import glassMetalnessUrl from '../textures/plane_divided_DefaultMaterial_Roughness@channels=B.png?url';
import outerTailUrl from '../textures/97c58bcb8ccd197468fdec2e27feedcb.png?url';
import innerTailUrl from '../textures/خطر-سمند-قدیم.png?url';

export async function applyModelTextures(car, maxAnisotropy) {
  const urls = {
    tire: tireUrl, glassColor: glassColorUrl, glassNormal: glassNormalUrl,
    glassRoughness: glassRoughnessUrl, glassMetalness: glassMetalnessUrl,
    outerTail: outerTailUrl, innerTail: innerTailUrl,
  };
  const loader = new TextureLoader();
  const textures = new Map();
  const failures = [];
  await Promise.all(Object.entries(urls).map(async ([name, url]) => {
    try {
      const texture = await loader.loadAsync(url);
      texture.flipY = false;
      texture.anisotropy = Math.min(8, maxAnisotropy);
      if (['tire', 'glassColor', 'outerTail', 'innerTail'].includes(name)) {
        texture.colorSpace = SRGBColorSpace;
      }
      textures.set(name, texture);
    } catch (error) {
      console.warn(`Could not load ${name} texture; keeping the model's original material.`, error);
      failures.push(name);
    }
  }));

  const replacements = new Map();
  function assign(material, slot, name) {
    const source = textures.get(name);
    if (!source) return;
    const original = material[slot];
    const key = `${name}:${original?.uuid ?? 'default'}`;
    if (!replacements.has(key)) {
      // Preserve UV channels, transforms, and samplers from the embedded GLB.
      // Some glass meshes use TEXCOORD_1; the others use TEXCOORD_0.
      const texture = original ? original.clone() : source.clone();
      texture.source = source.source;
      texture.colorSpace = source.colorSpace;
      texture.flipY = false;
      texture.anisotropy = source.anisotropy;
      texture.needsUpdate = true;
      replacements.set(key, texture);
    }
    material[slot] = replacements.get(key);
    material.needsUpdate = true;
  }

  const materials = new Set();
  car.traverse((mesh) => {
    if (mesh.isMesh) {
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => materials.add(m));
    }
  });
  for (const material of materials) {
    if (material.name.startsWith('wire_177088026')) assign(material, 'map', 'tire');
    if (material.name === 'Glass') {
      assign(material, 'map', 'glassColor');
      assign(material, 'normalMap', 'glassNormal');
      assign(material, 'roughnessMap', 'glassRoughness');
      assign(material, 'metalnessMap', 'glassMetalness');
    }
    const tail = {
      'Material.007': 'outerTail', 'Material.008': 'outerTail',
      'Material.006': 'innerTail', 'Material.009': 'innerTail',
    }[material.name];
    if (tail && textures.has(tail)) {
      assign(material, 'map', tail);
      material.emissiveMap = material.map;
      material.metalness = 0;
      material.roughness = 0.35;
    }
  }
  return failures;
}
