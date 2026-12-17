import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class Boundary extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <p style={{ padding: 24 }}>Something broke. <button onClick={() => location.reload()}>Reload</button></p>
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Boundary><App /></Boundary>
  </React.StrictMode>
)
