import {LanguageSupport, LRLanguage, StreamLanguage} from "@codemirror/language"


export const molangLanguage = StreamLanguage.define({
	token(stream) {

		// Strings
		if (stream.match(/"(?:\\.|[^"\\])*"/) ||
			stream.match(/'(?:\\.|[^'\\])*'/)) {
			return "string";
		}

		// Keywords
		if (stream.match(/\b(?:return|loop|for_each|break|continue)\b/i)) {
			return "keyword";
		}

		// Booleans
		if (stream.match(/\b(?:true|false)\b/i)) {
			return "bool";
		}

		// Functions
		if (stream.match(/\bmath\b(?=\.)/i)) {
			return "namespace";
		}

		// Selectors
		if (stream.match(
			/\b(?:query|variable|temp|context|math|q|v|t|c)\.\w+\b/i
		)) {
			return "property";
		}

		if (stream.match(/\bthis\b/i)) {
			return "property";
		}

		// Numbers
		if (
			stream.match(/&h[a-f\d]+\b/i) ||
			stream.match(/\b\d+(?:\.\d+f?)?(?:[ed][+-]?\d+)?\b/i)
		) {
			return "number";
		}

		// Operators
		if (stream.match(/&&|\|\||[-+*/!<>]=?|[:?=]/)) {
			return "operator";
		}

		// Punctuation
		if (stream.match(/[.,;()[\]{}]/)) {
			return "punctuation";
		}

		stream.next();
		return null;
	}
});

export function molangSupport() {
	return new LanguageSupport(molangLanguage, [])
}