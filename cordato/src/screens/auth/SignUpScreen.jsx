import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignUp } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { LinearGradient } from 'expo-linear-gradient';

export default function SignUpScreen({ navigation }) {
  const { signUp, setActive, isLoaded } = useSignUp();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName]   = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [code, setCode]           = useState('');
  const [pendingVerification, setPending] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [showPass, setShowPass]   = useState(false);

  const handleSignUp = async () => {
    if (!isLoaded) return;
    setLoading(true);
    try {
      await signUp.create({ firstName, lastName, emailAddress: email, password });
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      setPending(true);
    } catch (err) {
      Alert.alert('Error', err.errors?.[0]?.message || err.message || 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!isLoaded) return;
    setLoading(true);
    try {
      const result = await signUp.attemptEmailAddressVerification({ code });
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
      } else {
        Alert.alert('Verification Failed', 'Please check your code and try again.');
      }
    } catch (err) {
      Alert.alert('Error', err.errors?.[0]?.message || err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex:1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={s.wordmark}>
            <Text style={s.wordmarkText}>Cordato</Text>
            <Text style={s.wordmarkAmp}>&</Text>
            <Text style={s.wordmarkCompany}>Company</Text>
          </View>

          {!pendingVerification ? (
            <View style={s.form}>
              <Text style={s.formTitle}>Create Account</Text>
              <View style={s.row}>
                <View style={[s.field, { flex:1 }]}>
                  <Text style={s.fieldLabel}>FIRST NAME</Text>
                  <TextInput style={s.input} value={firstName} onChangeText={setFirstName} placeholder="First" placeholderTextColor={Colors.textMuted} autoCapitalize="words" />
                </View>
                <View style={[s.field, { flex:1 }]}>
                  <Text style={s.fieldLabel}>LAST NAME</Text>
                  <TextInput style={s.input} value={lastName} onChangeText={setLastName} placeholder="Last" placeholderTextColor={Colors.textMuted} autoCapitalize="words" />
                </View>
              </View>
              <View style={s.field}>
                <Text style={s.fieldLabel}>EMAIL</Text>
                <View style={s.inputWrap}>
                  <Ionicons name="mail-outline" size={16} color={Colors.textMuted} style={s.inputIcon} />
                  <TextInput style={s.input} value={email} onChangeText={setEmail} placeholder="your@email.com" placeholderTextColor={Colors.textMuted} keyboardType="email-address" autoCapitalize="none" />
                </View>
              </View>
              <View style={s.field}>
                <Text style={s.fieldLabel}>PASSWORD</Text>
                <View style={s.inputWrap}>
                  <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} style={s.inputIcon} />
                  <TextInput style={[s.input, { flex:1 }]} value={password} onChangeText={setPassword} placeholder="Min. 8 characters" placeholderTextColor={Colors.textMuted} secureTextEntry={!showPass} />
                  <TouchableOpacity onPress={() => setShowPass(p => !p)} style={s.eyeBtn}>
                    <Ionicons name={showPass ? 'eye-off-outline' : 'eye-outline'} size={16} color={Colors.textMuted} />
                  </TouchableOpacity>
                </View>
              </View>
              <TouchableOpacity onPress={handleSignUp} disabled={loading} activeOpacity={0.85} style={[s.submitBtn, loading && { opacity:0.6 }]}>
                <LinearGradient colors={['#4B7BF5','#2957D8']} start={{ x:0,y:0 }} end={{ x:1,y:0 }} style={s.submitGradient}>
                  <Text style={s.submitText}>{loading ? 'Creating account...' : 'Create Account'}</Text>
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => navigation.navigate('SignIn')} style={s.switchBtn}>
                <Text style={s.switchText}>Already have an account? <Text style={{ color: Colors.accent, fontWeight: Typography.semibold }}>Sign in</Text></Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.form}>
              <Text style={s.formTitle}>Verify Email</Text>
              <Text style={s.verifySubtitle}>Enter the code we sent to {email}</Text>
              <View style={s.field}>
                <Text style={s.fieldLabel}>VERIFICATION CODE</Text>
                <TextInput style={[s.input, s.codeInput]} value={code} onChangeText={setCode} placeholder="000000" placeholderTextColor={Colors.textMuted} keyboardType="number-pad" maxLength={6} textAlign="center" autoFocus />
              </View>
              <TouchableOpacity onPress={handleVerify} disabled={loading || code.length < 6} activeOpacity={0.85} style={[s.submitBtn, (loading || code.length < 6) && { opacity:0.6 }]}>
                <LinearGradient colors={['#4B7BF5','#2957D8']} start={{ x:0,y:0 }} end={{ x:1,y:0 }} style={s.submitGradient}>
                  <Text style={s.submitText}>{loading ? 'Verifying...' : 'Verify Email'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:    { flex:1, backgroundColor: Colors.bg },
  scroll:  { paddingHorizontal: Spacing['6'], paddingTop: Spacing['8'], paddingBottom: Spacing['8'] },
  wordmark: { alignItems:'center', marginBottom: Spacing['8'] },
  wordmarkText: { fontSize: Typography['2xl'], fontWeight: Typography.black, color: Colors.textPrimary },
  wordmarkAmp:  { fontSize: Typography['2xl'], fontWeight: Typography.black, color: Colors.accent },
  wordmarkCompany: { fontSize: Typography['2xl'], fontWeight: Typography.black, color: Colors.textPrimary },
  form:    { gap: Spacing['4'] },
  formTitle: { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary, marginBottom: Spacing['2'] },
  row:     { flexDirection:'row', gap: Spacing['3'] },
  field:   { gap: Spacing['2'] },
  fieldLabel: { fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.6 },
  inputWrap: { flexDirection:'row', alignItems:'center', backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing['3'] },
  inputIcon: { marginRight: Spacing['2'] },
  input:   { backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['4'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  eyeBtn:  { padding: Spacing['2'] },
  submitBtn: { borderRadius: Radius.md, overflow:'hidden', marginTop: Spacing['2'] },
  submitGradient: { paddingVertical: Spacing['4'], alignItems:'center' },
  submitText: { fontSize: Typography.base, fontWeight: Typography.semibold, color:'#fff' },
  switchBtn: { alignItems:'center', paddingTop: Spacing['2'] },
  switchText: { fontSize: Typography.sm, color: Colors.textSecondary },
  verifySubtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginBottom: Spacing['2'] },
  codeInput: { fontSize: Typography['2xl'], fontWeight: Typography.bold, letterSpacing:8, paddingVertical: Spacing['5'] },
});
