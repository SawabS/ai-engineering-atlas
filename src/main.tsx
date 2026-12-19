import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/themes.css'
import './styles/tokens.css'
import './styles/components.css'
import { App } from './App'
import { loadAtlas, loadFavicons } from './data/load'
import { createAtlasService } from './services/atlas'
import { AtlasProvider } from './state/atlas'

const root = createRoot(document.getElementById('root')!)

loadAtlas()
  .then((data) => {
    root.render(
      <StrictMode>
        <AtlasProvider value={createAtlasService(data)}>
          <App />
        </AtlasProvider>
      </StrictMode>,
    )
    // favicons are a separate chunk; sources show monograms until it lands
    loadFavicons()
  })
  .catch((err) => {
    console.error(err)
    root.render(<p style={{ padding: 24, color: 'var(--text-primary)' }}>The atlas could not load its data. Reload the page to try again.</p>)
  })
