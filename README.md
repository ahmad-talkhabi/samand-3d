# Samand 3D Showroom

An interactive Three.js viewer for `Samand.glb`, with orbit and zoom controls and working headlights and taillights. The headlights illuminate the ground.

![The showroom with the default three-quarter view](screenshot.png)

Persian guide: [README.fa.md](README.fa.md)

## Requirements

- Node.js 18, 20 or 22, or newer
- A browser with WebGL 2: Chrome, Firefox, Edge or Safari

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173.

Build for production with `npm run build`, then preview with `npm run preview`.
The model is bundled with the production output. After installation, the viewer does not require a CDN.

## Features

- Original, white, black, blue, and red body colors
- Day and night lighting, independent of the vehicle lights
- Three-quarter, front, rear, side, and top camera views
- Automatic camera orbit, which stops when you interact or select a view
- Wireframe mode, zoom buttons, and PNG image export
- Wheel rotation with start/stop control
- Simple ground markings that scroll in sync with the wheels
- Soft shadow on the ground and image-based lighting from a generated room environment

The interface is in English. The settings panel starts collapsed on mobile. The GLB does not include door or hood opening animations. The model file is about 32 MB, so the first load can take a moment on a slow connection.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Page markup and the settings panel |
| `src/main.js` | Scene, lights, ground, camera, and the controls that drive them |
| `src/model-textures.js` | Replaces tire, glass and rear-light textures at run time |
| `src/wheels.js` | Wheel rotation and the distance travelled |
| `src/style.css` | Layout of the page and the panel |
| `Samand.glb` | The 3D model |
| `textures/` | Texture images applied at run time |

## Model textures

The viewer loads the supplied files in `textures/` for tire tread, glass color/opacity, glass normals, roughness, metalness, and the inner and outer rear light lenses. Existing GLB UV channels and texture transforms are preserved. Rear light textures also mask the emissive lighting.

The ground AO image is not applied: the scene already casts a dynamic ground shadow, and the moving ground markings should remain independent of it. If an external texture fails to load, the viewer keeps that material's original GLB texture and displays a notice.

## 3D model credit

The car model is "IKCO SAMAND X7 (FREE IRANIAN CAR)" by Mpgs.studio3DModels (MPGS.STUDIOS), licensed under [CC BY 4.0]. It may be shared and adapted, also commercially, as long as the creator is credited. Keep `THIRD-PARTY-NOTICES.md` with any copy of the model. This project is not affiliated with Iran Khodro.

[CC BY 4.0]: https://creativecommons.org/licenses/by/4.0/
