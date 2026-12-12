import { definePanels } from '../interface/panels';
import { Property } from './../util/property'


export interface RenderShotData {
	name: string
}
export class RenderShot {
	uuid: string
	name: string
	static properties: Record<string, Property<any>>

	constructor(data?: Partial<RenderShotData>) {
		this.uuid = guid();

		for (let key in RenderShot.properties) {
			RenderShot.properties[key].reset(this);
		}
		if (data) this.extend(data);
	}
	add() {
		Project.render_shots.safePush(this);
		return this;
	}
	extend(data: Partial<RenderShotData>) {
		for (let key in RenderShot.properties) {
			RenderShot.properties[key].merge(this, data)
		}
	}
	serialize(): RenderShotData {
		let data: any = {
			name: this.name
		}
		for (let key in RenderShot.properties) {
			RenderShot.properties[key].copy(this, data);
		}
		return data;
	}
	select() {

	}
	showContextMenu(event: PointerEvent) {
		this.select();
		this.menu.open(event, this);
		return this;
	}
	menu = new Menu([

	])

	static get all() {
		return Project.render_shots;
	}
	static get selected(): RenderShot | null {
		return Project.selected_render_shot;
	}
	static set selected(shot: RenderShot | null) {
		Project.selected_render_shot = shot;
	}
}

new Property(RenderShot, 'string', 'name', {default: 'New shot'});
new Property(RenderShot, 'enum', 'type', {
	default: 'image',
	values: ['image', 'video', 'spritesheet'],
	inputs: {
		element_panel: {
			input: {label: 'render_shot.type', type: 'inline_select', options: {
				image: 'render_shot.type.image',
				video: 'render_shot.type.video',
				spritesheet: 'render_shot.type.spritesheet',
			}},
			onChange() {}
		}
	}
});
new Property(RenderShot, 'vector2', 'resolution', {
	default: [1024, 1024],
	inputs: {
		element_panel: {
			input: {label: 'render_shot.resolution', type: 'vector', dimensions: 2, min: 2, max: 4096},
			onChange() {}
		}
	}
});
new Property(RenderShot, 'number', 'length', {
	default: 5,
	inputs: {
		element_panel: {
			input: {label: 'render_shot.length', type: 'number'},
			onChange() {}
		}
	}
});

BARS.defineActions(() => {
	new Action('create_render_shot', {
		icon: 'add',
		category: 'render',
		condition: () => Modes.render,
		click() {
			Undo.initEdit({});
			new RenderShot({}).add();
			Undo.finishEdit('Add render shot');
		}
	})
});

definePanels(function() {
	/*function eventTargetToLayer(target: Element): [RenderShot, Element] | [] {
		let target_node = target;
		let i = 0;
		while (target_node && target_node.classList && !target_node.classList.contains('texture_render_shot')) {
			if (i < 3 && target_node) {
				target_node = target_node.parentNode as Element;
				i++;
			} else {
				return [];
			}
		}
		return [texture.render_shots.find(render_shot => render_shot.uuid == target_node.getAttribute('render_shot_id')), target_node];
	}*/
	type ShotsPanelVue = {
		render_shots: RenderShot[]
	};

	new Panel('render_shots', {
		icon: 'camera',
		growable: true,
		resizable: true,
		condition: () => Modes.render,
		default_position: {
			slot: 'left_bar',
			sidebar_index: 0,
			float_position: [0, 0],
			float_size: [300, 300],
			height: 300,
		},
		toolbars: [
			new Toolbar('render_shots', {
				children: [
					'create_render_shot'
				]
			})
		],
		component: {
			name: 'panel-render-shots',
			data() { return {
				render_shots: [],
			}},
			methods: {
				openMenu(this: ShotsPanelVue, event) {
					Panels.render_shots.menu.show(event)
				},
				/*dragShot(this: ShotsPanelVue, e1) {
					if (getFocusedTextInput()) return;
					if (e1.button == 1 || e1.button == 2) return;
					convertTouchEvent(e1);

					let texture = Texture.selected;
					if (!texture) return;
					let [render_shot] = eventTargetToLayer(e1.target, texture);
					if (!render_shot) return;

					let active = false;
					let helper: HTMLDivElement;
					let timeout;
					let drop_target: RenderShot;
					let drop_target_node: Element;
					let target_is_list = false;
					let order;
					let last_event = e1;

					function getOrder(loc: number, obj: RenderShot, height: number = 40) {
						if (!obj) return;
						if (loc < height*0.3) return -1;
						if (loc > height*0.7) return 1;
						return 0;
					}

					function move(e2) {
						convertTouchEvent(e2);
						let offset = [
							e2.clientX - e1.clientX,
							e2.clientY - e1.clientY,
						]
						if (!active) {
							let distance = Math.sqrt(Math.pow(offset[0], 2) + Math.pow(offset[1], 2))
							if (Blockbench.isTouch) {
								if (distance > 20 && timeout) {
									clearTimeout(timeout);
									timeout = null;
								} else {
									document.getElementById('render_shots_list').scrollTop += last_event.clientY - e2.clientY;
								}
							} else if (distance > 6) {
								active = true;
							}
						} else {
							if (e2) e2.preventDefault();
							
							if (Menu.open) Menu.open.hide();

							if (!helper) {
								helper = document.createElement('div');
								helper.id = 'animation_drag_helper';
								let icon = document.createElement('i');		icon.className = 'material-icons'; icon.innerText = 'image'; helper.append(icon);
								let span = document.createElement('span');	span.innerText = render_shot.name;	helper.append(span);
								document.body.append(helper);
							}
							helper.style.left = `${e2.clientX}px`;
							helper.style.top = `${e2.clientY}px`;

							// drag
							$('.drag_hover').removeClass('drag_hover');
							$('.texture_render_shot[order]').attr('order', null);
							target_is_list = false;

							let target = document.elementFromPoint(e2.clientX, e2.clientY);
							[drop_target, drop_target_node] = eventTargetToLayer(target, texture);
							if (drop_target) {
								let location = e2.clientY - $(drop_target_node).offset().top;
								order = getOrder(location, drop_target, drop_target_node.clientHeight);
							} else if (target?.id == 'render_shots_list') {
								drop_target = texture.render_shots[0];
								drop_target_node = document.querySelector(`.texture_render_shot[render_shot_id="${drop_target.uuid}"]`);
								order = 1;
								target_is_list = true;
							}
							if (drop_target_node) {
								drop_target_node.setAttribute('order', order);
								drop_target_node.classList.add('drag_hover');
							}
						}
						last_event = e2;
					}
					function off(e2: MouseEvent) {
						if (helper) helper.remove();
						removeEventListeners(document, 'mousemove touchmove', move);
						removeEventListeners(document, 'mouseup touchend', off);
						$('.drag_hover').removeClass('drag_hover');
						$('.texture_render_shot[order]').attr('order', null);
						if (Blockbench.isTouch) clearTimeout(timeout);

						function render_shotIsChildOf(child_render_shot: RenderShot, parent_render_shot: RenderShot): boolean {
							let parent = child_render_shot.parent;
							let i = 0;
							while (parent) {
								if (parent == parent_render_shot || parent == child_render_shot) return true;
								parent = parent.parent;
								i++;
								if (i > 20) break;
							}
							return false;
						}

						if (active && !Menu.open) {
							convertTouchEvent(e2);
							let target_render_shot = drop_target;
							if (!target_render_shot || render_shotIsChildOf(target_render_shot, render_shot) ) return;
							if (target_render_shot == render_shot && !target_is_list) return;

							let index = texture.render_shots.indexOf(target_render_shot);

							if (index == -1) return;
							if (texture.render_shots.indexOf(render_shot) < index) index--;
							if (order == -1) index++;
							
							Undo.initEdit({textures: [texture]});

							texture.render_shots.remove(render_shot);
							texture.render_shots.splice(index, 0, render_shot);

							if (order == 0) {
								if (target_render_shot instanceof RenderShotGroup) {
									render_shot.parent_uuid = target_render_shot.uuid;
								} else {
									let group = new RenderShotGroup({name: 'Layer Group'}, texture);
									group.parent_uuid = target_render_shot.parent_uuid;
									texture.render_shots.splice(index, 0, group);
									render_shot.parent_uuid = group.uuid;
									target_render_shot.parent_uuid = group.uuid;
								}
							} else if (target_is_list) {
								render_shot.parent_uuid = '';
							} else {
								render_shot.parent_uuid = target_render_shot.parent_uuid;
							}

							texture.render_shots.replace(RenderShot.solveLayerOrder(texture.render_shots));
							texture.updateChangesAfterEdit();
							Undo.finishEdit('Reorder render_shots');
						}
					}

					if (Blockbench.isTouch) {
						timeout = setTimeout(() => {
							active = true;
							move(e1);
						}, 320)
					}

					addEventListeners(document, 'mousemove touchmove', move, {passive: false});
					addEventListeners(document, 'mouseup touchend', off, {passive: false});
				},*/
			},
			template: `
				<ul
					id="render_shots_list"
					class="list mobile_scrollbar"
					@contextmenu.stop.prevent="openMenu($event)"
					@mousedown="dragShot($event)"
					@touchstart="dragShot($event)"
				>
					<li
						v-for="render_shot in render_shots"
						:class="{ selected: render_shot.selected, in_limbo: render_shot.in_limbo }"
						:key="render_shot.uuid"
						:render_shot_id="render_shot.uuid"
						:render_shot_type="render_shot.type"
						class="texture_render_shot"
						@click.stop="render_shot.clickSelect($event)"
						@dblclick.stop="render_shot.propertiesDialog()"
						@contextmenu.prevent.stop="render_shot.showContextMenu($event)"
					>
						<dynamic-icon :icon="'camera'" />

						<i
							v-if="render_shot.type == 'render_shot_group'"
							@click.stop="render_shot.folded = !render_shot.folded" class="icon-open-state fa"
							@dblclick.stop
							:class='{"fa-angle-right": render_shot.folded, "fa-angle-down": !render_shot.folded}'
						></i>

						<label>
							{{ render_shot.name }}
						</label>

						<div v-if="'toggleVisibility' in render_shot" class="in_list_button" @click.stop="render_shot.toggleVisibility()" @dblclick.stop>
							<i v-if="render_shot.visible" class="material-icons icon">visibility</i>
							<i v-else class="material-icons icon toggle_disabled">visibility_off</i>
						</div>
					</li>
				</ul>
			`
		},
		menu: new Menu([
			'create_render_shot',
		])
	});

	
	new Panel('shot_properties', {
		icon: 'camera_roll',
		resizable: true,
		condition: () => Modes.render,
		default_position: {
			slot: 'left_bar',
			sidebar_index: 2,
			float_position: [0, 0],
			float_size: [300, 300],
			height: 400,
		},
		menu: new Menu([
		])
	})
});


const global = {
	RenderShot,
};
declare global {
	const RenderShot: typeof global.RenderShot
	type RenderShot = import('./shot').RenderShot
	interface BarItemRegistry {
		create_render_shot: Action
	}
}
Object.assign(window, global);