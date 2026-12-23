import type { ReactNode } from "react";
import { BASE_PATH, type World } from "@/lib/worlds";

const SITE = "https://urbangeoanalytics.com/";
const PAGE = `${SITE}algorithms-softwares/reliefjs/`;
const GITHUB = "https://github.com/perezjoan/reliefjs";

const Link = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} className="text-[#5ad2ff] underline-offset-4 hover:underline focus-visible:underline">{children}</a>
);

/** The first screen: one card for each demo world, then who made it and how it works. */
export function WorldPicker({ worlds }: { worlds: World[] }) {
  return (
    <div className="min-h-screen bg-[#070e1f] text-white">
      <header className="border-b border-white/10 py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap px-6 items-center justify-between gap-x-8 gap-y-3">
          <a href={SITE} className="flex items-center gap-3 font-semibold hover:text-[#5ad2ff]">
            <img src={`${BASE_PATH}/brand/urban-geo-analytics.webp`} alt="" width={44} height={44} />
            Urban Geo Analytics
          </a>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-base">
            <a href="#about" className="hover:text-[#5ad2ff]">About</a>
            <a href={SITE} className="hover:text-[#5ad2ff]">Website</a>
            <a href={GITHUB} className="hover:text-[#5ad2ff]">GitHub</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-16 pt-10">
        <h1 className="flex items-center gap-3 text-4xl font-semibold">
          <img src={`${BASE_PATH}/brand/reliefjs.svg`} alt="" width={48} height={48} />
          Relief.js demo
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-white/80">
          3D worlds you can walk in, from games to real cities. Choose one: it opens here, in your browser.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {worlds.map((world) => (
            // A full page load: the engine starts clean in every world.
            <a
              key={world.id}
              href={`${BASE_PATH}/?world=${encodeURIComponent(world.id)}`}
              className="group block overflow-hidden rounded-lg border border-white/15 bg-[#0c1730] outline-none transition-colors hover:border-[#5ad2ff] focus-visible:border-[#5ad2ff]"
            >
              <img src={world.image} alt={`${world.title}, in the Relief.js demo`} className="aspect-video w-full object-cover" />
              <div className="p-5">
                <h2 className="text-xl font-semibold group-hover:text-[#5ad2ff]">{world.title}</h2>
                <p className="mt-2 text-base leading-relaxed text-white/75">{world.description}</p>
              </div>
            </a>
          ))}
        </div>

        <section id="about" className="mt-16 scroll-mt-6 border-t border-white/10 pt-10 text-base leading-relaxed text-white/80">
          <h2 className="text-2xl font-semibold text-white">About</h2>
          <div className="mt-5 grid gap-x-12 gap-y-8 md:grid-cols-2">
            <div className="space-y-4">
              <p>
                <strong className="text-white">Relief.js</strong> is a free, open-source engine for 3D worlds in the
                browser, built on Three.js. It joins a game engine (physics, avatars, a visual editor) with real
                geography: coordinates, data layers, sun and shade.
              </p>
              <p>
                It is made by Joan Perez at <Link href={SITE}>Urban Geo Analytics</Link>, which works on spatial
                analysis and AI for cities. Read more on the <Link href={PAGE}>Relief.js page</Link>, or get
                the <Link href={GITHUB}>source code on GitHub</Link>.
              </p>
              <p>
                Want any other place on Earth? <Link href={`${SITE}opengeoworld/`}>OpenGeoWorld</Link> builds it for
                you from open data.
              </p>
            </div>
            <div className="space-y-4">
              <p>
                <strong className="text-white">On a computer:</strong> W A S D to walk, Shift to run, Space to jump, F for
                the drone, Q for moves, the mouse to look around.{" "}
                <strong className="text-white">On a phone:</strong> the joystick and the buttons on screen.
              </p>
              <p>
                <strong className="text-white">In Paris:</strong> open the map tools to move the sun, show the hours of
                direct sun, or colour the buildings by the year they were built.
              </p>
              <p className="text-sm text-white/65">
                MIT licence. Based on <Link href="https://github.com/oncyberio/awe">awe</Link>{" "}
                by <Link href="https://oncyber.io">oncyber</Link>; not affiliated with or endorsed by oncyber. Paris:
                © IGN (Licence Ouverte 2.0), © OpenStreetMap contributors (ODbL), population GHS-POP © European Union
                (CC BY 4.0).
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
