import { OmniCitadelApp } from './OmniCitadelApp';

interface RpgPanelProps {
  readonly onSwitchToWorkbench?: () => void;
}

export function RpgPanel({ onSwitchToWorkbench }: RpgPanelProps) {
  return <OmniCitadelApp onSwitchToWorkbench={onSwitchToWorkbench} />;
}