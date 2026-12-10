/**
 * Optional body data (sex, age, height, weight, activity) used only to
 * suggest a calorie goal. Inputs are shown in the user's units but stored
 * metric. Text state is kept locally so partially typed numbers aren't lost.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { OptionGroup } from '@/components/OptionGroup';
import { AppText } from '@/components/Text';
import { TextField } from '@/components/TextField';
import {
  cmToFeetInches,
  displayToKg,
  feetInchesToCm,
  kgToDisplay,
  parseNumber,
} from '@/logic/units';
import { spacing } from '@/theme/colors';
import type { Profile, WeightUnit } from '@/types/models';
import { ACTIVITY_OPTIONS, SEX_OPTIONS } from './options';

type BodyStats = Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg' | 'activityLevel'>;

interface Props {
  value: BodyStats;
  onChange: (patch: Partial<BodyStats>) => void;
  unit: WeightUnit;
  onUnitChange: (unit: WeightUnit) => void;
}

const str = (n: number | undefined) => (n === undefined ? '' : String(n));

export function BodyStatsField({ value, onChange, unit, onUnitChange }: Props) {
  const imperial = unit === 'lbs';
  const ftIn = value.heightCm ? cmToFeetInches(value.heightCm) : undefined;

  const [age, setAge] = useState(str(value.age));
  const [weight, setWeight] = useState(value.weightKg ? str(kgToDisplay(value.weightKg, unit)) : '');
  const [cm, setCm] = useState(value.heightCm ? str(Math.round(value.heightCm)) : '');
  const [feet, setFeet] = useState(str(ftIn?.feet));
  const [inches, setInches] = useState(str(ftIn?.inches));

  /** Converts the typed value to a positive number or `undefined` (cleared). */
  const positive = (t: string) => {
    const n = parseNumber(t);
    return n !== null && n > 0 ? n : undefined;
  };

  const switchUnit = (u: WeightUnit) => {
    // Re-render the typed values in the new unit system.
    if (value.weightKg) setWeight(str(kgToDisplay(value.weightKg, u)));
    if (value.heightCm) {
      const fi = cmToFeetInches(value.heightCm);
      setCm(str(Math.round(value.heightCm)));
      setFeet(str(fi.feet));
      setInches(str(fi.inches));
    }
    onUnitChange(u);
  };

  const updateImperialHeight = (f: string, i: string) => {
    const ft = positive(f);
    const inch = parseNumber(i) ?? 0;
    onChange({ heightCm: ft ? feetInchesToCm(ft, inch) : undefined });
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="subheading">Units</AppText>
      <OptionGroup
        layout="chips"
        options={[
          { value: 'lbs', label: 'lbs / ft' },
          { value: 'kg', label: 'kg / cm' },
        ]}
        value={unit}
        onChange={(u) => switchUnit(u as WeightUnit)}
      />

      <AppText variant="subheading">Sex (for calorie formula)</AppText>
      <OptionGroup layout="chips" options={SEX_OPTIONS} value={value.sex} onChange={(sex) => onChange({ sex })} />

      <View style={styles.row}>
        <TextField
          containerStyle={styles.flex}
          label="Age"
          keyboardType="number-pad"
          value={age}
          onChangeText={(t) => {
            setAge(t);
            onChange({ age: positive(t) });
          }}
          suffix="yrs"
          placeholder="30"
        />
        <TextField
          containerStyle={styles.flex}
          label="Weight"
          keyboardType="decimal-pad"
          value={weight}
          onChangeText={(t) => {
            setWeight(t);
            const n = positive(t);
            onChange({ weightKg: n === undefined ? undefined : displayToKg(n, unit) });
          }}
          suffix={unit}
          placeholder={imperial ? '170' : '77'}
        />
      </View>

      {imperial ? (
        <View style={styles.row}>
          <TextField
          containerStyle={styles.flex}
            label="Height"
            keyboardType="number-pad"
            value={feet}
            onChangeText={(t) => {
              setFeet(t);
              updateImperialHeight(t, inches);
            }}
            suffix="ft"
            placeholder="5"
          />
          <TextField
          containerStyle={styles.flex}
            label=" "
            keyboardType="number-pad"
            value={inches}
            onChangeText={(t) => {
              setInches(t);
              updateImperialHeight(feet, t);
            }}
            suffix="in"
            placeholder="10"
          />
        </View>
      ) : (
        <TextField
          label="Height"
          keyboardType="number-pad"
          value={cm}
          onChangeText={(t) => {
            setCm(t);
            onChange({ heightCm: positive(t) });
          }}
          suffix="cm"
          placeholder="178"
        />
      )}

      <AppText variant="subheading">Daily activity (outside workouts)</AppText>
      <OptionGroup
        options={ACTIVITY_OPTIONS}
        value={value.activityLevel}
        onChange={(activityLevel) => onChange({ activityLevel })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
});
