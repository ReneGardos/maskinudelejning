/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  // Maskiner i databasen peger stadig på de gamle .png-navne. Filerne er nu små .webp-billeder.
  async rewrites() {
    return [
      { source: "/:name(category-compaction|category-jord|category-lift|category-transport).png", destination: "/:name.webp" },
      // Fællesbilledet viste en gravemaskine på maskiner uden eget foto. Vis en neutral flade, til der er lagt et rigtigt billede ind.
      { source: "/maskiner-hero.png", destination: "/billede-paa-vej.webp" },
    ]
  },
}

export default nextConfig
