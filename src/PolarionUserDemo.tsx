import { useEffect } from 'react'
import { StoreProvider } from './polarion-demo/store'
import { Shell } from './polarion-demo/Shell'
import './polarion-demo/polarion-demo.css'

/**
 * Polarion ALM 2612 – interactive customer demo (#siemens/polarion-demo).
 * Runs fully in the browser with fictitious "Drive Pilot" automotive sample data;
 * changes are kept in localStorage and can be reset from the user menu.
 */
export default function PolarionUserDemo({ onBack }: { onBack: () => void }) {
  useEffect(() => {
    const prev = document.title
    const t = window.setTimeout(() => { document.title = 'Polarion ALM 2612 · Interactive Demo | whatis.' }, 0)
    document.body.classList.add('pd-lock')
    return () => { window.clearTimeout(t); document.title = prev; document.body.classList.remove('pd-lock') }
  }, [])
  return <StoreProvider onExit={onBack}><Shell /></StoreProvider>
}
