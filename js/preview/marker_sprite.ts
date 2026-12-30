/**
 * Screen-space sizing for marker sprites (locator and null object icons).
 *
 * The sprites use `sizeAttenuation: false`. For such a sprite, three.js makes its
 * on-screen height (in normalized device coordinates) equal to
 * `scale * projectionMatrix[5]` for both perspective and orthographic cameras, so the
 * scale has to be derived from the projection of the camera that is drawing it.
 * @module
 */

const viewport_size = new THREE.Vector2();

/**
 * Returns the sprite scale that gives a marker icon the same on-screen size in any camera.
 * In a perspective camera with zoom 1 this equals the original `size_factor * fov / viewport_height`.
 * Orthographic cameras have no fov, so the perspective fov from the settings is used to pick the same pixel size.
 * @param camera Camera that draws the sprite
 * @param viewport_height Height of the viewport in CSS pixels
 * @param size_factor Factor of the perspective formula, e.g. 0.38 for null objects
 */
export function getMarkerSpriteScale(camera: THREE.Camera, viewport_height: number, size_factor: number): number {
	let projection_y = camera.projectionMatrix.elements[5];
	if (!viewport_height || !projection_y) return 0;

	let fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : (settings.fov.value as number);
	let pixel_size = size_factor * fov / (2 * Math.tan(Math.degToRad(fov) / 2));
	return 2 * pixel_size / (projection_y * viewport_height);
}

/**
 * Keeps a marker sprite at a constant on-screen size for whichever camera renders it,
 * including orthographic views, zoom changes and multiple previews.
 * @param sprite Sprite created with `sizeAttenuation: false`
 * @param size_factor Factor of the perspective formula, e.g. 0.38 for null objects
 */
export function keepMarkerSpriteScreenSize(sprite: THREE.Sprite, size_factor: number): void {
	sprite.onBeforeRender = (renderer, scene, camera) => {
		renderer.getSize(viewport_size);
		let size = getMarkerSpriteScale(camera, viewport_size.y, size_factor);
		if (!size || sprite.scale.x === size) return;
		sprite.scale.set(size, size, size);
		// three.js builds modelViewMatrix from matrixWorld right after this callback
		sprite.updateMatrixWorld(true);
	};
}
