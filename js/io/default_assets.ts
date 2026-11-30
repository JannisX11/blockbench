import MinecraftAssetLoader, { type MinecraftAssetsOptions, VersionType } from 'minecraft-asset-loader';
import { app, electron, currentwindow, fs, PathModule } from '../native_apis';

type Edition = 'java' | 'bedrock';
type DefaultAssetFile = {path: string} | {data: Uint8Array, extension: string};

interface EditionData {
	source: string
	version: string
	path: string
	clear_cache: string
	eula: string
	loader?: MinecraftAssets
	versions?: string[]
	setup_dialog?: Promise<void>
	cache_size?: number
	has_cached_assets?: boolean
	cache_loading?: boolean
}
const EDITIONS: Record<Edition, EditionData> = {
	java: {
		source: 'default_pack',
		version: 'default_pack_version',
		path: 'default_path',
		clear_cache: 'clear_default_pack_cache',
		eula: 'default_assets'
	},
	bedrock: {
		source: 'default_bedrock_pack',
		version: 'default_bedrock_pack_version',
		path: 'default_bedrock_path',
		clear_cache: 'clear_default_bedrock_pack_cache',
		eula: 'default_bedrock_assets'
	}
};
const JAVA_CACHE_SIZE = 200_000_000;
const BEDROCK_CACHE_SIZE = 400_000_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4E, 0x47];
const VERSION_KEYWORDS: Record<string, string> = {
	latest: 'release',
	latest_snapshot: 'newest'
};

class MinecraftAssets extends MinecraftAssetLoader {
	constructor(options: MinecraftAssetsOptions = {}) {
		super({
			cacheDir: isApp ? PathModule.join(app.getPath('userData'), 'minecraft_assets', options.type ?? 'java') : undefined,
			cacheSize: options.type == 'bedrock' ? BEDROCK_CACHE_SIZE : JAVA_CACHE_SIZE,
			minecraftDir: (isApp && settings.minecraft_java_directory.value as string) || undefined,
			...options
		});
	}
}

function editionSetting(edition: Edition, key: 'source' | 'version' | 'path'): Setting {
	return settings[EDITIONS[edition][key]];
}

function getSource(edition: Edition): string {
	return editionSetting(edition, 'source').value as string;
}

function getLoader(edition: Edition): MinecraftAssets {
	let data = EDITIONS[edition];
	if (!data.loader) {
		let version = editionSetting(edition, 'version').value as string;
		data.loader = new MinecraftAssets({
			type: edition,
			version: VERSION_KEYWORDS[version] ?? version,
			onManifestUpdate: () => loadVersions(edition)
		});
	}
	return data.loader;
}

async function loadVersions(edition: Edition) {
	try {
		let entries = await getLoader(edition).manifest.versions(VersionType.RELEASE);
		EDITIONS[edition].versions = entries.filter(entry => !entry.legacyLayout).map(entry => entry.id);
		Settings.dialog?.content_vue?.$forceUpdate();
	} catch (err) {
		console.error(err);
	}
}

function versionOptions(edition: Edition): Record<string, string> {
	let options: Record<string, string> = {
		latest: 'settings.default_pack_version.latest',
		latest_snapshot: edition == 'java' ? 'settings.default_pack_version.latest_snapshot' : 'settings.default_bedrock_pack_version.latest_preview'
	};
	let current = editionSetting(edition, 'version').value as string;
	if (!VERSION_KEYWORDS[current]) options[current] = current;
	let versions = EDITIONS[edition].versions;
	if (versions) {
		for (let id of versions) options[id] = id;
	} else {
		loadVersions(edition);
	}
	return options;
}

function sourceOptions(): Record<string, string> {
	let options: Record<string, string> = {
		off: 'generic.off',
		game: 'settings.default_pack.game'
	};
	if (isApp) options.custom = 'settings.default_pack.custom';
	return options;
}

function reset() {
	delete EDITIONS.java.loader;
	delete EDITIONS.bedrock.loader;
}

function formatCacheSize(size: number): string {
	return (size / 1_000_000).toFixed(1) + ' MB';
}

async function updateCacheInfo(edition: Edition) {
	let data = EDITIONS[edition];
	if (data.cache_loading) return;
	data.cache_loading = true;
	let files = await getLoader(edition).listCache() ?? [];
	data.cache_loading = false;

	let size = 0;
	for (let file of files) size += file.size;
	let has_cached_assets = files.some(file => file.key.startsWith('blobs/'));
	if (size === data.cache_size && has_cached_assets === data.has_cached_assets) return;
	data.cache_size = size;
	data.has_cached_assets = has_cached_assets;
	Settings.dialog?.content_vue?.$forceUpdate();
}

function hasCachedAssets(edition: Edition): boolean {
	updateCacheInfo(edition);
	return !!EDITIONS[edition].has_cached_assets;
}

function cacheDescription(edition: Edition): string {
	updateCacheInfo(edition);
	let data = EDITIONS[edition];
	return tl(`settings.${data.clear_cache}.desc`, [data.cache_size === undefined ? '...' : formatCacheSize(data.cache_size)]);
}

async function clearCache(edition: Edition) {
	let data = EDITIONS[edition];
	let loader = getLoader(edition);
	let size = (await loader.cacheStats())?.size ?? 0;
	await loader.clearCache();
	reset();
	data.cache_size = 0;
	data.has_cached_assets = false;
	Settings.dialog?.content_vue?.$forceUpdate();
	Blockbench.showQuickMessage(tl('message.default_assets_cache_cleared', [formatCacheSize(size)]), 2400);
}

function openSetupDialog(edition: Edition): Promise<void> {
	return new Promise(resolve => {
		let eula_link = `<a class="open-in-browser" href="https://www.minecraft.net/en-us/eula">${tl('dialog.default_assets.eula_name')}</a>`;
		let is_bedrock = edition == 'bedrock';
		let dialog = new Dialog({
			id: 'default_assets_setup',
			title: 'dialog.default_assets.title',
			width: 540,
			component: {
				data() {return {
					source: 'game',
					version: editionSetting(edition, 'version').value,
					version_options: versionOptions(edition),
					eula: false,
					folder: '',
					has_folder_source: isApp
				}},
				methods: {
					pickFolder() {
						let path = Blockbench.pickDirectory({
							title: tl(is_bedrock ? 'message.default_bedrock_pack.select' : 'message.default_textures.select'),
							resource_id: EDITIONS[edition].path,
							startpath: this.folder
						});
						if (path) this.folder = path;
					}
				},
				template: `
					<div>
						<p>${tl('dialog.default_assets.message')}</p>
						<ul class="default_assets_sources">
							<li :class="{selected: source == 'game'}" @click="source = 'game'">
								<i class="material-icons icon">sports_esports</i>
								<div class="default_assets_source_name">
									<span>${tl('settings.default_pack.game')}</span>
									<label>${tl(is_bedrock ? 'dialog.default_assets.game_bedrock' : (isApp ? 'dialog.default_assets.game' : 'dialog.default_assets.game_web'))}</label>
								</div>
								<i v-if="has_folder_source" :class="source == 'game' ? 'far fa-dot-circle' : 'far fa-circle'"></i>
								<div class="default_assets_source_options" v-if="source == 'game'" @click.stop>
									<div class="default_assets_option">
										<label>${tl('dialog.default_assets.version')}</label>
										<select-input v-model="version" :options="version_options" />
									</div>
									<label class="default_assets_eula">
										<input type="checkbox" v-model="eula">
										<span>${tl('dialog.default_assets.eula', [eula_link])}</span>
									</label>
								</div>
							</li>
							<li v-if="has_folder_source" :class="{selected: source == 'custom'}" @click="source = 'custom'">
								<i class="material-icons icon">folder</i>
								<div class="default_assets_source_name">
									<span>${tl('settings.default_pack.custom')}</span>
									<label>${tl(is_bedrock ? 'dialog.default_assets.custom_bedrock' : 'dialog.default_assets.custom')}</label>
								</div>
								<i :class="source == 'custom' ? 'far fa-dot-circle' : 'far fa-circle'"></i>
								<div class="default_assets_source_options" v-if="source == 'custom'" @click.stop>
									<div class="default_assets_option">
										<label>${tl('dialog.default_assets.folder')}</label>
										<div class="default_assets_folder" :class="{empty: !folder}" @click="pickFolder()">
											<span>{{ folder || '${tl('dialog.default_assets.select_folder')}' }}</span>
											<i class="material-icons">folder_open</i>
										</div>
									</div>
								</div>
							</li>
						</ul>
					</div>
				`
			},
			buttons: ['dialog.confirm', 'dialog.default_assets.disable'],
			onConfirm() {
				let {source, version, eula, folder} = dialog.content_vue.$data;
				if (source == 'custom') {
					if (!folder) {
						Blockbench.showQuickMessage('dialog.default_assets.folder_required', 2400);
						return false;
					}
					editionSetting(edition, 'path').set(folder);
					editionSetting(edition, 'source').set('custom');
				} else {
					if (!eula) {
						Blockbench.showQuickMessage('dialog.default_assets.eula_required', 2400);
						return false;
					}
					MinecraftEULA.accept(EDITIONS[edition].eula);
					editionSetting(edition, 'version').set(version);
					editionSetting(edition, 'source').set('game');
					reset();
				}
				resolve();
			},
			onCancel() {
				editionSetting(edition, 'source').set('off');
				resolve();
			}
		}).show();
	});
}

async function runSetup(edition: Edition) {
	await loadVersions(edition);
	await openSetupDialog(edition);
	delete EDITIONS[edition].setup_dialog;
}

async function prepare(edition: Edition, vanilla: boolean): Promise<'game' | 'custom' | null> {
	if (edition == 'bedrock' && !isApp) return null;
	let data = EDITIONS[edition];
	let source = getSource(edition);
	if (source == 'game') {
		if (!vanilla) return null;
		if (!MinecraftEULA.isAccepted(data.eula)) {
			if (!data.setup_dialog) data.setup_dialog = runSetup(edition);
			await data.setup_dialog;
			source = getSource(edition);
		}
	}
	if (source == 'custom') return isApp && editionSetting(edition, 'path').value ? 'custom' : null;
	if (source == 'game') return MinecraftEULA.isAccepted(data.eula) ? 'game' : null;
	return null;
}

function isVanillaNamespace(namespace?: string): boolean {
	return !namespace || namespace == 'minecraft';
}

function findCustomFile(edition: Edition, parts: string[], extensions: string[]): string | null {
	let base = PathModule.join(editionSetting(edition, 'path').value as string, ...parts);
	for (let extension of extensions) {
		if (fs.existsSync(base + extension)) return base + extension;
	}
	return null;
}

async function getTexture(edition: Edition, path: string, namespace?: string): Promise<DefaultAssetFile | null> {
	let source = await prepare(edition, isVanillaNamespace(namespace));
	if (!source) return null;
	let parts = path.split('/');
	if (source == 'custom') {
		let file = edition == 'java'
			? findCustomFile('java', ['assets', namespace || 'minecraft', 'textures', ...parts], [''])
			: findCustomFile('bedrock', ['textures', ...parts], ['.png', '.tga']);
		return file ? {path: file} : null;
	}
	try {
		let data = edition == 'java'
			? await getLoader('java').read(`assets/minecraft/textures/${path}`)
			: await getLoader('bedrock').getTexture(path);
		if (!data) return null;
		let is_png = PNG_SIGNATURE.every((byte, i) => data[i] == byte);
		return {data, extension: is_png ? 'png' : pathToExtension(path) || 'tga'};
	} catch (err) {
		console.error(err);
		return null;
	}
}

async function getModel(id: string): Promise<any | null> {
	let namespace = id.includes(':') ? id.split(':')[0] : 'minecraft';
	let model_path = id.replace(/^\w+:/, '');
	let source = await prepare('java', isVanillaNamespace(namespace));
	if (!source) return null;
	if (source == 'custom') {
		let file = findCustomFile('java', ['assets', namespace, 'models', ...model_path.split('/')], ['.json']);
		return file ? autoParseJSON(fs.readFileSync(file, 'utf8'), {file_path: file}) : null;
	}
	try {
		return await getLoader('java').getModel(model_path);
	} catch (err) {
		console.error(err);
		return null;
	}
}

function toDataURL(data: Uint8Array): string {
	let binary = '';
	for (let i = 0; i < data.length; i += 0x8000) {
		binary += String.fromCharCode.apply(null, data.subarray(i, i + 0x8000));
	}
	return 'data:image/png;base64,' + btoa(binary);
}

function migrateTexturesPath() {
	if (!isApp || Settings.stored.default_pack || !settings.default_path.value) return;
	let textures_path = settings.default_path.value as string;
	let java_root = PathModule.resolve(textures_path, '..', '..', '..');
	let bedrock_root = PathModule.resolve(textures_path, '..');
	if (fs.existsSync(PathModule.join(java_root, 'pack.mcmeta'))) {
		settings.default_path.set(java_root);
		settings.default_pack.set('custom');
		return;
	}
	settings.default_path.set(false);
	if (fs.existsSync(PathModule.join(bedrock_root, 'manifest.json'))) {
		settings.default_bedrock_path.set(bedrock_root);
		settings.default_bedrock_pack.set('custom');
	}
}

function openFolderSettingDialog(setting: Setting, title: string, detail: string, clear_label: string, cleared_value: string | false) {
	let current = setting.value as string;
	if (current) {
		detail += '\n\n' + tl('message.default_textures.current') + ': ' + current;
	}
	let buttons = current
		? [tl('dialog.continue'), tl(clear_label), tl('dialog.cancel')]
		: [tl('dialog.continue'), tl('dialog.cancel')];
	let answer = electron.dialog.showMessageBoxSync(currentwindow, {
		type: 'info',
		buttons,
		noLink: true,
		title,
		message: title,
		detail
	});
	if (answer === buttons.length-1) return;
	if (answer === 0) {
		let path = Blockbench.pickDirectory({
			title,
			resource_id: setting.id,
			startpath: current || undefined
		});
		if (!path) return;
		setting.set(path);
	} else {
		setting.set(cleared_value);
	}
	reset();
}

function openMinecraftJavaDirectoryDialog() {
	openFolderSettingDialog(settings.minecraft_java_directory, tl('settings.minecraft_java_directory'), tl('settings.minecraft_java_directory.desc'), 'generic.reset', '');
}

function openBedrockPackPathDialog() {
	openFolderSettingDialog(settings.default_bedrock_path, tl('message.default_bedrock_pack.title'), tl('message.default_bedrock_pack.detail'), 'generic.remove', false);
}

function onSourceChange(edition: Edition) {
	return async (source: string) => {
		reset();
		let eula_key = EDITIONS[edition].eula;
		if (source != 'game' || MinecraftEULA.isAccepted(eula_key)) return;
		if (!await MinecraftEULA.promptUser(eula_key)) {
			editionSetting(edition, 'source').set('off');
		}
	}
}

export const DefaultAssets = {
	getTexture,
	getModel,
	getLoader,
	getSource,
	toDataURL,
	versionOptions,
	sourceOptions,
	reset,
	clearCache,
	cacheDescription,
	hasCachedAssets,
	onSourceChange,
	migrateTexturesPath,
	openMinecraftJavaDirectoryDialog,
	openBedrockPackPathDialog,
}

const global = {
	DefaultAssets,
	MinecraftAssets,
};
declare global {
	const DefaultAssets: typeof global.DefaultAssets
	const MinecraftAssets: typeof global.MinecraftAssets
}
Object.assign(window, global);
