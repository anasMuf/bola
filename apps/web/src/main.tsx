import { RouterProvider } from '@tanstack/react-router'
import { createStore, Provider } from 'jotai'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createAppRouter } from './app/router'
import './styles.css'

const store = createStore()
const router = createAppRouter({ store })
const root = document.getElementById('root')
if (!root) throw new Error('#root tidak ditemukan')

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
)
