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
      { source: "/:name(category-compaction|category-jord|category-lift|category-transport|maskiner-hero).png", destination: "/:name.webp" },
    ]
  },
}

export default nextConfig
