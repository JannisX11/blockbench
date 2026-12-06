export function sameMeshEdge(edge_a: MeshEdge, edge_b: MeshEdge): boolean {
	return edge_a.equals(edge_b) || (edge_a[0] == edge_b[1] && edge_a[1] == edge_b[0])
}
/**
 * Returns a key that is the same for both directions of an edge, for fast lookups in sets and maps
 */
export function getMeshEdgeKey(vkey_a: string, vkey_b: string): string {
	return vkey_a < vkey_b ? `${vkey_a}_${vkey_b}` : `${vkey_b}_${vkey_a}`;
}
const global = {
	sameMeshEdge
}
declare global {
	const sameMeshEdge: typeof global.sameMeshEdge
	interface BarItemRegistry {
		selection_mode: BarSelect
	}
}
Object.assign(window, global)