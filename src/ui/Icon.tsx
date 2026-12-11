// file: src/ui/Icon.tsx
// One sprite symbol from public/icons.svg.
export const Icon = ({ id }: { id: string }) => <svg width="20" height="20" aria-hidden="true"><use href={`${import.meta.env.BASE_URL}icons.svg#${id}`} /></svg>;
