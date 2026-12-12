/// <reference types="./blockbench"/>



interface MolangAutoCompletionItem {
	text: string
	label: string | undefined
	overlap: number
}

declare namespace Animator {
	const open: boolean
	const MolangParser: Molang
	const possible_channels: unknown[]
	const motion_trail: THREE.Object3D
	const motion_trail_lock: boolean
	const particle_effects: any
	const animations: BBAnimation[]
	const selected: BBAnimation | undefined
	const _last_values: Record<string, ArrayVector3>
	function join(): void
	function leave(): void
	function showDefaultPose(no_matrix_update?: boolean): void
	function resetParticles(): void
	function showMotionTrail(target?: Group, fast: boolean = false): void
	/**
	 * Updates the preview based on the current time
	 */
	function preview(in_loop?: boolean): void
	function loadParticleEmitter(path: string, content: string): void
	/**
	 * Import a Bedrock animation file
	 * @param file File any
	 * @param animation_filter List of names of animations to import
	 * @deprecated AnimationCodec should be used instead
	 */
	function loadFile(file: any, animation_filter?: string[]): void
	/**
	 * @deprecated AnimationCodec should be used instead
	 */
	function exportAnimationFile(path: string, save_as?: boolean): void
	/**
	 * @deprecated AnimationCodec should be used instead
	 */
	function exportAnimationControllerFile(path: string, save_as?: boolean): void
	function resetLastValues(): void
	function autocompleteMolang(
		text: string,
		position: number,
		type: string
	): MolangAutoCompletionItem[]
}

interface AddChannelOptions {
	name?: string
	transform?: boolean
	mutable?: boolean
	max_data_points?: number
	condition?: ConditionResolvable<GeneralAnimator>
	displayFrame?: (animator: GeneralAnimator, multiplier: number) => void
}
interface Channel {
	name: string
	transform: boolean
	mutable: boolean
	max_data_points: number
	condition?: ConditionResolvable<GeneralAnimator>
}
declare class GeneralAnimator {
	constructor(uuid: string | null, animation: BBAnimation, name?: string)
	uuid: string
	keyframes: BBKeyframe[]
	animation: BBAnimation
	expanded: boolean
	selected: boolean
	select(): this
	addToTimeline(end_of_list: boolean = false): this
	addKeyframe(data: KeyframeOptions, uuid?: string): BBKeyframe
	createKeyframe(...args: any[]): BBKeyframe
	getOrMakeKeyframe(): { before: BBKeyframe; result: BBKeyframe }
	toggleMuted(channel: string): this
	scrollTo(): this

	static addChannel(channel: string, options: AddChannelOptions): void
	channels: {
		[channel: string]: Channel
	}
	muted: {
		[channel: string]: boolean | undefined
	};
	[channel: string]: any
}

declare class BoneAnimator extends GeneralAnimator {
	name: string
	uuid: string
	rotations: BBKeyframe[]
	position: BBKeyframe[]
	scale: BBKeyframe[]
	select(select_group: boolean = false): this
	getGroup(): Group
	fillValues(): void
	pushKeyframe(): void
	doRender(): boolean
	displayRotation(arr?: ArrayVector3 | ArrayVector4, multiplier?: number): void
	displayPosition(arr?: ArrayVector3, multiplier?: number): this
	displayScale(arr?: ArrayVector3, multiplier?: number): void
	interpolate(channel: string, allow_expression?: boolean, axis?: string): ArrayVector3 | false
	displayFrame(multiplier?: number): void
}
declare class NullObjectAnimator extends GeneralAnimator {
	name: string
	uuid: string
	rotations: BBKeyframe[]
	position: BBKeyframe[]
	scale: BBKeyframe[]
	getElement(): NullObject
	doRender(): void
	displayIK(): void
	displayFrame(): void
	static sortByIKDependencies(null_objects: NullObject[])
}
declare class EffectAnimator extends GeneralAnimator {
	constructor(animation: BBAnimation)
	name: string
	uuid: string
	rotations: BBKeyframe[]
	position: BBKeyframe[]
	scale: BBKeyframe[]
	pushKeyframe(keyframe: BBKeyframe): this
	displayFrame(in_loop?: boolean): void
	startPreviousSounds(): void
}

declare const WinterskyScene: Wintersky.Scene
