import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import strings from '../localization/strings';

export function CloudLoginScreen({ onRestore }) {
  const [accountCode, setAccountCode] = useState('');

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <View style={styles.content}>
        <Text style={styles.title}>{strings.auth.title}</Text>
        <Text style={styles.subtitle}>{strings.auth.subtitle}</Text>
        <TextInput
          value={accountCode}
          onChangeText={setAccountCode}
          style={styles.input}
          autoCapitalize="none"
          placeholder={strings.auth.accountCodePlaceholder}
        />
      </View>

      <Pressable
        onPress={() => onRestore(accountCode.trim())}
        style={[styles.button, !accountCode.trim() && styles.buttonDisabled]}
        disabled={!accountCode.trim()}
      >
        <Text style={styles.buttonText}>{strings.auth.continue}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'space-between',
    padding: 24,
  },
  content: {
    gap: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginTop: 10,
  },
  button: {
    borderRadius: 12,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
