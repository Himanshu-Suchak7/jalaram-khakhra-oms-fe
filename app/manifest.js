export default function manifest() {
  return {
    name: 'Order Management System',
    short_name: 'OMS',
    description: 'Multi-Tenant Order Management System',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      {
        src: '/jalaram-bapa-image.png',
        sizes: 'any',
        type: 'image/png',
      },
      {
        src: '/jalaram-bapa-image.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/jalaram-bapa-image.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
