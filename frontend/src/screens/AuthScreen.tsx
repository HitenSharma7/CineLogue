
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useAuth, useSignIn, useSignUp } from '@clerk/expo';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { LogoMark, Wordmark } from '@/components/Logo';
import { Screen } from '@/components/Screen';
import { BRAND } from '@/config/brand';
import { MIN_TOUCH_TARGET, RADII, SPACING } from '@/constants/layout';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';
import { registerCineLogueUser } from '@/services/authService';
import { useTheme } from '@/styles/ThemeProvider';

type Mode = 'login' | 'signup';
type FieldKey = 'name' | 'email' | 'password' | 'confirm' | 'code';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(
  mode: Mode,
  v: {
    name: string;
    email: string;
    password: string;
    confirm: string;
  },
) {
  const e: Partial<Record<FieldKey, string>> = {};

  if (mode === 'signup' && v.name.trim().length < 2) {
    e.name = 'Enter your name (at least 2 characters).';
  }

  if (!EMAIL_RE.test(v.email.trim())) {
    e.email = 'Enter a valid email address.';
  }

  if (v.password.length < 8) {
    e.password = 'Password must be at least 8 characters.';
  }

  if (mode === 'signup' && v.confirm !== v.password) {
    e.confirm = 'Passwords do not match.';
  }

  return e;
}

/**
 * Generates a valid username from the email prefix.
 * A short numeric suffix helps avoid username collisions.
 */
function createUsername(email: string): string {
  const prefix = email
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18);

  const safePrefix = prefix.length >= 3 ? prefix : `user_${prefix}`;

  return `${safePrefix}_${Math.floor(1000 + Math.random() * 9000)}`;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;

  if (typeof error === 'object' && error !== null) {
    const clerkError = error as {
      errors?: Array<{ message?: string; longMessage?: string }>;
      message?: string;
    };

    return (
      clerkError.errors?.[0]?.longMessage ??
      clerkError.errors?.[0]?.message ??
      clerkError.message ??
      'Something went wrong. Please try again.'
    );
  }

  return 'Something went wrong. Please try again.';
}

function withAlpha(color: string | undefined, a: number): string {
  const c = color ?? '#0B0B0F';

  if (c.startsWith('#')) {
    let h = c.slice(1);

    if (h.length === 3 || h.length === 4) {
      h = h.split('').map((x) => x + x).join('');
    }

    if (h.length >= 6) {
      return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(
        h.slice(2, 4),
        16,
      )},${parseInt(h.slice(4, 6), 16)},${a})`;
    }
  }

  const m = c.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/);

  if (m) return `rgba(${m[1]},${m[2]},${m[3]},${a})`;

  return `rgba(11,11,15,${a})`;
}

function passwordScore(p: string) {
  let s = 0;

  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p) || p.length >= 12) s++;

  return s;
}

const TILE_GRADIENTS: [string, string][] = [
  ['#7A0C14', '#1A0508'],
  ['#12304D', '#050B14'],
  ['#3B1C5A', '#0C0614'],
  ['#0F4C45', '#04120F'],
  ['#5A3A12', '#140D04'],
  ['#4A1230', '#12040B'],
];

/* Ambient backdrop */

function Backdrop({
  bg,
  accent,
  reduce,
}: {
  bg: string;
  accent: string;
  reduce: boolean;
}) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;

    pulse.value = withRepeat(
      withTiming(1, {
        duration: 5200,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
  }, [reduce, pulse]);

  const orb = useAnimatedStyle(() => ({
    opacity: 0.75 + pulse.value * 0.25,
    transform: [{ scale: 1 + pulse.value * 0.1 }],
  }));

  const offsets = [0, -46, 22];

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View
        style={{
          position: 'absolute',
          top: -50,
          left: -50,
          right: -50,
          height: 360,
          flexDirection: 'row',
          gap: 10,
          opacity: 0.3,
          transform: [{ rotate: '-8deg' }],
        }}
      >
        {offsets.map((off, c) => (
          <View key={c} style={{ flex: 1, gap: 10, marginTop: off }}>
            {Array.from({ length: 4 }, (_, k) => (
              <LinearGradient
                key={k}
                colors={TILE_GRADIENTS[(c * 2 + k) % TILE_GRADIENTS.length]}
                start={{ x: 0.2, y: 0 }}
                end={{ x: 0.8, y: 1 }}
                style={{
                  aspectRatio: 2 / 3,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.08)',
                }}
              />
            ))}
          </View>
        ))}
      </View>

      <LinearGradient
        colors={[withAlpha(bg, 0.35), withAlpha(bg, 0.9), bg]}
        locations={[0, 0.55, 1]}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 360,
        }}
      />

      <Animated.View
        style={[
          {
            position: 'absolute',
            top: 40,
            left: 0,
            right: 0,
            alignItems: 'center',
          },
          orb,
        ]}
      >
        {[360, 250, 150].map((s, k) => (
          <View
            key={s}
            style={{
              position: 'absolute',
              top: (360 - s) / 2,
              width: s,
              height: s,
              borderRadius: s / 2,
              backgroundColor: withAlpha(accent, [0.05, 0.08, 0.14][k]),
            }}
          />
        ))}
      </Animated.View>
    </View>
  );
}

/* Mode switch */

function ModeSwitch({
  mode,
  accent,
  onChange,
}: {
  mode: Mode;
  accent: string;
  onChange: (m: Mode) => void;
}) {
  const { theme } = useTheme();
  const c = theme.colors as any;

  const items: { key: Mode; label: string }[] = [
    { key: 'login', label: 'Sign in' },
    { key: 'signup', label: 'Sign up' },
  ];

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        padding: 4,
        borderRadius: RADII.pill,
        backgroundColor: withAlpha(c.surface, 0.9),
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
      }}
    >
      {items.map((it) => {
        const active = it.key === mode;

        return (
          <Pressable
            key={it.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => !active && onChange(it.key)}
            style={{
              flex: 1,
              minHeight: MIN_TOUCH_TARGET - 6,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: RADII.pill,
              backgroundColor: active ? accent : 'transparent',
            }}
          >
            <AppText
              style={{
                fontWeight: '700',
                color: active ? '#fff' : c.textMuted,
              }}
            >
              {it.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

/* Floating-label field */

function Field(props: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  error?: string;
  secure?: boolean;
  keyboardType?: 'email-address' | 'default' | 'numeric';
  autoComplete?: 'email' | 'password' | 'new-password' | 'name' | 'one-time-code';
  inputRef?: React.Ref<React.ElementRef<typeof TextInput>>;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done';
}) {
  const { theme } = useTheme();
  const c = theme.colors as any;

  const accent: string = c.accent ?? '#C40000';
  const danger: string = c.danger ?? '#FF5A5F';
  const muted: string = c.textMuted ?? '#8A8A93';
  const border: string = c.border ?? 'rgba(255,255,255,0.14)';

  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);

  const lift = useSharedValue(props.value ? 1 : 0);
  const focus = useSharedValue(0);

  const hasError = !!props.error;
  const surfaceColor = withAlpha(c.surface, 1);
  const accentTint = withAlpha(accent, 0.06);

  useEffect(() => {
    lift.value = withTiming(
      focused || props.value.length > 0 ? 1 : 0,
      { duration: 170 },
    );

    focus.value = withTiming(focused ? 1 : 0, { duration: 170 });
  }, [focused, props.value, lift, focus]);

  const box = useAnimatedStyle(() => ({
    borderColor: hasError
      ? danger
      : interpolateColor(focus.value, [0, 1], [border, accent]),

    backgroundColor: interpolateColor(
      focus.value,
      [0, 1],
      [surfaceColor, accentTint],
    ),
  }));

  const label = useAnimatedStyle(() => ({
    top: interpolate(lift.value, [0, 1], [19, 8]),
    fontSize: interpolate(lift.value, [0, 1], [16, 12]),
    color: hasError
      ? danger
      : interpolateColor(focus.value, [0, 1], [muted, accent]),
  }));

  const iconColor = hasError ? danger : focused ? accent : muted;
  const labelLeft = SPACING.lg + 20 + 12;

  return (
    <View style={{ gap: SPACING.xs }}>
      <Animated.View
        style={[
          {
            height: 60,
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: SPACING.lg,
            borderRadius: RADII.md,
            borderWidth: 1.5,
          },
          box,
        ]}
      >
        <Ionicons
          name={props.icon}
          size={20}
          color={iconColor}
          style={{ marginRight: 12 }}
        />

        <Animated.Text
          pointerEvents="none"
          numberOfLines={1}
          style={[
            { position: 'absolute', left: labelLeft, fontWeight: '500' },
            label,
          ]}
        >
          {props.label}
        </Animated.Text>

        <TextInput
          ref={props.inputRef}
          value={props.value}
          onChangeText={props.onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={props.secure && !show}
          keyboardType={props.keyboardType}
          autoComplete={props.autoComplete}
          autoCapitalize={
            props.keyboardType === 'email-address'
              ? 'none'
              : props.autoComplete === 'name'
                ? 'words'
                : 'none'
          }
          autoCorrect={false}
          returnKeyType={props.returnKeyType}
          onSubmitEditing={props.onSubmitEditing}
          accessibilityLabel={props.label}
          selectionColor={accent}
          style={{
            flex: 1,
            height: 60,
            paddingTop: 20,
            color: c.text,
            fontSize: 16,
          }}
        />

        {props.secure ? (
          <Pressable
            onPress={() => setShow((s) => !s)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={show ? 'Hide password' : 'Show password'}
          >
            <Ionicons
              name={show ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={muted}
            />
          </Pressable>
        ) : null}
      </Animated.View>

      {props.error ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 4,
          }}
        >
          <Ionicons name="alert-circle" size={14} color={danger} />
          <AppText variant="caption" color={danger} style={{ flex: 1 }}>
            {props.error}
          </AppText>
        </Animated.View>
      ) : null}
    </View>
  );
}

/* Password strength */

function StrengthMeter({ password }: { password: string }) {
  const { theme } = useTheme();
  const c = theme.colors as any;

  if (!password) return null;

  const s = passwordScore(password);
  const palette = [
    c.danger ?? '#FF5A5F',
    c.danger ?? '#FF5A5F',
    '#F5A623',
    '#8BD450',
    '#34C759',
  ];
  const names = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'];

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      style={{ gap: 6 }}
      accessible
      accessibilityLabel={`Password strength: ${names[s]}`}
    >
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {[1, 2, 3, 4].map((n) => (
          <View
            key={n}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor:
                n <= s ? palette[s] : 'rgba(255,255,255,0.12)',
            }}
          />
        ))}
      </View>

      <AppText variant="caption" muted>
        Password strength:{' '}
        <AppText
          variant="caption"
          color={palette[s]}
          style={{ fontWeight: '700' }}
        >
          {names[s]}
        </AppText>
      </AppText>
    </Animated.View>
  );
}

/* Authentication screen */

export function AuthScreen({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { theme } = useTheme();
  const reduce = useReducedMotionPref();

  const { signIn: clerkSignIn } = useSignIn();
  const { signUp: clerkSignUp } = useSignUp();
  const { getToken, isLoaded } = useAuth();

  const c = theme.colors as any;

  const bg: string = c.background ?? '#0B0B0F';
  const accent: string = c.accent ?? '#C40000';
  const danger: string = c.danger ?? '#FF5A5F';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [verificationCode, setVerificationCode] = useState('');

  const [pendingVerification, setPendingVerification] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof validate>>({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const emailRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const passRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const isSignup = mode === 'signup';

  const shakeX = useSharedValue(0);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const shake = () => {
    if (reduce) return;

    shakeX.value = withSequence(
      withTiming(-10, { duration: 50 }),
      withRepeat(withTiming(10, { duration: 100 }), 4, true),
      withTiming(0, { duration: 50 }),
    );
  };

  /**
   * Register or retrieve the user's CineLogue profile
   * after Clerk has authenticated them.
   */
  const syncCineLogueProfile = async () => {
    const token = await getToken();

    if (!token) {
      throw new Error('Unable to retrieve your authentication session.');
    }

    const username = createUsername(email.trim());

    await registerCineLogueUser(
      token,
      username,
      name.trim() || email.split('@')[0],
    );
  };

  /**
   * Sign in using Clerk.
   */
  const handleSignIn = async () => {
    if (!isLoaded) {
      throw new Error('Authentication is still loading. Try again.');
    }

    const { error } = await clerkSignIn.password({
      emailAddress: email.trim(),
      password,
    });

    if (error) {
      throw error;
    }

    if (clerkSignIn.status !== 'complete') {
      throw new Error(
        'Additional verification is required for this account. Please check your Clerk sign-in settings.',
      );
    }

    const { error: finalizeError } = await clerkSignIn.finalize();

    if (finalizeError) {
      throw finalizeError;
    }

    await syncCineLogueProfile();

    router.replace('/(tabs)/home');
  };

  /**
   * Create a Clerk account and send email verification code.
   */
  const handleSignUp = async () => {
    if (!isLoaded) {
      throw new Error('Authentication is still loading. Try again.');
    }

    const { error } = await clerkSignUp.password({
      emailAddress: email.trim(),
      password,
      firstName: name.trim(),
    });

    if (error) {
      throw error;
    }

    const { error: verificationError } =
      await clerkSignUp.verifications.sendEmailCode();

    if (verificationError) {
      throw verificationError;
    }

    setPendingVerification(true);
    setFormError(null);
  };

  /**
   * Verify the email address, activate the session,
   * and create the user's PostgreSQL profile.
   */
  const handleVerifyEmail = async () => {
    if (!verificationCode.trim()) {
      setErrors({ code: 'Enter the verification code sent to your email.' });
      shake();
      return;
    }

    setLoading(true);
    setFormError(null);

    try {
      const { error } =
        await clerkSignUp.verifications.verifyEmailCode({
          code: verificationCode.trim(),
        });

      if (error) {
        throw error;
      }

      if (clerkSignUp.status !== 'complete') {
        throw new Error('Email verification is not complete yet.');
      }

      const { error: finalizeError } = await clerkSignUp.finalize();

      if (finalizeError) {
        throw finalizeError;
      }

      await syncCineLogueProfile();

      router.replace('/(tabs)/home');
    } catch (err) {
      setFormError(getErrorMessage(err));
      shake();
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    const e = validate(mode, {
      name,
      email,
      password,
      confirm,
    });

    setErrors(e);
    setFormError(null);

    if (Object.keys(e).length > 0) {
      shake();
      return;
    }

    setLoading(true);

    try {
      if (isSignup) {
        await handleSignUp();
      } else {
        await handleSignIn();
      }
    } catch (err) {
      setFormError(getErrorMessage(err));
      shake();
    } finally {
      setLoading(false);
    }
  };

  const enter = (delay: number) =>
    reduce ? undefined : FadeInDown.delay(delay).duration(450);

  return (
    <Screen edges={['top', 'bottom']} style={{ backgroundColor: bg }}>
      <Backdrop bg={bg} accent={accent} reduce={reduce} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            padding: SPACING.xl,
            gap: SPACING.lg,
            justifyContent: 'center',
            maxWidth: 480,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          {/* Brand */}
          <Animated.View
            entering={enter(0)}
            style={{ alignItems: 'center', gap: SPACING.sm }}
          >
            <LogoMark size={60} />
            <Wordmark size={24} />
            <AppText
              muted
              variant="caption"
              style={{
                letterSpacing: 2.5,
                textTransform: 'uppercase',
              }}
            >
              {BRAND.tagline}
            </AppText>
          </Animated.View>

          <Animated.View entering={enter(80)}>
            {!pendingVerification ? (
              <ModeSwitch
                mode={mode}
                accent={accent}
                onChange={(m) =>
                  router.replace(m === 'login' ? '/login' : '/signup')
                }
              />
            ) : (
              <AppText
                variant="title"
                accessibilityRole="header"
                style={{ textAlign: 'center' }}
              >
                Verify your email
              </AppText>
            )}
          </Animated.View>

          {/* Form card */}
          <Animated.View entering={enter(160)} style={shakeStyle}>
            <View
              style={{
                gap: SPACING.md,
                padding: SPACING.xl,
                borderRadius: 28,
                backgroundColor: withAlpha(c.surface, 0.78),
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.09)',
              }}
            >
              <View style={{ gap: 4, marginBottom: SPACING.xs }}>
                <AppText variant="title" accessibilityRole="header">
                  {pendingVerification
                    ? 'Check your inbox'
                    : isSignup
                      ? 'Create your account'
                      : 'Welcome back'}
                </AppText>

                <AppText muted variant="caption">
                  {pendingVerification
                    ? `We sent a verification code to ${email.trim()}.`
                    : isSignup
                      ? 'Build your watchlist and discover your Taste DNA.'
                      : 'Sign in to pick up right where you left off.'}
                </AppText>
              </View>

              {pendingVerification ? (
                <Field
                  label="Email verification code"
                  icon="mail-open-outline"
                  value={verificationCode}
                  onChangeText={(value) => {
                    setVerificationCode(value);
                    setErrors({});
                  }}
                  error={errors.code}
                  keyboardType="numeric"
                  autoComplete="one-time-code"
                  returnKeyType="done"
                  onSubmitEditing={handleVerifyEmail}
                />
              ) : (
                <>
                  {isSignup ? (
                    <Field
                      label="Name"
                      icon="person-outline"
                      value={name}
                      onChangeText={setName}
                      error={errors.name}
                      autoComplete="name"
                      returnKeyType="next"
                      onSubmitEditing={() => emailRef.current?.focus()}
                    />
                  ) : null}

                  <Field
                    label="Email"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    error={errors.email}
                    keyboardType="email-address"
                    autoComplete="email"
                    inputRef={emailRef}
                    returnKeyType="next"
                    onSubmitEditing={() => passRef.current?.focus()}
                  />

                  <Field
                    label="Password"
                    icon="lock-closed-outline"
                    value={password}
                    onChangeText={setPassword}
                    error={errors.password}
                    secure
                    autoComplete={isSignup ? 'new-password' : 'password'}
                    inputRef={passRef}
                    returnKeyType={isSignup ? 'next' : 'done'}
                    onSubmitEditing={
                      isSignup
                        ? () => confirmRef.current?.focus()
                        : submit
                    }
                  />

                  {isSignup ? (
                    <StrengthMeter password={password} />
                  ) : null}

                  {isSignup ? (
                    <Field
                      label="Confirm password"
                      icon="shield-checkmark-outline"
                      value={confirm}
                      onChangeText={setConfirm}
                      error={errors.confirm}
                      secure
                      autoComplete="new-password"
                      inputRef={confirmRef}
                      returnKeyType="done"
                      onSubmitEditing={submit}
                    />
                  ) : null}
                </>
              )}

              {formError ? (
                <Animated.View
                  entering={FadeIn.duration(200)}
                  accessibilityLiveRegion="assertive"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: SPACING.sm,
                    padding: SPACING.md,
                    borderRadius: RADII.md,
                    borderWidth: 1,
                    borderColor: danger,
                    backgroundColor: withAlpha(danger, 0.1),
                  }}
                >
                  <Ionicons name="alert-circle" size={18} color={danger} />
                  <AppText color={danger} style={{ flex: 1 }}>
                    {formError}
                  </AppText>
                </Animated.View>
              ) : null}

              <View style={{ marginTop: SPACING.xs }}>
                {pendingVerification ? (
                  <AppButton
                    label="Verify email"
                    loading={loading}
                    onPress={handleVerifyEmail}
                  />
                ) : (
                  <AppButton
                    label={isSignup ? 'Create account' : 'Sign in'}
                    loading={loading}
                    onPress={submit}
                  />
                )}
              </View>

              {pendingVerification ? (
                <Pressable
                  onPress={() => {
                    setPendingVerification(false);
                    setVerificationCode('');
                    setFormError(null);
                  }}
                  style={{ alignItems: 'center', padding: SPACING.sm }}
                >
                  <AppText muted variant="caption">
                    Back to signup
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          </Animated.View>

          {/* Divider + guest */}
          {!pendingVerification ? (
            <Animated.View
              entering={enter(260)}
              style={{ gap: SPACING.md }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: SPACING.md,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: 'rgba(255,255,255,0.18)',
                  }}
                />
                <AppText muted variant="caption">
                  or
                </AppText>
                <View
                  style={{
                    flex: 1,
                    height: StyleSheet.hairlineWidth,
                    backgroundColor: 'rgba(255,255,255,0.18)',
                  }}
                />
              </View>

              <AppButton
                label="Continue as guest"
                variant="ghost"
                onPress={() => router.replace('/(tabs)/home')}
              />
            </Animated.View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
