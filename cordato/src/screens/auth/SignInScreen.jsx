import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignIn } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { LinearGradient } from 'expo-linear-gradient';

export default function SignInScreen({ navigation }) {
  const { signIn, setActive, isLoaded } = useSignIn();
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSignIn = async () => {
    if (!isLoaded || !email || !password) return;
    setLoading(true);
    try {
      const result = await signIn.create({ identifier: email, password });
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
      } else {
        Alert.alert('Sign In Failed', 'Please check your credentials and try again.');
      }
    } catch (err) {
      Alert.alert('Error', err.errors?.[0]?.message || err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.kav}>
        <View style={s.inner}>
          {/* Wordmark */}
          <View style={s.wordmark}>
            <Text style={s.wordmarkText}>Cordato</Text>
            <Text style={s.wordmarkAmp}>&</Text>
            <Text style={s.wordmarkCompany}>Company</Text>
            <Text style={s.wordmarkSub}>Personal Finance Management</Text>
          </View>

          <View style={s.form}>
            <Text style={s.formTitle}>Sign In</Text>

            <View style={s.field}>
              <Text style={s.fieldLabel}>EMAIL</Text>
              <View style={s.inputWrap}>
                <Ionicons name="mail-outline" size={16} color={Colors.textMuted} style={s.inputIcon} />
                <TextInput
                  style={s.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="your@email.com"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                />
              </View>
            </View>

            <View style={s.field}>
              <Text style={s.fieldLabel}>PASSWORD</Text>
              <View style={s.inputWrap}>
                <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} style={s.inputIcon} />
                <TextInput
                  style={[s.input, { flex:1 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPass}
                  autoComplete="password"
                />
                <TouchableOpacity onPress={() => setShowPass(p => !p)} style={s.eyeBtn}>
                  <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity onPress={handleSignIn} disabled={loading || !email || !password} activeOpacity={0.85} style={[s.signInBtn, (loading || !email || !password) && { opacity: 0.6 }]}>
              <LinearGradient colors={['#4B7BF5','#2957D8']} start={{ x:0,y:0 }} end={{ x:1,y:0 }} style={s.signInGradient}>
                <Text style={s.signInText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('SignUp')} style={s.switchBtn}>
              <Text style={s.switchText}>No account? <Text style={{ color: Colors.accent, fontWeight: Typography.semibold }}>Create one</Text></Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:   { flex:1, backgroundColor: Colors.bg },
  kav:    { flex:1 },
  inner:  { flex:1, paddingHorizontal: Spacing['6'], justifyContent:'center' },
  wordmark: { alignItems:'center', marginBottom: Spacing['10'] },
  wordmarkText: { fontSize: Typography['3xl'], fontWeight: Typography.black, color: Colors.textPrimary, letterSpacing:-0.5 },
  wordmarkAmp:  { fontSize: Typography['3xl'], fontWeight: Typography.black, color: Colors.accent, marginTop:-4 },
  wordmarkCompany: { fontSize: Typography['3xl'], fontWeight: Typography.black, color: Colors.textPrimary, marginTop:-4, letterSpacing:-0.5 },
  wordmarkSub:  { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: Spacing['2'], letterSpacing:1, textTransform:'uppercase' },
  form:   { gap: Spacing['4'] },
  formTitle: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary, marginBottom: Spacing['2'] },
  field:  { gap: Spacing['2'] },
  fieldLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.6 },
  inputWrap: { flexDirection:'row', alignItems:'center', backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing['3'] },
  inputIcon: { marginRight: Spacing['2'] },
  input:  { flex:1, paddingVertical: Spacing['4'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  eyeBtn: { padding: Spacing['2'] },
  signInBtn: { borderRadius: Radius.md, overflow:'hidden', marginTop: Spacing['2'] },
  signInGradient: { paddingVertical: Spacing['4'], alignItems:'center' },
  signInText: { fontSize: Typography.base, fontWeight: Typography.semibold, color:'#fff' },
  switchBtn: { alignItems:'center', paddingTop: Spacing['2'] },
  switchText: { fontSize: Typography.sm, color: Colors.textSecondary },
});
