const K = (id: string) => 'ph:' + id;
export const keptPhotoUri = (id: string): string => localStorage.getItem(K(id)) ?? '';
export async function keepPhoto(id: string, uri: string): Promise<void> {
  const b = await (await fetch(uri)).blob();
  const d = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(b); });
  localStorage.setItem(K(id), d);
}
export function photoExists(uri: string): boolean { return !!uri; }
export function cleanPhotos(keep: string[]): void { Object.keys(localStorage).filter((k) => k.startsWith('ph:') && !keep.includes(k.slice(3))).forEach((k) => localStorage.removeItem(k)); }
