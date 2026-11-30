import { DateTimePicker } from '@expo/ui/community/datetime-picker';

export function DateTimeDialog({
  mode,
  value,
  minimumDate,
  onPick,
  onClose,
}: {
  mode: 'date' | 'time';
  value: Date;
  minimumDate?: Date;
  onPick: (date: Date) => void;
  onClose: () => void;
}) {
  return (
    <DateTimePicker
      mode={mode}
      value={value}
      minimumDate={minimumDate}
      presentation="dialog"
      is24Hour={false}
      positiveButton={{ label: 'Aceptar' }}
      negativeButton={{ label: 'Cancelar' }}
      onValueChange={(_event, date) => {
        onPick(date);
        onClose();
      }}
      onDismiss={onClose}
    />
  );
}
