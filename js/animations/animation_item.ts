
export class AnimationItem {
	uuid: string = guid();
	name: string = '';
	path: string = '';
	constructor() {}
	rename(): any {}
	remove(undo: any, remove_from_file?: boolean): any {}
	getUndoCopy?(options?: any, save?: any): any
	getShortName(): string {
		if (typeof Project.BedrockEntityManager?.client_entity?.description?.animations == 'object') {
			let {animations} = Project.BedrockEntityManager.client_entity.description;
			for (let key in animations) {
				if (animations[key] == this.name) return key;
			}
		}
		return this.name.split(/\./).last();
	}
	static get all(): AnimationItem[] {
		return [...BBAnimation.all, ...AnimationController.all];
	}
	static set all(arr) {
		console.warn('AnimationItem.all is read-only')
	}
	static get selected() {
		return BBAnimation.selected || AnimationController.selected;
	}
	static set selected(item: AnimationItem) {
		if (item instanceof BBAnimation) {
			BBAnimation.selected = item;
			AnimationController.selected = null;
		} else if (item instanceof AnimationController) {
			BBAnimation.selected = null;
			AnimationController.selected = item;
		}
	}
}