import type { World } from "@/lib/worlds";

/** The first screen: one card for each demo world. */
export function WorldPicker({ worlds }: { worlds: World[] }) {
  return (
    <main className="min-h-screen overflow-y-auto bg-[#070e1f] px-6 py-10 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl flex-col justify-center">
        <h1 className="mb-8 text-3xl font-semibold">Choose a world</h1>
        <div className="grid gap-6 md:grid-cols-2">
          {worlds.map((world) => (
            // A full page load: the engine starts clean in every world.
            <a
              key={world.id}
              href={`/?world=${encodeURIComponent(world.id)}`}
              className="group block overflow-hidden rounded-lg border border-white/15 bg-[#0c1730] outline-none transition-colors hover:border-[#5ad2ff] focus-visible:border-[#5ad2ff]"
            >
              <img src={world.image} alt="" className="aspect-video w-full object-cover" />
              <div className="p-5">
                <h2 className="text-xl font-semibold group-hover:text-[#5ad2ff]">{world.title}</h2>
                <p className="mt-2 text-base leading-relaxed text-white/75">{world.description}</p>
              </div>
            </a>
          ))}
        </div>
      </div>
    </main>
  );
}
