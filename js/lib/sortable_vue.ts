import Sortable from 'sortablejs'
import { App } from 'vue'

export const vSortable = {
	config: {},
	install(app: App) {
		app.directive('sortable', {
			beforeMount(el, binding, vnode) {
				let options = binding.value;

				let sortable = new Sortable(el, options);

				if (binding.arg && !binding.arg.sortable) {
					binding.arg.sortable = {};
				}

				if (binding.arg && binding.arg.sortable[binding.arg]) {
					console.warn('[vue-sortable] cannot set already defined sortable id: \'' + binding.arg + '\'')
				} else if( binding.arg ) {
					binding.arg.sortable[binding.arg] = sortable
				}
			}
		})
	}
}
