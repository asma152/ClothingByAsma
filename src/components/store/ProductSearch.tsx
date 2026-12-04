export function ProductSearch({ value, english }: { value: string; english: boolean }) {
  return (
    <form action="/boutique" method="get" role="search" className="flex w-full max-w-lg items-center border-b border-[#191919]/35 py-2">
      <label htmlFor="catalog-search" className="sr-only">{english ? "Search products" : "Rechercher un produit"}</label>
      <input id="catalog-search" name="q" defaultValue={value} placeholder={english ? "Search the collection" : "Chercher dans la collection"} className="min-w-0 flex-1 bg-transparent px-1 py-2 text-base outline-none placeholder:text-[#191919]/45" />
      <button type="submit" className="flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-[#23352E] hover:text-white" aria-label={english ? "Search" : "Rechercher"}><svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg></button>
    </form>
  );
}
