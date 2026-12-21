import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/500.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import './index.css'
import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import { router } from './router'
import { initNative } from './native/init'
import { AuthProvider } from './ui/auth/AuthProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* reducedMotion="user": transform/layout animations are skipped when the OS asks for less motion */}
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </MotionConfig>
  </StrictMode>,
)

void initNative(router)
