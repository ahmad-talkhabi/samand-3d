# Samand 3D Showroom

An interactive Three.js viewer for `Samand.glb`, with orbit and zoom controls and working headlights and taillights. The headlights illuminate the ground.

```bash
npm install
npm run dev
```

Open http://localhost:5173.

Build for production with `npm run build`, then preview with `npm run preview`.
The model is bundled with the production output. After installation, the viewer does not require a CDN.

Features:
- Original, white, black, blue, and red body colors
- Day and night lighting, independent of the vehicle lights
- Three-quarter, front, rear, side, and top camera views
- Automatic camera orbit, which stops when you interact or select a view
- Wireframe mode, zoom buttons, and PNG image export
- Wheel rotation with start/stop control
- Simple ground markings that scroll in sync with the wheels

The settings panel starts collapsed on mobile. The GLB does not include door or hood opening animations.

## Model textures

The viewer loads the supplied files in `textures/` for tire tread, glass color/opacity, glass normals, roughness, metalness, and the inner and outer rear light lenses. Existing GLB UV channels and texture transforms are preserved. Rear light textures also mask the emissive lighting.

The ground AO image is not applied: the scene already casts a dynamic ground shadow, and the moving ground markings should remain independent of it. If an external texture fails to load, the viewer keeps that material's original GLB texture and displays a notice.
