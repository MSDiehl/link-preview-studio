import './App.css'
import HomeScreen from './components/screens/HomeScreen'
import WorkspaceScreen from './components/screens/WorkspaceScreen'
import { usePreviewStudio } from './hooks/usePreviewStudio'

function App() {
  const {
    activeHistoryUrl,
    activePlatform,
    copiedTag,
    error,
    history,
    isLoading,
    isRefreshingPreview,
    pendingRequestUrl,
    preview,
    refreshAnnouncement,
    refreshState,
    screen,
    setActivePlatform,
    setTagFilter,
    showUtmBuilder,
    submitPreview,
    copyTag,
    navigateTo,
    resetUtm,
    selectHistoryItem,
    tagFilter,
    theme,
    toggleTheme,
    toggleUtmBuilder,
    updateUtm,
    updateUrlInput,
    urlInput,
    utm,
  } = usePreviewStudio()

  return (
    <div className="app-shell">
      <div aria-live="polite" className="sr-only">
        {refreshAnnouncement}
      </div>

      {screen === 'home' ? (
        <HomeScreen
          error={error}
          isLoading={isLoading}
          isRefreshingPreview={isRefreshingPreview}
          onOpenWorkspace={() => navigateTo('workspace')}
          onResetUtm={resetUtm}
          onSubmit={submitPreview}
          onThemeToggle={toggleTheme}
          onToggleUtmBuilder={toggleUtmBuilder}
          onUrlInputChange={updateUrlInput}
          onUtmChange={updateUtm}
          preview={preview}
          refreshState={refreshState}
          showUtmBuilder={showUtmBuilder}
          theme={theme}
          urlInput={urlInput}
          utm={utm}
        />
      ) : (
        <WorkspaceScreen
          activeHistoryUrl={activeHistoryUrl}
          activePlatform={activePlatform}
          copiedTag={copiedTag}
          history={history}
          isLoading={isLoading}
          isRefreshingPreview={isRefreshingPreview}
          onBackHome={() => navigateTo('home')}
          onCopyTag={copyTag}
          onHistorySelect={selectHistoryItem}
          onPlatformChange={setActivePlatform}
          onTagFilterChange={setTagFilter}
          onThemeToggle={toggleTheme}
          pendingRequestUrl={pendingRequestUrl}
          preview={preview}
          refreshState={refreshState}
          tagFilter={tagFilter}
          theme={theme}
        />
      )}
    </div>
  )
}

export default App
