import { useEffect, useState } from 'react'
import { Editor } from './editor/Editor'
import { Landing } from './landing/Landing'

function currentRoute() {
  return window.location.pathname.replace(/\/+$/, '') || '/'
}

export default function App() {
  const [route, setRoute] = useState(currentRoute)

  useEffect(() => {
    const handlePop = () => setRoute(currentRoute())
    window.addEventListener('popstate', handlePop)
    return () => window.removeEventListener('popstate', handlePop)
  }, [])

  useEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [route])

  if (route === '/app') return <Editor />
  return <Landing />
}
