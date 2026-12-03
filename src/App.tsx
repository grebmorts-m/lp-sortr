import { useMemo, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { IMPORT_PENDING, useAuth } from './auth/AuthContext'
import { AlbumsProvider } from './data/AlbumsContext'
import { localStore } from './data/localStore'
import { SharesProvider } from './data/shares'
import { supabase } from './data/supabase'
import { createSupabaseStore } from './data/supabaseStore'
import Header from './components/Header'
import { ImportOffer, ImportScreen, guestSummary, importPending } from './components/GuestImport'
import { SkeletonRows } from './components/Skeleton'
import { ToastProvider, useToast } from './components/Toast'
import { RankDialogProvider } from './components/RankDialog'
import { RankingDialogsProvider } from './components/RankingDialogs'
import Login from './pages/Login'
import Search from './pages/Search'
import Ranking from './pages/Ranking'
import Shortlist from './pages/Shortlist'
import SharedRanking from './pages/SharedRanking'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        {/* Shared rankings are public: no login, no user data needed. */}
        <Route path="/shared/:id" element={<SharedRanking />} />
        <Route path="*" element={<MainApp />} />
      </Routes>
    </ToastProvider>
  )
}

function MainApp() {
  const { state } = useAuth()
  const toast = useToast()
  const userId = state.status === 'member' ? state.session.user.id : null
  /** Bumped after guest lists are imported, to reload the account's data. */
  const [version, setVersion] = useState(0)
  const [importDone, setImportDone] = useState(false)

  // A new store per user so data reloads on login/logout.
  const store = useMemo(
    () => (userId && supabase ? createSupabaseStore(supabase) : localStore),
    [userId],
  )

  if (state.status === 'loading') {
    return (
      <div className="mx-auto max-w-5xl px-4 pt-20">
        <SkeletonRows count={5} label="Loading LP Sortr" />
      </div>
    )
  }
  if (state.status === 'signedOut') return <Login />

  const imported = (moved: number) => {
    setVersion((v) => v + 1)
    if (moved) toast.show({ message: `Moved ${moved} album${moved === 1 ? '' : 's'} into your account.` })
  }

  // Nothing to move: forget the sign-up flag.
  if (userId && importPending() && !guestSummary().has) localStorage.removeItem(IMPORT_PENDING)
  // Just signed up with guest lists: move them in before the account's data loads.
  if (userId && !importDone && importPending() && guestSummary().has) {
    return (
      <ImportScreen
        onDone={(moved) => {
          setImportDone(true)
          imported(moved)
        }}
      />
    )
  }

  return (
    <AlbumsProvider key={`${userId ?? 'guest'}:${version}`} store={store}>
      <SharesProvider key={userId ?? 'guest'} client={userId ? supabase : null}>
        <RankingDialogsProvider>
          <RankDialogProvider>
            <Header />
            {userId && !importPending() && <ImportOffer key={version} onImported={imported} />}
            <main id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-16 pt-6 outline-none">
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
