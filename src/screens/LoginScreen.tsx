import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

const COLORS = {
  background: '#080F1C',
  card: '#111C2D',
  cardLight: '#17253A',
  primary: '#3478F6',
  green: '#20C997',
  red: '#FF647C',
  white: '#FFFFFF',
  muted: '#8493A8',
  border: '#23334B',
};

type Mode = 'signin' | 'signup';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

export default function LoginScreen() {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const isSignUp = mode === 'signup';

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
    setInfo('');
    setPassword('');
    setConfirm('');
  }

  async function submit() {
    if (loading) return;

    setError('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();

    if (isSignUp && name.trim().length < 2) {
      setError('Informe seu nome.');
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Informe um e-mail válido.');
      return;
    }

    if (!password) {
      setError('Informe sua senha.');
      return;
    }

    if (isSignUp) {
      if (password.length < MIN_PASSWORD) {
        setError(`A senha deve ter pelo menos ${MIN_PASSWORD} caracteres.`);
        return;
      }

      if (password !== confirm) {
        setError('As senhas não conferem.');
        return;
      }
    }

    setLoading(true);

    try {
      if (isSignUp) {
        const result = await signUp(name.trim(), cleanEmail, password);

        if (result.error) {
          setError(result.error);
        } else if (result.needsConfirmation) {
          setMode('signin');
          setPassword('');
          setConfirm('');
          setInfo(
            'Conta criada! Enviamos um link de confirmação para o seu e-mail. Confirme e depois entre.'
          );
        }
        // Sem confirmação pendente, o login é automático e esta tela fecha.
      } else {
        const message = await signIn(cleanEmail, password);
        if (message) setError(message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandBlock}>
            <Text style={styles.brand}>
              INVEST<Text style={{ color: COLORS.primary }}>VIEW</Text>
            </Text>
            <Text style={styles.tagline}>Seu mercado em perspectiva</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.toggle}>
              {(['signin', 'signup'] as Mode[]).map(item => (
                <Pressable
                  key={item}
                  onPress={() => switchMode(item)}
                  style={[
                    styles.toggleButton,
                    mode === item && styles.toggleButtonActive,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: mode === item }}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      mode === item && styles.toggleTextActive,
                    ]}
                  >
                    {item === 'signin' ? 'Entrar' : 'Criar conta'}
                  </Text>
                </Pressable>
              ))}
            </View>

            {isSignUp && (
              <View style={styles.field}>
                <Text style={styles.label}>Nome</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Seu nome"
                  placeholderTextColor={COLORS.muted}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>E-mail</Text>
              <TextInput
                ref={emailRef}
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="voce@email.com"
                placeholderTextColor={COLORS.muted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Senha</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  ref={passwordRef}
                  style={[styles.input, { flex: 1, borderWidth: 0 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder={
                    isSignUp ? `Mínimo ${MIN_PASSWORD} caracteres` : 'Sua senha'
                  }
                  placeholderTextColor={COLORS.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  textContentType={isSignUp ? 'newPassword' : 'password'}
                  returnKeyType={isSignUp ? 'next' : 'done'}
                  onSubmitEditing={() =>
                    isSignUp ? confirmRef.current?.focus() : submit()
                  }
                />
                <Pressable
                  onPress={() => setShowPassword(value => !value)}
                  hitSlop={10}
                  style={styles.eye}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Ocultar senha' : 'Mostrar senha'
                  }
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.muted}
                  />
                </Pressable>
              </View>
            </View>

            {isSignUp && (
              <View style={styles.field}>
                <Text style={styles.label}>Confirmar senha</Text>
                <TextInput
                  ref={confirmRef}
                  style={styles.input}
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="Repita a senha"
                  placeholderTextColor={COLORS.muted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  onSubmitEditing={submit}
                />
              </View>
            )}

            {error !== '' && <Text style={styles.error}>{error}</Text>}
            {info !== '' && <Text style={styles.info}>{info}</Text>}

            <Pressable
              onPress={submit}
              disabled={loading}
              style={[styles.submit, loading && { opacity: 0.7 }]}
              accessibilityRole="button"
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.submitText}>
                  {isSignUp ? 'Criar conta' : 'Entrar'}
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={() => switchMode(isSignUp ? 'signin' : 'signup')}
            style={styles.switchLink}
          >
            <Text style={styles.switchText}>
              {isSignUp ? 'Já tem uma conta? ' : 'Ainda não tem conta? '}
              <Text style={{ color: COLORS.primary, fontWeight: '700' }}>
                {isSignUp ? 'Entrar' : 'Criar conta'}
              </Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 30,
  },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: 1,
  },
  tagline: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 6,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 17,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardLight,
    borderRadius: 10,
    padding: 4,
    marginBottom: 18,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: COLORS.primary,
  },
  toggleText: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  toggleTextActive: {
    color: COLORS.white,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    backgroundColor: COLORS.cardLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    color: COLORS.white,
    fontSize: 14,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cardLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
  },
  eye: {
    paddingHorizontal: 13,
  },
  error: {
    color: COLORS.red,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  info: {
    color: COLORS.green,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  submit: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  switchLink: {
    alignItems: 'center',
    marginTop: 20,
    padding: 8,
  },
  switchText: {
    color: COLORS.muted,
    fontSize: 13,
  },
});