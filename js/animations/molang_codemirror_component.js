import { nextTick, defineComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { autocompletion } from "@codemirror/autocomplete";
import { completionKeymap } from "@codemirror/autocomplete";
import { defaultKeymap } from "@codemirror/commands";
import { keymap } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";


export const MolangCodeMirror = defineComponent({
	props: {
		modelValue: { type: String, default: '' },
		language: String,
		autocomplete: Function,
		ignoreTabKey: Boolean,
		lineNumbers: Boolean,
	},
	emits: ['update:modelValue', 'change', 'focus', 'blur', 'contextmenu'],
	setup(props, { emit }) {
		const host = ref(null);
		let view;

		function completionSource(context) {
			if (!props.autocomplete) return null;

			let options = props.autocomplete(context.state.doc.toString(), context.pos) .map(item => {
				if (typeof item === 'string') return {label: item};
				if (!item || typeof item !== 'object') return null;

				const label = item.label ?? item.text ?? item.value ?? item.name;
				if (label == null) return null;

				return {
					label: item.label ?? item.text,
					detail: item.detail,
					// info: item.info ?? item.description,
					// type: item.type,
					apply: item.text,
				};
			})
			.filter(Boolean);

			return options.length ? {from: context.pos, options} : null;
		}

		function onFocus(event) {
			emit('focus', event);
		}
		function onBlur(event) {
			emit('blur', event);
		}
		function onContextMenu(event) {
			emit('contextmenu', event);
		}

		onMounted(() => {
			const extensions = [
				autocompletion({override: [completionSource], activateOnTyping: true}),
				keymap.of([...completionKeymap, ...defaultKeymap]),
				EditorView.theme({
					'&': {height: '1.6em'},
					'.cm-scroller': {overflow: 'auto'},
					'.cm-content': {whiteSpace: 'pre', minWidth: 'max-content'},
					'.cm-line': {padding: '0'},
				}),
				EditorView.updateListener.of(update => {
					if (update.docChanged) {
						const value = update.state.doc.toString();
						emit('update:modelValue', value);
						emit('change', value);
					}
				}),
			];

			view = new EditorView({
				state: EditorState.create({
					doc: props.modelValue,
					extensions,
				}),
				parent: host.value,
			});

			host.value.addEventListener('focusin', onFocus);
			host.value.addEventListener('focusout', onBlur);
			host.value.addEventListener('contextmenu', onContextMenu);
		});

		watch(() => props.modelValue, value => {
			if (!view || view.state.doc.toString() === value) return;
			view.dispatch({
				changes: {from: 0, to: view.state.doc.length, insert: value || ''},
			});
		});

		onBeforeUnmount(() => {
			host.value?.removeEventListener('focusin', onFocus);
			host.value?.removeEventListener('focusout', onBlur);
			host.value?.removeEventListener('contextmenu', onContextMenu);
			view?.destroy();
		});

		return {host};
	},
	template: '<div ref="host" class="molang_input"></div>',
});