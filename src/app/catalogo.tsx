import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../ui/components/Button';
import { BottomSheet } from '../ui/components/BottomSheet';
import { FaroText } from '../ui/components/FaroText';
import { LedDisplay } from '../ui/components/LedDisplay';
import { PriorityChip } from '../ui/components/PriorityChip';
import { Screen } from '../ui/components/Screen';
import { TaskTicket } from '../ui/components/TaskTicket';
import { TextField } from '../ui/components/TextField';
import { dimensions, space } from '../ui/theme/tokens';

const tickets = [
  {
    turn: undefined,
    categoryKey: 'personal',
    categoryName: 'Personal',
    title: 'Llamar al casero',
    meta: `Ayer \u00b7 reprogramar o cancelar`,
    time: 'Ayer',
    state: 'vencida',
    priority: 'media',
  },
  {
    turn: 1,
    categoryKey: 'tramites',
    categoryName: 'Tr\u00e1mites',
    title: 'Pagar recibo de la luz',
    meta: 'Hecha a las 8:12',
    time: '8:00',
    state: 'hecha',
    priority: 'alta',
  },
  {
    turn: 2,
    categoryKey: 'trabajo',
    categoryName: 'Trabajo',
    title: 'Daily con el equipo',
    meta: 'En 25 min',
    time: '10:00',
    state: 'ahora',
  },
  {
    turn: 3,
    categoryKey: 'estudio',
    categoryName: 'Estudio',
    title: 'Entregar taller de c\u00e1lculo',
    meta: `1 h \u00b7 2 de 3 pasos`,
    time: '11:59',
    state: 'pendiente',
    priority: 'alta',
  },
  {
    turn: 4,
    categoryKey: 'personal',
    categoryName: 'Personal',
    title: 'Cita EPS medicina general',
    meta: 'Cra. 15 # 93-40',
    time: '3:20',
    state: 'pendiente',
    alarm: true,
    priority: 'media',
  },
  {
    turn: 5,
    categoryKey: 'personal',
    categoryName: 'Personal',
    title: 'Recoger los zapatos',
    meta: 'Cancelada',
    time: '5:30',
    state: 'cancelada',
    priority: 'baja',
  },
] as const;

export default function CatalogoScreen() {
  const [alternate, setAlternate] = useState(false);
  const [sheetVisible, setSheetVisible] = useState(false);
  const [sectionTitle, setSectionTitle] = useState('');
  const [description, setDescription] = useState('');
  const [time, setTime] = useState('25:90');
  const [sheetTitle, setSheetTitle] = useState('');
  return (
    <Screen
      scroll
      modalOpen={sheetVisible}
      overlay={
        <BottomSheet
          visible={sheetVisible}
          onClose={() => setSheetVisible(false)}
          title="Nueva tarea">
          <TextField
            label={'T\u00edtulo'}
            value={sheetTitle}
            onChangeText={setSheetTitle}
            autoFocus={false}
          />
          <View style={styles.row}>
            <Button variant="ghost" label="Cancelar" onPress={() => setSheetVisible(false)} />
            <Button label="Guardar tarea" onPress={() => setSheetVisible(false)} />
          </View>
        </BottomSheet>
      }>
      <View style={styles.page}>
        <View style={styles.group}>
          <FaroText variant="largeTitle" accessibilityRole="header">
            {'Cat\u00e1logo'}
          </FaroText>
          <FaroText variant="callout" tone="secondary">
            Lunes 30 de noviembre
          </FaroText>
        </View>
        <View style={styles.group}>
          <FaroText variant="title">Lo que sigue</FaroText>
          <LedDisplay
            time={alternate ? '15:20' : '10:00'}
            title={alternate ? 'Cita EPS medicina general' : 'Daily con el equipo'}
            meta={
              alternate
                ? `Personal \u00b7 en 5 h \u00b7 alarma`
                : `Trabajo \u00b7 en 25 min \u00b7 avisos 9:00 y 9:50`
            }
            actions={
              <>
                <Button label="Hecho" icon="check" />
                <Button variant="secondary" label="Posponer" icon="schedule" />
              </>
            }
          />
          <Button variant="ghost" label="Cambiar tarea" onPress={() => setAlternate(!alternate)} />
        </View>
        <View style={styles.group}>
          <FaroText variant="title">Fichas de turno</FaroText>
          {tickets.map((ticket) => (
            <TaskTicket key={ticket.title} {...ticket} onPress={() => undefined} />
          ))}
        </View>
        <View style={styles.group}>
          <FaroText variant="title">Prioridad</FaroText>
          <View style={styles.row}>
            <PriorityChip priority="alta" />
            <PriorityChip priority="media" />
            <PriorityChip priority="baja" />
          </View>
        </View>
        <View style={styles.group}>
          <FaroText variant="title">Botones</FaroText>
          <Button label="Guardar tarea" />
          <Button variant="secondary" label="Posponer 10 min" />
          <Button variant="ghost" label="Cancelar" />
          <Button label="Guardar tarea" disabled />
          <Button size="lg" label="Nueva tarea" icon="add" />
        </View>
        <View style={styles.group}>
          <FaroText variant="title">Campo de texto</FaroText>
          <TextField
            label={'T\u00edtulo'}
            value={sectionTitle}
            onChangeText={setSectionTitle}
            placeholder="Ej. Pagar el recibo del agua"
            helper={'Lo \u00fanico obligatorio.'}
          />
          <TextField
            label={'Descripci\u00f3n'}
            value={description}
            onChangeText={setDescription}
            multiline
          />
          <TextField
            label="Hora"
            value={time}
            onChangeText={setTime}
            error={'Esa hora no existe. Usa el formato 3:20 p. m.'}
          />
        </View>
        <View style={styles.group}>
          <FaroText variant="title">Hoja inferior</FaroText>
          <Button variant="secondary" label="Abrir hoja" onPress={() => setSheetVisible(true)} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.xxl, padding: space.md, paddingBottom: dimensions.scrollBottom },
  group: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
});
