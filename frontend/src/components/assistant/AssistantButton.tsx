import { useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useAssistant } from '@/hooks/useAssistant';
import { MidasAiIcon } from './AssistantStatus';

const HIDDEN_ROUTES = new Set([
  '/login',
  '/register',
  '/session-expired',
  '/unauthorized',
  '/assistant',
]);

export function AssistantButton() {
  const { user } = useAuth();
  const { isOpen, hideLauncher, openAssistant } = useAssistant();
  const { pathname } = useLocation();

  if (!user || isOpen || hideLauncher || HIDDEN_ROUTES.has(pathname)) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => openAssistant()}
      aria-label="Ask Finoryx AI"
      title="Ask Finoryx AI"
      className="fixed bottom-5 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#059669] sm:bottom-6 sm:right-6 sm:h-14 sm:w-14"
    >
      <MidasAiIcon className="h-12 w-12 sm:h-14 sm:w-14" />
    </button>
  );
}
