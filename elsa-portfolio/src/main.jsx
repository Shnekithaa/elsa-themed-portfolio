import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'           // override Vite default (kills 1126px #root)
import './styles/globals.css'  // our full styles — loads AFTER index.css

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)