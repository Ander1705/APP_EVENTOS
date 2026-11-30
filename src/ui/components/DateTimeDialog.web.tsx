import { useEffect } from 'react';

export function DateTimeDialog({
  onClose,
}: {
  mode: 'date' | 'time';
  value: Date;
  minimumDate?: Date;
  onPick: (date: Date) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    onClose();
  }, [onClose]);
  return null;
}
