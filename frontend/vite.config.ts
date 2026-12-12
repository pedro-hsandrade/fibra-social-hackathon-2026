import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // O front reaproveita os mapeadores de linhas de supabase/functions/_shared (mesma regra da Edge Function).
  server: { fs: { allow: ['..'] } },
})
