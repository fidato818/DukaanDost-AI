import React from 'react';
import { MotionConfig } from 'motion/react';
import { Provider } from 'react-redux';
import { AppShell } from './components/AppShell';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider } from './components/FirebaseProvider';
import { useTheme } from './hooks/useTheme';
import { store, useAppSelector } from './store';

const RootContent: React.FC = () => {
  useTheme();
  const { authReady, uid, emailVerified, activeShopId } = useAppSelector(
    (s) => s.auth
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#121316] flex items-center justify-center p-6 transition-colors duration-300">
        <div className="text-center space-y-3">
          <img
            src="/icon.svg"
            alt="DukaanDost AI"
            className="mx-auto h-10 w-10 rounded-xl"
          />
          <p className="text-sm font-medium text-[#777b86] dark:text-[#9aa0ab]">
            Starting DukaanDost AI...
          </p>
        </div>
      </div>
    );
  }

  return uid && emailVerified && activeShopId ? <AppShell /> : <AuthGate />;
};

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <Provider store={store}>
          <FirebaseProvider>
            <RootContent />
          </FirebaseProvider>
        </Provider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
