
import { data } from 'jquery';
import { definePanels } from '../interface/panels';
import './shot'



BARS.defineActions(function() {
	
	new Mode('render', {
		show_label: false,
		icon: 'photo_camera',
		category: 'navigate',
		condition: () => !Format.image_editor,
		onSelect: () => {
		},
		onUnselect: () => {
		}
	});
	Interface.data.modes.render ??= {
		right_bar_width: Math.min(800, Math.round(document.body.clientWidth * 0.4))
	};
	console.log('Interface.data.modes.render.right_bar_width ')
	console.log(Interface.data.modes.render.right_bar_width )
})


definePanels(function() {
	new Panel('render_preview', {
		icon: 'preview',
		condition: {modes: ['render']},
		default_position: {
			slot: 'right_bar',
			sidebar_index: 0,
			float_position: [0, 0],
			float_size: [300, 300],
			height: 300,
		},
		component: {
			data() {
				return {

				}
			},
			template: `
				<div id="render_preview_viewport" class="checkerboard"></div>
			`
		}
	})
})