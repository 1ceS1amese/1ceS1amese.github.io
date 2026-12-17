import SiteLayout from './components/SiteLayout'
import Terminal from './components/Terminal'
import './styles/tokens.css'
import './styles/global.css'

export default function App() {
  return (
    <SiteLayout>
      <Terminal />
    </SiteLayout>
  )
}
