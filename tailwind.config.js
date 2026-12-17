export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#060608',
        glass: 'rgba(18,18,24,0.72)',
        volt: '#D9FF3F',
        cryo: '#38BDF8',
        ash: '#A1A1AA'
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        metric: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
}
