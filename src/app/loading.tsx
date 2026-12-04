export default function Loading() {
  return (
    <main
      className="grid min-h-[60vh] place-items-center bg-[#F5F2ED] px-5"
      aria-busy="true"
      aria-label="Chargement"
    >
      <div className="flex items-center gap-3 text-sm font-medium uppercase tracking-[0.16em] text-[#23352E]">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#A34030]" />
        Clothing by Asma
      </div>
    </main>
  );
}