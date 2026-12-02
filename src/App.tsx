import { useMemo } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { AlbumsProvider } from './data/AlbumsContext'
import { localStore } from './data/localStore'
import { SharesProvider } from './data/shares'
import { supabase } from './data/supabase'
import { createSupabaseStore } from './data/supabaseStore'
import Header from './components/Header'
import { RankDialogProvider } from './components/RankDialog'
import { RankingDialogsProvider } from './components/RankingDialogs'
import Login from './pages/Login'
import Search from './pages/Search'
import Ranking from './pages/Ranking'
import Shortlist from './pages/Shortlist'
import SharedRanking from './pages/SharedRanking'

export default function App() {
  return (
    <Routes>
      {/* Shared rankings are public: no login, no user data needed. */}
      <Route path="/shared/:id" element={<SharedRanking />} />
      <Route path="*" element={<MainApp />} />
    </Routes>
  )
}

function MainApp() {
  const { state } = useAuth()
  const userId = state.status === 'member' ? state.session.user.id : null

  // A new store per user so data reloads on login/logout.
  const store = useMemo(
    () => (userId && supabase ? createSupabaseStore(supabase) : localStore),
    [userId],
  )

  if (state.status === 'loading') {
    return <div className="grid min-h-dvh place-items-center text-muted">Loading…</div>
  }
  if (state.status === 'signedOut') return <Login />

  return (
    <AlbumsProvider key={userId ?? 'guest'} store={store}>
      <SharesProvider key={userId ?? 'guest'} client={userId ? supabase : null}>
        <RankingDialogsProvider>
          <RankDialogProvider>
            <Header />
            <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
              <Routes>
                <Route path="/" element={<Search />} />
                <Route path="/ranking" element={<Ranking />} />
                <Route path="/shortlist" element={<Shortlist />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </RankDialogProvider>
        </RankingDialogsProvider>
      </SharesProvider>
    </AlbumsProvider>
  )
}
