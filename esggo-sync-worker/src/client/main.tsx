import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './ErrorBoundary';
import { SyncWorkbench } from './SyncWorkbench';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <ErrorBoundary>
      <SyncWorkbench />
    </ErrorBoundary>
  );
}