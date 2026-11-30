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
    code: 'P-01',
    categoryKey: 'personal',
    categoryShort: 'PERS',
    title: 'Llamar al casero',
    meta: 'Ayer · reprogramar o cancelar',
    time: 'Ayer',
    state: 'vencida',
    priority: 'media',
  },
  {
    code: 'R-01',
    categoryKey: 'tramites',
    categoryShort: 'TRÁM',
    title: 'Pagar recibo de la luz',
    meta: 'Hecha a las 8:12',
    time: '8:00',
    state: 'hecha',
    priority: 'alta',
  },
  {
    code: 'T-01',
    categoryKey: 'trabajo',
    categoryShort: 'TRAB',
    title: 'Daily con el equipo',
    meta: 'En 25 min',
    time: '10:00',
    state: 'ahora',
  },
  {
    code: 'E-02',
    categoryKey: 'estudio',
    categoryShort: 'ESTU',
    title: 'Entregar taller de cálculo',
    meta: '1 h · 2 de 3 pasos',
    time: '11:59',
    state: 'pendiente',
    priority: 'alta',
  },
  {
    code: 'P-02',
    categoryKey: 'personal',
    categoryShort: 'PERS',
    title: 'Cita EPS medicina general',
    meta: 'Cra. 15 # 93-40',
    time: '3:20',
    state: 'pendiente',
    alarm: true,
    priority: 'media',
  },
  {
    code: 'M-01',
    categoryKey: 'personal',
    categoryShort: 'PERS',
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
  return (
    <Screen
      scroll
      overlay={
        <BottomSheet
          visible={sheetVisible}
          onClose={() => setSheetVisible(false)}
          title="Nueva tarea">
          <TextField label="Título" value="" autoFocus={false} />
          <View style={styles.row}>
            <Button variant="ghost" label="Cancelar" onPress={() => setSheetVisible(false)} />
            <Button label="Guardar tarea" onPress={() => setSheetVisible(false)} />
          </View>
        </BottomSheet>
      }>
      <View style={styles.page}>
        <View style={styles.group}>
          <FaroText variant="largeTitle" accessibilityRole="header">
            Catálogo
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
              alternate ? 'Personal · en 5 h · alarma' : 'Trabajo · en 25 min · avisos 9:00 y 9:50'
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
            <TaskTicket key={ticket.code} {...ticket} onPress={() => undefined} />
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
            label="Título"
            value=""
            placeholder="Ej. Pagar el recibo del agua"
            helper="Lo único obligatorio."
          />
          <TextField label="Descripción" value="" multiline />
          <TextField
            label="Hora"
            value="25:90"
            error="Esa hora no existe. Usa el formato 3:20 p. m."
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
